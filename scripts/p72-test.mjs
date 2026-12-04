// P72: video-upload i bidder. Kør: node scripts/p72-test.mjs
// Valgfrit mod en S3-emulator (fx `moto_server -p 5055`):
//   P72_S3=http://127.0.0.1:5055 node scripts/p72-test.mjs
//
// A: kode-tjek. B: bid-logikken med en falsk afsender (net-fejl, offline,
// udløbet adresse, ×). C: hele multipart-turen mod S3 (start, signerede bidder,
// ListParts, saml, HEAD, afbryd).

import fs from 'node:fs';
import path from 'node:path';
import jitiFabrik from 'jiti';

const ROD = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const laes = (p) => fs.readFileSync(path.join(ROD, p), 'utf8');
let ok = 0;
let fejl = 0;
function tjek(b, besked) {
  if (b) ok++;
  else {
    fejl++;
    console.log('FEJL:', besked);
  }
}

// --- A: kode-tjek ---------------------------------------------------------
const upload = laes('components/forum/VideoUpload.tsx');
tjek(upload.includes('uploadIBidder('), 'komponenten bruger ikke bidder');
tjek(!upload.includes("xhr.open('PUT', r.data.url)"), 'den gamle ene PUT er der stadig');
tjek(upload.includes('tjekVideoUpload(id,'), 'P59b: R2-tjekket før vi opgiver mangler');
tjek(upload.includes("res.udfald !== 'afbrudt'"), '× må ikke udløse R2-tjek');
tjek(upload.includes('annullerVideoUpload(id, uploadId)'), 'afbrudt upload ryddes ikke i R2');
tjek(upload.includes('t.venterNet(pct)'), 'ingen besked mens nettet er væk');
const va = laes('app/forum/video-actions.ts');
for (const f of ['startVideoUpload', 'signerVideoDele', 'faerdigVideoUpload', 'annullerVideoUpload', 'tjekVideoUpload'])
  tjek(new RegExp(`export async function ${f}\\b`).test(va), `${f} mangler`);
tjek(va.includes('[video] multipart:'), 'log-linjen for bidder mangler');
tjek(va.includes('[video] upload-tjek'), 'P59b-loglinjen mangler');
tjek(/r\.user_id !== user\.id/.test(va), 'egenUpload tjekker ikke ejer');
tjek(va.includes("r.status !== 'uploader' || r.post_id"), 'egenUpload tjekker ikke status/kobling');
const vs = laes('lib/video-server.ts');
tjek(!vs.includes('signeretUploadUrl'), 'gammel signering ligger stadig');
tjek(vs.includes("'content-length': String(bytes)"), 'bidstørrelsen er ikke signeret');
for (const l of ['da', 'sv', 'en']) tjek(/\bventerNet:/.test(laes(`lib/i18n/${l}.ts`)), `${l}: venterNet mangler`);
for (const p of [
  'app/forum/video-actions.ts',
  'lib/video-server.ts',
  'lib/video-bidder.ts',
  'lib/video.ts',
  'components/forum/VideoUpload.tsx',
  'scripts/p72-test.mjs',
])
  tjek(!/[\u2013\u2014]/.test(laes(p)), `lang tankestreg i ${p}`);

// --- B: bid-logikken -------------------------------------------------------
const jitiKraev = jitiFabrik(new URL(import.meta.url).pathname, { alias: { '@': ROD }, interopDefault: true });
const jiti = { import: async (p) => jitiKraev(p) };
const { uploadIBidder } = await jiti.import(path.join(ROD, 'lib/video-bidder.ts'));
const { antalDele, delStoerrelse, VIDEO_DEL_BYTES } = await jiti.import(path.join(ROD, 'lib/video.ts'));

const MB = 1024 * 1024;
tjek(VIDEO_DEL_BYTES >= 5 * MB, 'bidder under 5 MiB (S3-minimum)');
tjek(antalDele(300 * MB) <= 10000, 'for mange bidder ved 300 MB');
tjek(antalDele(1) === 1 && delStoerrelse(1, 1) === 1, 'lille fil = 1 bid');
const n36 = antalDele(36 * MB);
let sum = 0;
for (let d = 1; d <= n36; d++) sum += delStoerrelse(36 * MB, d);
tjek(sum === 36 * MB, 'bidstørrelserne giver ikke hele filen');

