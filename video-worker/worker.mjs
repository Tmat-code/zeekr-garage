// P59: video-arbejderen (Zeekr Garage). Kører på Pixa som egen Coolify-ressource.
//
// Tager ét job ad gangen fra databasen (video_tag_job), henter originalen fra
// den PRIVATE R2-spand, omkoder til H.264 MP4 (720p, max 30 fps, max 60 s, AAC)
// uden GPS/metadata, laver et stillbillede, lægger begge i den OFFENTLIGE spand
// (video.zeekr-garage.dk), sletter originalen og markerer videoen 'klar'.
// Ca. hvert 10. min: oprydning (gamle uploads) + tøm slettelisten i R2.
//
// Målt 30-11 (P59-forundersøgelsen): med loft 2 tråde tager et 40-sek.
// iPhone-HDR-klip ca. 1 min 45 s, og siden mærker det ikke. Loftet sættes i
// Coolify (CPU-limit 2). Midlertidige filer ligger i ARBEJDSMAPPE (en volume på
// disken), ikke i /tmp (= RAM på Pixa).
//
// Ingen afhængigheder ud over aws4fetch (S3-signering) - databasen nås via
// PostgREST med service-nøglen.

import { webcrypto } from 'node:crypto';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { AwsClient } from 'aws4fetch';
import {
  lavKlient,
  koerOprydning,
  cphNu,
  skalKoere,
  hentStatus,
  gemStatus,
  LOFT,
  MIN_ALDER_TIMER,
  KOERSELS_TIME,
} from './billed-oprydning.mjs';

if (!globalThis.crypto) globalThis.crypto = webcrypto; // Node 18

const env = (n, d = '') => (process.env[n] ?? d).trim();
const tal = (n, d) => {
  const v = Number(env(n, String(d)));
  return Number.isFinite(v) ? v : d;
};
const CFG = {
  supabaseUrl: env('SUPABASE_URL').replace(/\/+$/, ''),
  serviceKey: env('SUPABASE_SERVICE_ROLE_KEY'),
  r2Endpoint: env('R2_ENDPOINT').replace(/\/+$/, ''),
  r2Key: env('R2_ACCESS_KEY_ID'),
  r2Secret: env('R2_SECRET_ACCESS_KEY'),
  uploadBucket: env('R2_UPLOAD_BUCKET', 'zeekr-video-upload'),
  publicBucket: env('R2_PUBLIC_BUCKET', 'zeekr-video'),
  arbejde: env('ARBEJDSMAPPE', '/arbejde'),
  intervalMs: Number(env('INTERVAL_SEK', '10')) * 1000,
  oprydningMs: Number(env('OPRYDNING_MIN', '10')) * 60 * 1000,
  // P61: natlig oprydning af forældreløse billed-filer.
  billedTime: tal('BILLED_OPRYD_TIME', KOERSELS_TIME),
  billedLoft: tal('BILLED_OPRYD_LOFT', LOFT),
  // Kun til test: lavere alder (aldrig under 1 time) + kør én gang ved start.
  billedMinAlder: Math.max(1, tal('BILLED_OPRYD_MIN_ALDER_TIMER', MIN_ALDER_TIMER)),
  billedVedStart: env('BILLED_OPRYD_VED_START') === '1',
  // P75b: ubekræftede konti fjernes efter N dage (mindst 2 - databasen håndhæver det
  // også). Finder den flere end loftet på én gang, slettes intet.
  ubekraeftetDage: Math.max(2, tal('UBEKRAEFTET_DAGE', 7)),
  ubekraeftetLoft: Math.max(1, tal('UBEKRAEFTET_LOFT', 20)),
  // P79: én påmindelse til ubekræftede konti ca. 2 døgn efter oprettelsen.
  // PAAMINDELSE: "fra" (standard - intet sendes), "til" (alle) eller en
  // komma-liste med mails (kun dem - bruges til test med testkontoen).
  paamindelse: parsePaamindelse(env('PAAMINDELSE', 'fra')),
  paamindelseTimer: Math.max(24, tal('PAAMINDELSE_TIMER', 48)),
  paamindelseLoft: Math.max(1, tal('PAAMINDELSE_LOFT', 5)),
};

