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

// Kortlivet, signeret PUT-adresse til originalen. Størrelse og type er en del
// af signaturen, så browseren kun kan lægge præcis den fil op, appen godkendte.
export async function signeretUploadUrl(
  noegle: string,
  bytes: number,
  mime: string,
): Promise<string> {
  const aws = new AwsClient({
    accessKeyId: KEY_ID,
    secretAccessKey: SECRET,
    service: 's3',
    region: 'auto',
  });
  const url = new URL(`${ENDPOINT}/${UPLOAD_BUCKET}/${noegle}`);
  url.searchParams.set('X-Amz-Expires', '900'); // 15 min
  const signeret = await aws.sign(
    new Request(url, {
      method: 'PUT',
      headers: { 'content-type': mime, 'content-length': String(bytes) },
    }),
    { aws: { signQuery: true, allHeaders: true } },
  );
  return signeret.url;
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