const nulVent = async () => {};
function falsk({ plan = {}, online = () => true } = {}) {
  const sendt = new Map();
  const forsoeg = new Map();
  let samtidig = 0;
  let maksSamtidig = 0;
  const signeret = [];
  const send = async (url, data, onF, signal) => {
    const nr = Number(new URL(url).searchParams.get('n'));
    const i = (forsoeg.get(nr) ?? 0) + 1;
    forsoeg.set(nr, i);
    samtidig++;
    maksSamtidig = Math.max(maksSamtidig, samtidig);
    await new Promise((r) => setTimeout(r, 2));
    samtidig--;
    if (signal.aborted) return 'afbrudt';
    const u = (plan[nr] ?? [])[i - 1] ?? 'ok';
    if (u === 'ok') {
      onF(data.size / 2);
      sendt.set(nr, data.size);
    }
    return u;
  };
  const signer = async (nr) => {
    signeret.push(...nr);
    return nr.map((x) => ({ nr: x, url: `https://r2.test/x?n=${x}&v=${signeret.length}` }));
  };
  return { send, signer, sendt, forsoeg, signeret, get maksSamtidig() { return maksSamtidig; }, online };
}

const fil36 = new Blob([new Uint8Array(36 * MB)]);

{
  const f = falsk();
  let sidst = 0;
  let over = false;
  const r = await uploadIBidder({
    fil: fil36,
    signer: f.signer,
    send: f.send,
    onFremdrift: (s, i) => {
      if (s > i) over = true;
      sidst = s;
    },
    vent: nulVent,
    signal: new AbortController().signal,
  });
  tjek(r.ok && r.genforsoeg === 0, 'B1: almindelig upload lykkes ikke');
  tjek(f.sendt.size === n36, 'B1: ikke alle bidder sendt');
  tjek([...f.forsoeg.values()].every((x) => x === 1), 'B1: bidder sendt mere end én gang');
  tjek(f.maksSamtidig >= 2 && f.maksSamtidig <= 3, `B1: samtidighed ${f.maksSamtidig} (skal være 2-3)`);
  tjek(!over && sidst === fil36.size, 'B1: fremdrift forkert');
}
{
  const f = falsk({ plan: { 2: ['fejl', 'fejl'] } });
  const r = await uploadIBidder({ fil: fil36, signer: f.signer, send: f.send, vent: nulVent, signal: new AbortController().signal });
  tjek(r.ok && r.genforsoeg === 2, 'B2: fejlet bid sendes ikke igen');
  tjek(f.forsoeg.get(2) === 3 && f.forsoeg.get(1) === 1 && f.forsoeg.get(3) === 1, 'B2: andre bidder blev sendt igen');
}
{
  // Offline (flytilstand): 4 fejl mens offline tæller ikke, maks 2 forsøg holder.
  let online = true;
  let fejlTal = 0;
  const f = falsk();
  const send = async (url, data, onF, signal) => {
    const nr = Number(new URL(url).searchParams.get('n'));
    if (nr === 3 && fejlTal < 4) {
      fejlTal++;
      online = false;
      return 'fejl';
    }
    return f.send(url, data, onF, signal);
  };
  const venter = [];
  const r = await uploadIBidder({
    fil: fil36,
    signer: f.signer,
    send,
    erOnline: () => online,
    venTilNet: async () => {
      await new Promise((x) => setTimeout(x, 5));
      online = true;
      return true;
    },
    onVenterNet: (v) => venter.push(v),
    maksForsoeg: 2,
    vent: nulVent,
    signal: new AbortController().signal,
  });
  tjek(r.ok, 'B3: upload overlever ikke offline');
  tjek(venter.includes(true) && venter.at(-1) === false, 'B3: "venter på net" vises/skjules ikke');
}
{
  const f = falsk({ plan: { 1: ['udloebet'] } });
  const r = await uploadIBidder({ fil: fil36, signer: f.signer, send: f.send, vent: nulVent, signal: new AbortController().signal });
  tjek(r.ok, 'B4: udløbet adresse giver ikke ny');
  tjek(f.signeret.filter((x) => x === 1).length >= 2, 'B4: bid 1 blev ikke signeret igen');
}
{
  const f = falsk({ plan: { 4: Array(10).fill('fejl') } });
  const r = await uploadIBidder({ fil: fil36, signer: f.signer, send: f.send, vent: nulVent, maksForsoeg: 3, signal: new AbortController().signal });
  tjek(!r.ok && /bid 4/.test(r.udfald), 'B5: opgiver ikke efter maks forsøg');
  tjek(f.forsoeg.get(4) === 3, 'B5: forkert antal forsøg');
}
{
  const f = falsk();
  const ac = new AbortController();
  const p = uploadIBidder({ fil: fil36, signer: f.signer, send: f.send, vent: nulVent, signal: ac.signal });
  setTimeout(() => ac.abort(), 1);
  const r = await p;
  tjek(!r.ok && r.udfald === 'afbrudt', 'B6: × stopper ikke uploaden');
  tjek(f.sendt.size < n36, 'B6: alt blev sendt trods ×');
}
{
  const f = falsk();
  const r = await uploadIBidder({ fil: new Blob([new Uint8Array(1000)]), signer: f.signer, send: f.send, vent: nulVent, signal: new AbortController().signal });
  tjek(r.ok && f.sendt.size === 1, 'B7: lille fil');
}
{
  // Signeringen fejler midlertidigt (fx serveren tabt) -> prøver igen.
  const f = falsk();
  let gang = 0;
  const signer = async (nr) => (gang++ === 0 ? null : f.signer(nr));
  const r = await uploadIBidder({ fil: fil36, signer, send: f.send, vent: nulVent, signal: new AbortController().signal });
  tjek(r.ok, 'B8: overlever ikke en fejlet signering');
}

