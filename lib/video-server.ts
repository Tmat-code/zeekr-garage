import { AwsClient } from 'aws4fetch';

// P59: server-delen af videoerne - R2-signering + offentlige adresser.
//
// Env (Coolify, zeekr-garage-appen):
//   R2_ENDPOINT          https://<konto>.eu.r2.cloudflarestorage.com (EU-spandene!)
//   R2_ACCESS_KEY_ID     R2-API-nøglen (Torben indsætter selv)
//   R2_SECRET_ACCESS_KEY
//   R2_UPLOAD_BUCKET     standard zeekr-video-upload (privat, originaler)
//   VIDEO_PUBLIC_URL     standard https://video.zeekr-garage.dk (offentlig spand)
// Mangler nøglerne, er video-knappen skjult (siden virker som før).

const ENDPOINT = (process.env.R2_ENDPOINT || '').replace(/\/+$/, '');
const KEY_ID = process.env.R2_ACCESS_KEY_ID || '';
const SECRET = process.env.R2_SECRET_ACCESS_KEY || '';
const UPLOAD_BUCKET = process.env.R2_UPLOAD_BUCKET || 'zeekr-video-upload';
const PUBLIC_URL = (process.env.VIDEO_PUBLIC_URL || 'https://video.zeekr-garage.dk').replace(/\/+$/, '');

export function videoSlaaetTil(): boolean {
  return !!(ENDPOINT && KEY_ID && SECRET);
}

// Nøgle i den offentlige spand -> adresse (MP4 / stillbillede).
export function videoUrl(noegle: string | null | undefined): string | null {
  if (!noegle) return null;
  const sti = noegle
    .split('/')
    .map((s) => encodeURIComponent(s))
    .join('/');
  return `${PUBLIC_URL}/${sti}`;
}