// P79: "fra" | "til" | liste med mails (små bogstaver). Alt andet = fra.
export function parsePaamindelse(v) {
  const s = String(v ?? '').trim().toLowerCase();
  if (s === 'til') return { tilstand: 'til', kun: [] };
  const kun = s.split(',').map((m) => m.trim()).filter((m) => m.includes('@'));
  if (kun.length) return { tilstand: 'kun', kun };
  return { tilstand: 'fra', kun: [] };
}
export function maaFaaPaamindelse(cfg, email) {
  if (cfg.tilstand === 'til') return true;
  if (cfg.tilstand === 'kun') return cfg.kun.includes(String(email ?? '').trim().toLowerCase());
  return false;
}
export const GRAENSER = {
  maksBytes: 300 * 1024 * 1024,
  maksSek: 60,
  maksPx: 1280,
  maksFps: 30,
  ffmpegTimeoutMs: 10 * 60 * 1000,
};

const log = (...a) => console.log(new Date().toISOString(), ...a);

// --------------------------------------------------------------------------
// Database (PostgREST, service-rollen)
// --------------------------------------------------------------------------
async function db(sti, { method = 'GET', body, prefer } = {}) {
  const res = await fetch(`${CFG.supabaseUrl}/rest/v1/${sti}`, {
    method,
    headers: {
      apikey: CFG.serviceKey,
      Authorization: `Bearer ${CFG.serviceKey}`,
      'Content-Type': 'application/json',
      ...(prefer ? { Prefer: prefer } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const tekst = await res.text();
  if (!res.ok) throw new Error(`db ${method} ${sti.split('?')[0]}: ${res.status} ${tekst.slice(0, 200)}`);
  return tekst ? JSON.parse(tekst) : null;
}
const rpc = (navn, body = {}) => db(`rpc/${navn}`, { method: 'POST', body });
const opdater = (id, felter) =>
  db(`forum_videoer?id=eq.${id}`, {
    method: 'PATCH',
    body: { ...felter, updated_at: new Date().toISOString() },
    prefer: 'return=minimal',
  });

// --------------------------------------------------------------------------
// R2 (S3-API)
// --------------------------------------------------------------------------
const aws = () =>
  new AwsClient({ accessKeyId: CFG.r2Key, secretAccessKey: CFG.r2Secret, service: 's3', region: 'auto' });
const r2Url = (bucket, key) =>
  `${CFG.r2Endpoint}/${bucket}/${key.split('/').map(encodeURIComponent).join('/')}`;

async function r2Head(bucket, key) {
  const res = await aws().fetch(r2Url(bucket, key), { method: 'HEAD' });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`r2 head ${res.status}`);
  return { bytes: Number(res.headers.get('content-length') ?? 0) };
}
async function r2Hent(bucket, key, fil) {
  const res = await aws().fetch(r2Url(bucket, key));
  if (!res.ok || !res.body) throw new Error(`r2 get ${res.status}`);
  await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(fil));
}
async function r2Laeg(bucket, key, fil, type) {
  const data = await fsp.readFile(fil);
  const res = await aws().fetch(r2Url(bucket, key), {
    method: 'PUT',
    body: data,
    headers: {
      'content-type': type,
      'cache-control': 'public, max-age=31536000, immutable',
    },
  });
  if (!res.ok) throw new Error(`r2 put ${res.status} ${(await res.text()).slice(0, 200)}`);
  return data.length;
}
async function r2Slet(bucket, key) {
  const res = await aws().fetch(r2Url(bucket, key), { method: 'DELETE' });
  if (!res.ok && res.status !== 404) throw new Error(`r2 delete ${res.status}`);
}

// --------------------------------------------------------------------------
// ffmpeg
// --------------------------------------------------------------------------
function koer(cmd, args, timeoutMs = GRAENSER.ffmpegTimeoutMs) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    aktivProces = p;
    let ud = '';
    let fejl = '';
    p.stdout.on('data', (d) => (ud += d));
    p.stderr.on('data', (d) => {
      fejl += d;
      if (fejl.length > 20000) fejl = fejl.slice(-10000);
    });
    const t = setTimeout(() => p.kill('SIGKILL'), timeoutMs);
    p.on('error', reject);
    p.on('close', (kode) => {
      clearTimeout(t);
      aktivProces = null;
      if (kode === 0) resolve(ud);
      else reject(new Error(`${cmd} kode ${kode}: ${fejl.slice(-400)}`));
    });
  });
}