// --- C: mod en S3-emulator ------------------------------------------------
const S3 = process.env.P72_S3;
if (S3) {
  process.env.R2_ENDPOINT = S3;
  process.env.R2_ACCESS_KEY_ID = 'test';
  process.env.R2_SECRET_ACCESS_KEY = 'test';
  process.env.R2_UPLOAD_BUCKET = 'p72-test';
  const vs2 = await jiti.import(path.join(ROD, 'lib/video-server.ts'));
  const { AwsClient } = await import('aws4fetch');
  const aws = new AwsClient({ accessKeyId: 'test', secretAccessKey: 'test', service: 's3', region: 'auto' });
  await fetch(`${S3}/p72-test`, { method: 'PUT' });
  const bytes = 20 * MB + 12345;
  const data = new Uint8Array(bytes);
  for (let i = 0; i < bytes; i += 4096) data[i] = (i / 4096) % 251;
  const fil = new Blob([data]);
  const noegle = 'orig/test/p72.mov';
  const uploadId = await vs2.startMultipart(noegle, 'video/quicktime');
  tjek(!!uploadId, 'C1: ingen UploadId');
  const n = antalDele(bytes);
  const send = async (url, del, onF) => {
    const s = await fetch(url, { method: 'PUT', body: del });
    onF(del.size);
    return s.ok ? 'ok' : s.status === 403 ? 'udloebet' : 'fejl';
  };
  const signer = async (nr) =>
    Promise.all(nr.map(async (d) => ({ nr: d, url: await vs2.signeretDelUrl(noegle, uploadId, d, delStoerrelse(bytes, d)) })));
  // Bid 2 fejler første gang (som et net-hik).
  let hik = true;
  const r = await uploadIBidder({
    fil,
    signer,
    send: async (url, del, onF, sig) => {
      if (hik && new URL(url).searchParams.get('partNumber') === '2') {
        hik = false;
        return 'fejl';
      }
      return send(url, del, onF, sig);
    },
    vent: nulVent,
    signal: new AbortController().signal,
  });
  tjek(r.ok && r.genforsoeg === 1, 'C2: upload mod S3 lykkedes ikke');
  const dele = await vs2.listDele(noegle, uploadId);
  tjek(dele?.length === n && dele.every((d) => d.bytes === delStoerrelse(bytes, d.nr)), 'C3: ListParts passer ikke');
  await vs2.afslutMultipart(noegle, uploadId, dele);
  tjek((await vs2.originalStoerrelse(noegle)) === bytes, 'C4: samlet fil har forkert størrelse');
  const hentet = new Uint8Array(await (await aws.fetch(`${S3}/p72-test/${noegle}`)).arrayBuffer());
  tjek(hentet.length === bytes && hentet.every((b, i) => b === data[i]), 'C5: samlet fil er ikke identisk');
  tjek((await vs2.listDele(noegle, uploadId)) === null, 'C6: afsluttet upload findes stadig');
  // Afbryd: start, send 1 bid, afbryd -> findes ikke.
  const u2 = await vs2.startMultipart('orig/test/p72b.mov', 'video/mp4');
  const url1 = await vs2.signeretDelUrl('orig/test/p72b.mov', u2, 1, VIDEO_DEL_BYTES);
  await fetch(url1, { method: 'PUT', body: new Blob([new Uint8Array(VIDEO_DEL_BYTES)]) });
  tjek((await vs2.listDele('orig/test/p72b.mov', u2))?.length === 1, 'C7: bid 1 ikke modtaget');
  await vs2.afbrydMultipart('orig/test/p72b.mov', u2);
  tjek((await vs2.listDele('orig/test/p72b.mov', u2)) === null, 'C8: afbrudt upload findes stadig');
  tjek((await vs2.originalStoerrelse('orig/test/p72b.mov')) === 'mangler', 'C9: afbrudt upload blev til en fil');
} else {
  console.log('(C sprunget over - sæt P72_S3 for at teste mod en S3-emulator)');
}

console.log(`p72-test: ${ok}/${ok + fejl}`);
process.exit(fejl ? 1 : 0);