// P59b: findes originalen i den private upload-spand, og hvor stor er den?
// Bruges når browseren ikke fik svar på sin PUT (net tabt på vejen), før siden
// opgiver uploaden. null = kunne ikke spørge (fx netfejl mod R2).
export async function originalStoerrelse(noegle: string): Promise<number | 'mangler' | null> {
  try {
    const aws = new AwsClient({
      accessKeyId: KEY_ID,
      secretAccessKey: SECRET,
      service: 's3',
      region: 'auto',
    });
    const svar = await aws.fetch(`${ENDPOINT}/${UPLOAD_BUCKET}/${noegle}`, { method: 'HEAD' });
    if (svar.status === 404) return 'mangler';
    if (!svar.ok) return null;
    const n = Number(svar.headers.get('content-length'));
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// P72: upload i bidder (S3-multipart) direkte til R2.
// Browseren sender bidder på VIDEO_DEL_BYTES (sidste bid mindre), et par ad
// gangen; fejler en bid, sendes kun den igen. Serveren starter uploaden,
// signerer adresser pr. bid og afslutter (ListParts -> Complete), så browseren
// aldrig skal kunne læse ETag (CORS-reglen i R2 er uændret: kun PUT).
// Afbrudte uploads ryddes af R2-livscyklussen (afbryd ufuldendte multipart
// efter 1 dag) + afbrydMultipart ved × / fejl.

function r2(): AwsClient {
  return new AwsClient({ accessKeyId: KEY_ID, secretAccessKey: SECRET, service: 's3', region: 'auto' });
}

function objektUrl(noegle: string): string {
  return `${ENDPOINT}/${UPLOAD_BUCKET}/${noegle}`;
}

function xmlFelt(xml: string, felt: string): string | null {
  const m = new RegExp(`<${felt}>([\\s\\S]*?)</${felt}>`).exec(xml);
  return m ? m[1] : null;
}

// Start en multipart-upload. Giver R2's UploadId.
export async function startMultipart(noegle: string, mime: string): Promise<string> {
  const svar = await r2().fetch(`${objektUrl(noegle)}?uploads`, {
    method: 'POST',
    headers: { 'content-type': mime },
  });
  const tekst = await svar.text();
  const id = svar.ok ? xmlFelt(tekst, 'UploadId') : null;
  if (!id) throw new Error(`CreateMultipartUpload ${svar.status}: ${tekst.slice(0, 200)}`);
  return id;
}

// Signeret PUT-adresse til én bid. Bidstørrelsen er en del af signaturen.
export async function signeretDelUrl(
  noegle: string,
  uploadId: string,
  delNr: number,
  bytes: number,
): Promise<string> {
  const url = new URL(objektUrl(noegle));
  url.searchParams.set('partNumber', String(delNr));
  url.searchParams.set('uploadId', uploadId);
  url.searchParams.set('X-Amz-Expires', '900'); // 15 min - browseren beder om nye ved 403
  const signeret = await r2().sign(
    new Request(url, { method: 'PUT', headers: { 'content-length': String(bytes) } }),
    { aws: { signQuery: true, allHeaders: true } },
  );
  return signeret.url;
}

export type MultipartDel = { nr: number; etag: string; bytes: number };

// De bidder R2 har modtaget. null = uploaden findes ikke (afsluttet/afbrudt).
export async function listDele(noegle: string, uploadId: string): Promise<MultipartDel[] | null> {
  const dele: MultipartDel[] = [];
  let marker = '';
  for (let runde = 0; runde < 20; runde++) {
    const url = new URL(objektUrl(noegle));
    url.searchParams.set('uploadId', uploadId);
    url.searchParams.set('max-parts', '1000');
    if (marker) url.searchParams.set('part-number-marker', marker);
    const svar = await r2().fetch(url.toString(), { method: 'GET' });
    const tekst = await svar.text();
    if (svar.status === 404 || tekst.includes('NoSuchUpload')) return null;
    if (!svar.ok) throw new Error(`ListParts ${svar.status}: ${tekst.slice(0, 200)}`);
    for (const m of tekst.matchAll(/<Part>([\s\S]*?)<\/Part>/g)) {
      const nr = Number(xmlFelt(m[1], 'PartNumber'));
      const etag = xmlFelt(m[1], 'ETag') ?? '';
      const bytes = Number(xmlFelt(m[1], 'Size'));
      if (nr > 0 && etag) dele.push({ nr, etag: etag.replace(/&quot;/g, '"'), bytes });
    }
    if (xmlFelt(tekst, 'IsTruncated') !== 'true') break;
    marker = xmlFelt(tekst, 'NextPartNumberMarker') ?? '';
    if (!marker) break;
  }
  return dele.sort((a, b) => a.nr - b.nr);
}

// Saml bidderne til én fil.
export async function afslutMultipart(noegle: string, uploadId: string, dele: MultipartDel[]): Promise<void> {
  const krop =
    '<CompleteMultipartUpload>' +
    dele
      .map((d) => `<Part><PartNumber>${d.nr}</PartNumber><ETag>${d.etag.replace(/"/g, '&quot;')}</ETag></Part>`)
      .join('') +
    '</CompleteMultipartUpload>';
  const url = new URL(objektUrl(noegle));
  url.searchParams.set('uploadId', uploadId);
  const svar = await r2().fetch(url.toString(), {
    method: 'POST',
    headers: { 'content-type': 'application/xml' },
    body: krop,
  });
  const tekst = await svar.text();
  // R2/S3 kan svare 200 med en <Error> i kroppen.
  if (!svar.ok || tekst.includes('<Error>')) throw new Error(`CompleteMultipartUpload ${svar.status}: ${tekst.slice(0, 200)}`);
}

// Afbryd (smid bidderne væk). Best effort - livscyklussen tager resten.
export async function afbrydMultipart(noegle: string, uploadId: string): Promise<void> {
  try {
    const url = new URL(objektUrl(noegle));
    url.searchParams.set('uploadId', uploadId);
    await r2().fetch(url.toString(), { method: 'DELETE' });
  } catch {
    /* livscyklussen rydder */
  }
}