export async function probe(fil) {
  const ud = await koer('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', fil], 60000);
  return JSON.parse(ud);
}

const rens = (s) => String(s ?? '').replace(/[,\s]/g, '');
function fps(s) {
  const [a, b] = String(s ?? '').split('/').map(Number);
  return a && b ? a / b : a || 0;
}
function rotation(stream) {
  const sd = (stream.side_data_list ?? []).find((d) => d.rotation !== undefined);
  const r = Number(sd?.rotation ?? stream.tags?.rotate ?? 0);
  return ((Math.round(r) % 360) + 360) % 360;
}
const lige = (n) => Math.max(2, Math.round(n / 2) * 2);

// Analysér originalen -> hvad omkodningen skal gøre.
export function plan(info) {
  const streams = info.streams ?? [];
  const video = streams.find((s) => s.codec_type === 'video' && !s.disposition?.attached_pic);
  if (!video) return { fejl: 'ikke-video' };
  const lyd = streams.filter((s) => s.codec_type === 'audio');
  // iPhone: AAC-sporet (rumlig lyd ligger i apple_apac, som vi ikke kan bruge).
  const aac = lyd.find((s) => s.codec_name === 'aac') ?? lyd[0] ?? null;
  const trc = rens(video.color_transfer);
  const hdr = trc === 'arib-std-b67' || trc === 'smpte2084';
  const rot = rotation(video);
  let w = Number(video.width) || 0;
  let h = Number(video.height) || 0;
  if (rot === 90 || rot === 270) [w, h] = [h, w];
  const lang = Math.max(w, h) || GRAENSER.maksPx;
  const f = Math.min(1, GRAENSER.maksPx / lang);
  const varighed = Number(info.format?.duration ?? video.duration ?? 0) || null;
  const kildeFps = fps(video.avg_frame_rate) || fps(video.r_frame_rate);
  return {
    videoIndex: video.index,
    lydIndex: aac ? aac.index : null,
    hdr,
    bredde: w ? lige(w * f) : null,
    hoejde: h ? lige(h * f) : null,
    varighed: varighed ? Math.min(varighed, GRAENSER.maksSek) : null,
    fps30: kildeFps > GRAENSER.maksFps + 0.5,
  };
}

// Skalér FØRST (kun 44 % af billedpunkterne skal farve-omregnes - målt 36 %
// hurtigere på Pixa), så HDR -> almindelige farver (bt709).
export function filterkaede(p, medFps = true) {
  const m = GRAENSER.maksPx;
  const dele = [`scale=w='if(gte(iw,ih),min(${m},iw),-2)':h='if(gte(iw,ih),-2,min(${m},ih))'`];
  if (p.hdr) {
    dele.push(
      'zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p',
    );
  }
  if (medFps && p.fps30) dele.push(`fps=${GRAENSER.maksFps}`);
  return dele.join(',');
}

export function ffmpegArgs(p, ind, ud) {
  const a = ['-nostdin', '-hide_banner', '-y', '-i', ind, '-t', String(GRAENSER.maksSek)];
  a.push('-map', `0:${p.videoIndex}`);
  if (p.lydIndex !== null) a.push('-map', `0:${p.lydIndex}`);
  // Ingen metadata af nogen art (GPS, tidspunkt, telefonmodel, kapitler).
  a.push('-map_metadata', '-1', '-map_metadata:s:v', '-1', '-map_metadata:s:a', '-1', '-map_chapters', '-1');
  a.push('-vf', filterkaede(p));
  a.push(
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '26', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
  );
  if (p.lydIndex !== null) a.push('-c:a', 'aac', '-b:a', '128k', '-ac', '2');
  a.push('-movflags', '+faststart', '-f', 'mp4', ud);
  return a;
}

export function stillArgs(p, ind, ud) {
  const ss = p.varighed ? Math.min(1, p.varighed / 2) : 0;
  return [
    '-nostdin', '-hide_banner', '-y', '-ss', ss.toFixed(2), '-i', ind,
    '-frames:v', '1', '-map', `0:${p.videoIndex}`, '-map_metadata', '-1',
    '-vf', filterkaede(p, false), '-q:v', '4', '-f', 'image2', ud,
  ];
}

// Finder GPS/placering i en fil? (bruges som sidste værn på resultatet)
export function harPlacering(info) {
  const alle = [info.format?.tags ?? {}, ...(info.streams ?? []).map((s) => s.tags ?? {})];
  return alle.some((t) => Object.keys(t).some((k) => /location|gps|iso6709/i.test(k)));
}

// --------------------------------------------------------------------------
// Ét job
// --------------------------------------------------------------------------
let aktivProces = null;
let aktivtJob = null;

async function behandl(job) {
  const mappe = path.join(CFG.arbejde, job.id);
  const ind = path.join(mappe, 'original');
  const ud = path.join(mappe, 'video.mp4');
  const still = path.join(mappe, 'still.jpg');
  const mp4Key = `v/${job.id}/video.mp4`;
  const stillKey = `v/${job.id}/still.jpg`;
  const t0 = Date.now();
  await fsp.mkdir(mappe, { recursive: true });
  const fejl = async (kode, e) => {
    if (stop) return; // vi lukker ned - jobbet lægges tilbage i køen af luk()
    log(`job ${job.id}: FEJL ${kode}`, e?.message ?? '');
    await opdater(job.id, { status: 'fejl', fejl: kode, mp4_key: null, still_key: null }).catch((x) =>
      log('kunne ikke markere fejl', x.message),
    );
    await r2Slet(CFG.publicBucket, stillKey).catch(() => {});
    await r2Slet(CFG.publicBucket, mp4Key).catch(() => {});
    await r2Slet(CFG.uploadBucket, job.original_key).catch(() => {});
  };
  try {
    const hoved = await r2Head(CFG.uploadBucket, job.original_key);
    if (!hoved) return await fejl('mangler');
    if (hoved.bytes > GRAENSER.maksBytes) return await fejl('for-stor');
    await r2Hent(CFG.uploadBucket, job.original_key, ind);

    let info;
    try {
      info = await probe(ind);
    } catch (e) {
      return await fejl('ulaeselig', e);
    }
    const p = plan(info);
    if (p.fejl) return await fejl(p.fejl);
    log(`job ${job.id}: ${(hoved.bytes / 1048576).toFixed(1)} MB, ${p.varighed ?? '?'} s, HDR ${p.hdr}, ${p.bredde}x${p.hoejde}`);

    // Stillbillede først (ca. 1 s), så tråden viser det, mens videoen omkodes.
    try {
      await koer('ffmpeg', stillArgs(p, ind, still), 120000);
      const sb = await r2Laeg(CFG.publicBucket, stillKey, still, 'image/jpeg');
      await opdater(job.id, { still_key: stillKey, still_bytes: sb, bredde: p.bredde, hoejde: p.hoejde });
    } catch (e) {
      log(`job ${job.id}: stillbillede fejlede (fortsætter)`, e.message);
    }

    try {
      await koer('ffmpeg', ffmpegArgs(p, ind, ud));
    } catch (e) {
      return await fejl('omkodning', e);
    }
    const resultat = await probe(ud);
    if (harPlacering(resultat)) return await fejl('gps');
    const v = (resultat.streams ?? []).find((s) => s.codec_type === 'video');
    const mb = await r2Laeg(CFG.publicBucket, mp4Key, ud, 'video/mp4');
    await opdater(job.id, {
      status: 'klar',
      mp4_key: mp4Key,
      mp4_bytes: mb,
      bredde: Number(v?.width) || p.bredde,
      hoejde: Number(v?.height) || p.hoejde,
      varighed: Number(resultat.format?.duration) || p.varighed,
      fejl: null,
    });
    await r2Slet(CFG.uploadBucket, job.original_key).catch((e) => log('original ikke slettet (livscyklus tager den)', e.message));
    log(`job ${job.id}: klar på ${((Date.now() - t0) / 1000).toFixed(1)} s, ${(mb / 1048576).toFixed(1)} MB`);
  } catch (e) {
    // Netværk/DB: lad jobbet stå i 'behandles' - det tages igen efter 20 min
    // (højst 3 forsøg), så et kort udfald ikke giver en fejlet video.
    log(`job ${job.id}: afbrudt`, e.message);
  } finally {
    await fsp.rm(mappe, { recursive: true, force: true }).catch(() => {});
  }
}

// --------------------------------------------------------------------------
// Oprydning: gamle uploads + slettelisten
// --------------------------------------------------------------------------
async function oprydning() {
  try {
    const [r] = (await rpc('video_oprydning')) ?? [];
    const raekker = (await db('video_sletninger?select=id,spand,noegle&order=id&limit=200')) ?? [];
    let n = 0;
    for (const s of raekker) {
      const bucket = s.spand === 'upload' ? CFG.uploadBucket : CFG.publicBucket;
      try {
        await r2Slet(bucket, s.noegle);
        await db(`video_sletninger?id=eq.${s.id}`, { method: 'DELETE', prefer: 'return=minimal' });
        n++;
      } catch (e) {
        log('sletning fejlede (prøver igen senere)', s.noegle, e.message);
      }
    }
    if (n || r?.slettede_uploads || r?.opgivne) {
      log(`oprydning: ${n} filer slettet i R2, ${r?.slettede_uploads ?? 0} gamle uploads, ${r?.opgivne ?? 0} opgivne`);
    }
  } catch (e) {
    log('oprydning fejlede', e.message);
  }
}

// --------------------------------------------------------------------------
// P75b: ubekræftede konti (aldrig bekræftet, aldrig logget ind, ingen rolle,
// intet indhold) fjernes efter UBEKRAEFTET_DAGE dage. Al kontrol sker i
// databasen (p75_auto_ryd_ubekraeftede); her kaldes den bare.
// --------------------------------------------------------------------------
async function ubekraeftetOprydning() {
  try {
    const svar = await rpc('p75_auto_ryd_ubekraeftede', {
      p_dage: CFG.ubekraeftetDage,
      p_loft: CFG.ubekraeftetLoft,
    });
    const r = Array.isArray(svar) ? svar[0] : svar;
    if (r?.stoppet) {
      log(`ubekræftede konti STOPPET: ${r.fundet} fundet (loft ${CFG.ubekraeftetLoft}) - intet slettet`);
    } else if (r?.fundet) {
      log(`ubekræftede konti: ${r.slettet} af ${r.fundet} slettet (over ${CFG.ubekraeftetDage} dage)`);
    }
  } catch (e) {
    log('ubekræftede konti: oprydning fejlede', e.message);
  }
}

// --------------------------------------------------------------------------
// P79: én påmindelse pr. ubekræftet konto. Databasen vælger kontoerne (samme
// gruppe som P75b sletter, PAAMINDELSE_TIMER timer til 6 dage gamle, ikke
// påmindet før) og markerer FØR afsendelsen, så ingen får to. Mailen er GoTrues
// egen bekræft-mail (nyt link, brugerens sprog) via /auth/v1/resend; flaget
// `paamindelse` i user_metadata får skabelonen til at vise påmindelses-linjen
// og fjernes straks efter. Mails logges aldrig.
// --------------------------------------------------------------------------
async function gensendBekraeft(email) {
  const res = await fetch(`${CFG.supabaseUrl}/auth/v1/resend`, {
    method: 'POST',
    headers: {
      apikey: CFG.serviceKey,
      Authorization: `Bearer ${CFG.serviceKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ type: 'signup', email }),
  });
  if (!res.ok) throw new Error(`resend: ${res.status} ${(await res.text()).slice(0, 200)}`);
}

async function paamindelser() {
  if (CFG.paamindelse.tilstand === 'fra') return;
  try {
    await rpc('p79_fjern_flag', {}); // rester fra en afbrudt kørsel
    const kandidater = (await rpc('p79_paamindelse_kandidater', { p_timer: CFG.paamindelseTimer })) ?? [];
    const valgt = kandidater.filter((k) => maaFaaPaamindelse(CFG.paamindelse, k.email)).slice(0, CFG.paamindelseLoft);
    let sendt = 0;
    let fejl = 0;
    for (const k of valgt) {
      if (!(await rpc('p79_tag_paamindelse', { p_user_id: k.id }))) continue;
      try {
        await gensendBekraeft(k.email);
        sendt++;
      } catch (e) {
        fejl++;
        log('påmindelse: afsendelse fejlede (prøves ikke igen)', e.message);
      } finally {
        await rpc('p79_fjern_flag', { p_user_id: k.id }).catch((e) => log('påmindelse: flag ikke fjernet', e.message));
      }
    }
    if (sendt || fejl) log(`påmindelser: ${sendt} sendt${fejl ? `, ${fejl} fejlede` : ''} (${kandidater.length} ventede)`);
  } catch (e) {
    log('påmindelser fejlede', e.message);
  }
}

// --------------------------------------------------------------------------
// P61: forældreløse billed-filer, én gang pr. nat (ca. kl. 04 dansk tid)
// --------------------------------------------------------------------------
let billedSidsteDato = null; // dansk dato for seneste færdige kørsel (ok/stoppet)
let billedNaesteTjek = 0;
let billedTvingVedStart = CFG.billedVedStart;

async function billedOprydningHvisTid() {
  if (Date.now() < billedNaesteTjek) return;
  billedNaesteTjek = Date.now() + 60 * 1000; // tjek højst én gang i minuttet
  const k = lavKlient({ url: CFG.supabaseUrl, noegle: CFG.serviceKey });
  const nu = cphNu();
  if (!billedTvingVedStart && !skalKoere(nu, billedSidsteDato, CFG.billedTime)) return;
  billedTvingVedStart = false;
  const t0 = Date.now();
  let status;
  try {
    const r = await koerOprydning(k, { loft: CFG.billedLoft, minAlderTimer: CFG.billedMinAlder });
    status = { version: 1, tid: new Date().toISOString(), dato: nu.dato, ...r, fejl: null, varighedMs: Date.now() - t0 };
    billedSidsteDato = nu.dato;
    log(
      r.udfald === 'stoppet'
        ? `billed-oprydning STOPPET: ${r.fundet} filer fundet (loft ${r.loft}) - intet slettet`
        : `billed-oprydning: ${r.fjernet} af ${r.fundet} filer fjernet`,
      JSON.stringify(r.pr),
    );
  } catch (e) {
    // Fejl (fx storage nede): prøv igen om en time, samme nat.
    billedNaesteTjek = Date.now() + 60 * 60 * 1000;
    status = { version: 1, tid: new Date().toISOString(), dato: nu.dato, udfald: 'fejl', fundet: 0, fjernet: 0, loft: CFG.billedLoft, fejl: String(e?.message ?? e).slice(0, 300) };
    log('billed-oprydning fejlede (prøver igen om en time)', status.fejl);
  }
  await gemStatus(k, status).catch((e) => log('billed-oprydning: status ikke gemt', e.message));
}

// --------------------------------------------------------------------------
// Løkken
// --------------------------------------------------------------------------
const sov = (ms) => new Promise((r) => setTimeout(r, ms));
let stop = false;

async function main() {
  const mangler = ['supabaseUrl', 'serviceKey', 'r2Endpoint', 'r2Key', 'r2Secret'].filter((k) => !CFG[k]);
  if (mangler.length) {
    log('Mangler indstillinger:', mangler.join(', '), '- venter (sæt dem i Coolify og genstart).');
    while (!stop) await sov(60000);
    return;
  }
  await fsp.mkdir(CFG.arbejde, { recursive: true });
  // Rester fra en afbrudt kørsel.
  for (const d of await fsp.readdir(CFG.arbejde).catch(() => [])) {
    await fsp.rm(path.join(CFG.arbejde, d), { recursive: true, force: true }).catch(() => {});
  }
  const filtre = await koer('ffmpeg', ['-hide_banner', '-filters'], 30000).catch(() => '');
  log(`video-arbejder klar. zscale (HDR): ${/\bzscale\b/.test(filtre) ? 'ja' : 'NEJ - iPhone-HDR vil se forkert ud'}`);

  // P61: hvornår kørte billed-oprydningen sidst? (så en genstart ikke kører den igen)
  try {
    const st = await hentStatus(lavKlient({ url: CFG.supabaseUrl, noegle: CFG.serviceKey }));
    if (st && st.udfald !== 'fejl' && typeof st.dato === 'string') billedSidsteDato = st.dato;
  } catch (e) {
    log('billed-oprydning: kunne ikke læse status', e.message);
  }
  log(
    `billed-oprydning: hver nat fra kl. ${CFG.billedTime} (loft ${CFG.billedLoft}, alder ${CFG.billedMinAlder} t)` +
      `, sidst ${billedSidsteDato ?? 'aldrig'}${CFG.billedVedStart ? ', kører nu (test)' : ''}`,
  );
  log(`ubekræftede konti: fjernes efter ${CFG.ubekraeftetDage} dage (loft ${CFG.ubekraeftetLoft}), tjek hvert ${CFG.oprydningMs / 60000}. min`);
  log(
    `påmindelser: ${CFG.paamindelse.tilstand === 'kun' ? `kun ${CFG.paamindelse.kun.length} test-mail(s)` : CFG.paamindelse.tilstand}` +
      ` (efter ${CFG.paamindelseTimer} t, højst ${CFG.paamindelseLoft} pr. kørsel)`,
  );

  let sidsteOprydning = 0;
  while (!stop) {
    try {
      await billedOprydningHvisTid();
      if (Date.now() - sidsteOprydning > CFG.oprydningMs) {
        sidsteOprydning = Date.now();
        await oprydning();
        await ubekraeftetOprydning();
        await paamindelser();
      }
      const jobs = (await rpc('video_tag_job')) ?? [];
      const job = Array.isArray(jobs) ? jobs[0] : jobs;
      if (job && job.id) {
        aktivtJob = job;
        await behandl(job);
        aktivtJob = null;
        continue; // næste job med det samme
      }
    } catch (e) {
      log('løkke-fejl', e.message);
    }
    await sov(CFG.intervalMs);
  }
}

// Coolify genstarter/opdaterer: stop ffmpeg og læg jobbet tilbage i køen.
async function luk() {
  if (stop) return;
  stop = true;
  log('stopper ...');
  if (aktivProces) aktivProces.kill('SIGKILL');
  if (aktivtJob) {
    await opdater(aktivtJob.id, { status: 'venter', forsoeg: Math.max(0, (aktivtJob.forsoeg ?? 1) - 1) }).catch(() => {});
  }
  process.exit(0);
}
process.on('SIGTERM', luk);
process.on('SIGINT', luk);

if (process.argv[1] && process.argv[1].endsWith('worker.mjs') && !process.env.P59_TEST) {
  main().catch((e) => {
    log('fatal', e);
    process.exit(1);
  });
}
