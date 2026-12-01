#!/usr/bin/env node
// P61: automatisk oprydning af forældreløse billed-filer.
// Kører video-arbejderens modul (video-worker/billed-oprydning.mjs) OG den manuelle
// knaps kode (lib/storage-oprydning.ts via supabase-js) mod den SAMME mock af
// Supabase (storage + PostgREST) og tjekker at de finder præcis de samme filer.
// Derudover: loftet, status-filen (+ oprettelse af 'drift'-bucketen), tidsplanen
// og teksten i Værkstedet.
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROD = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(import.meta.url);
const jiti = require('jiti')(import.meta.url, { alias: { '@': ROD }, interopDefault: true });

const W = await import(path.join(ROD, 'video-worker/billed-oprydning.mjs'));
const L = jiti(path.join(ROD, 'lib/storage-oprydning.ts'));
const T = jiti(path.join(ROD, 'lib/auto-oprydning-tekst.ts'));
const { createClient } = require('@supabase/supabase-js');

let ok = 0;
let fejl = 0;
function tjek(b, t) {
  if (b) ok++;
  else {
    fejl++;
    console.error('FEJL:', t);
  }
}

// ---------------------------------------------------------------- mock
const NU = Date.parse('2026-12-02T03:00:00Z'); // kl. 04 dansk tid
const gammel = new Date(NU - 30 * 3600e3).toISOString();
const ny = new Date(NU - 2 * 3600e3).toISOString();
let buckets;
let tabeller;
let slettet;
let kald;
function nulstil() {
  // bucket -> { path: created_at|null }
  buckets = {
    forum: {
      'u1/ref.jpg': gammel, // refereret
      'u1/fjernet-indlaeg.jpg': gammel, // refereret af et is_removed-indlæg -> behold
      'u1/foraeldreloes.jpg': gammel, // SKAL slettes
      'u2/ny.jpg': ny, // for ny -> behold
      'u2/ukendt.jpg': null, // ukendt alder -> behold
      'u2/dyb/x/gammel.jpg': gammel, // dyb mappe -> slettes
    },
    meld: { 'u1/m-ref.jpg': gammel, 'u1/m-loes.jpg': gammel },
    avatar: { 'u1/a.jpg': gammel, 'u1/gammel-avatar.jpg': gammel },
    besked: { 's1/b-ref.jpg': gammel, 's1/b-loes.jpg': gammel },
  };
  tabeller = {
    forum_post_images: [{ path: 'u1/ref.jpg' }, { path: 'u1/fjernet-indlaeg.jpg' }],
    issue_images: [{ path: 'u1/m-ref.jpg' }],
    profiles: [{ avatar_path: 'u1/a.jpg' }, { avatar_path: null }],
    message_images: [{ path: 's1/b-ref.jpg' }],
  };
  slettet = [];
  kald = [];
}
const drift = { bucket: false, fil: null };

function liste(bucket, prefix) {
  const ud = new Map();
  const pre = prefix ? `${prefix}/` : '';
  for (const [p, c] of Object.entries(buckets[bucket] ?? {})) {
    if (!p.startsWith(pre)) continue;
    const rest = p.slice(pre.length);
    const [forste, ...mere] = rest.split('/');
    if (mere.length) ud.set(forste, { name: forste, id: null });
    else ud.set(forste, { name: forste, id: 'id-' + p, created_at: c });
  }
  return [...ud.values()].sort((a, b) => a.name.localeCompare(b.name));
}

const server = http.createServer(async (req, res) => {
  let body = '';
  for await (const d of req) body += d;
  const url = new URL(req.url, 'http://x');
  const svar = (s, j) => {
    res.writeHead(s, { 'content-type': 'application/json' });
    res.end(typeof j === 'string' ? j : JSON.stringify(j));
  };
  kald.push(`${req.method} ${url.pathname}`);
  let m;
  if ((m = url.pathname.match(/^\/storage\/v1\/object\/list\/([^/]+)$/)) && req.method === 'POST') {
    const b = JSON.parse(body);
    const alle = liste(m[1], b.prefix);
    return svar(200, alle.slice(b.offset ?? 0, (b.offset ?? 0) + (b.limit ?? 100)));
  }
  if ((m = url.pathname.match(/^\/storage\/v1\/object\/drift\/(.+)$/))) {
    if (!drift.bucket) return svar(400, { statusCode: '404', error: 'Bucket not found', message: 'Bucket not found' });
    if (req.method === 'POST') {
      tjek(req.headers['x-upsert'] === 'true', 'status skrives med x-upsert');
      drift.fil = body;
      return svar(200, { Key: 'drift/' + m[1] });
    }
    if (req.method === 'GET') return drift.fil ? svar(200, drift.fil) : svar(400, { statusCode: '404', error: 'not_found' });
  }
  if (url.pathname === '/storage/v1/bucket' && req.method === 'POST') {
    const b = JSON.parse(body);
    tjek(b.id === 'drift' && b.public === false, 'drift-bucketen oprettes PRIVAT');
    drift.bucket = true;
    return svar(200, { name: 'drift' });
  }
  if ((m = url.pathname.match(/^\/storage\/v1\/object\/([^/]+)$/)) && req.method === 'DELETE') {
    const { prefixes } = JSON.parse(body);
    const fjernet = [];
    for (const p of prefixes) {
      if (buckets[m[1]]?.[p] !== undefined) {
        delete buckets[m[1]][p];
        fjernet.push({ name: p });
        slettet.push(`${m[1]}/${p}`);
      }
    }
    return svar(200, fjernet);
  }
  if ((m = url.pathname.match(/^\/rest\/v1\/([a-z_]+)$/)) && req.method === 'GET') {
    const kol = url.searchParams.get('select');
    const off = Number(url.searchParams.get('offset') ?? 0);
    const lim = Number(url.searchParams.get('limit') ?? 1000);
    return svar(200, (tabeller[m[1]] ?? []).slice(off, off + lim).map((r) => ({ [kol]: r[kol] })));
  }
  svar(404, { message: 'ukendt ' + req.method + ' ' + url.pathname });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const URL_ = `http://127.0.0.1:${server.address().port}`;
const k = W.lavKlient({ url: URL_, noegle: 'test' });

// ---------------------------------------------------------------- 1. samme regler som den manuelle knap
nulstil();
const forventet = [
  'besked/s1/b-loes.jpg',
  'avatar/u1/gammel-avatar.jpg',
  'forum/u1/foraeldreloes.jpg',
  'forum/u2/dyb/x/gammel.jpg',
  'meld/u1/m-loes.jpg',
].sort();
const workerFund = [];
for (const s of W.SPOR) for (const p of await W.findForaeldreloese(k, s, { nu: NU })) workerFund.push(`${s.bucket}/${p}`);
tjek(JSON.stringify(workerFund.sort()) === JSON.stringify(forventet), `arbejderen fandt ${workerFund}`);

// Den manuelle knap: lib/storage-oprydning.ts med supabase-js (Date.now = NU).
const sb = createClient(URL_, 'test', { auth: { persistSession: false, autoRefreshToken: false } });
const ægteNu = Date.now;
Date.now = () => NU;
const manuelFund = [];
for (const s of [...L.BILLED_SPOR, L.BESKED_SPOR]) {
  const r = await L.findForaeldreloese(sb, s.bucket, s.tabel, s.kolonne);
  for (const p of r.foraeldreloese) manuelFund.push(`${s.bucket}/${p}`);
}
Date.now = ægteNu;
tjek(JSON.stringify(manuelFund.sort()) === JSON.stringify(forventet), `manuel knap fandt ${manuelFund}`);
tjek(JSON.stringify(manuelFund.sort()) === JSON.stringify(workerFund.sort()), 'arbejder == manuel knap');
tjek(W.MIN_ALDER_TIMER === L.MIN_ALDER_TIMER, 'samme aldersgrænse (24 t) begge steder');
const sporW = W.SPOR.map((s) => `${s.bucket}:${s.tabel}:${s.kolonne}`).sort();
const sporL = [...L.BILLED_SPOR, L.BESKED_SPOR].map((s) => `${s.bucket}:${s.tabel}:${s.kolonne ?? 'path'}`).sort();
tjek(JSON.stringify(sporW) === JSON.stringify(sporL), `samme fire spor: ${sporW} / ${sporL}`);

// ---------------------------------------------------------------- 2. en kørsel sletter præcis de forældreløse
const r1 = await W.koerOprydning(k, { nu: NU });
tjek(r1.udfald === 'ok' && r1.fundet === 5 && r1.fjernet === 5, `kørsel: ${JSON.stringify(r1)}`);
tjek(JSON.stringify(slettet.sort()) === JSON.stringify(forventet), `slettede ${slettet}`);
for (const p of ['u1/ref.jpg', 'u1/fjernet-indlaeg.jpg', 'u2/ny.jpg', 'u2/ukendt.jpg'])
  tjek(buckets.forum[p] !== undefined, `forum/${p} er urørt`);
tjek(buckets.meld['u1/m-ref.jpg'] && buckets.avatar['u1/a.jpg'] && buckets.besked['s1/b-ref.jpg'], 'refererede filer i meld/avatar/besked urørte');
const r2 = await W.koerOprydning(k, { nu: NU });
tjek(r2.fundet === 0 && r2.fjernet === 0, 'anden kørsel finder intet');

// ---------------------------------------------------------------- 3. loftet
nulstil();
for (let i = 0; i < 51; i++) buckets.forum[`u9/loes-${String(i).padStart(2, '0')}.jpg`] = gammel;
const r3 = await W.koerOprydning(k, { nu: NU });
tjek(r3.udfald === 'stoppet' && r3.fundet === 56 && r3.fjernet === 0, `loft: ${JSON.stringify({ ...r3, filer: r3.filer.length })}`);
tjek(slettet.length === 0 && !kald.some((c) => c.startsWith('DELETE')), 'loft: intet DELETE-kald');
tjek(r3.pr.forum === 53 && r3.pr.meld === 1, 'loft: fordeling pr. bucket');
nulstil();
for (let i = 0; i < 45; i++) buckets.forum[`u9/loes-${i}.jpg`] = gammel; // 45 + 5 = 50 = ok
const r4 = await W.koerOprydning(k, { nu: NU });
tjek(r4.udfald === 'ok' && r4.fjernet === 50, 'præcis 50 slettes (loftet er "mere end 50")');
nulstil();
const r5 = await W.koerOprydning(k, { nu: NU, loft: 3 });
tjek(r5.udfald === 'stoppet' && slettet.length === 0, 'loft kan sættes lavere (test)');
nulstil();
const r6 = await W.koerOprydning(k, { nu: NU, minAlderTimer: 1 });
tjek(r6.fjernet === 6 && buckets.forum['u2/ny.jpg'] === undefined && buckets.forum['u2/ukendt.jpg'] !== undefined, 'lavere alder (test) tager også den nye, aldrig ukendt alder');

// ---------------------------------------------------------------- 4. status-filen
tjek((await W.hentStatus(k)) === null, 'ingen status før første kørsel');
await W.gemStatus(k, { version: 1, tid: new Date(NU).toISOString(), dato: '2026-12-02', ...r1 });
tjek(drift.bucket === true, 'drift-bucketen oprettet ved første gem');
const st = await W.hentStatus(k);
tjek(st?.udfald === 'ok' && st?.fjernet === 5 && st?.dato === '2026-12-02', 'status læses tilbage');
await W.gemStatus(k, { version: 1, tid: new Date(NU).toISOString(), dato: '2026-12-02', ...r3 });
tjek((await W.hentStatus(k))?.udfald === 'stoppet', 'status overskrives (upsert)');
tjek(!W.SPOR.some((s) => s.bucket === W.DRIFT_BUCKET), 'drift-bucketen ryddes aldrig selv');

// ---------------------------------------------------------------- 5. tidsplan (dansk tid)
const c1 = W.cphNu(new Date('2026-12-02T02:59:00Z')); // 03.59 vinter
const c2 = W.cphNu(new Date('2026-12-02T03:00:00Z')); // 04.00
const c3 = W.cphNu(new Date('2026-07-02T02:10:00Z')); // 04.10 sommer
const c4 = W.cphNu(new Date('2026-12-01T23:30:00Z')); // 00.30 næste dag
tjek(c1.dato === '2026-12-02' && c1.time === 3, `cph 03.59: ${JSON.stringify(c1)}`);
tjek(c2.time === 4 && c3.time === 4 && c3.dato === '2026-07-02', 'cph 04 vinter + sommer');
tjek(c4.dato === '2026-12-02' && c4.time === 0, 'cph efter midnat');
tjek(!W.skalKoere(c1, '2026-12-01'), 'ikke før kl. 04');
tjek(W.skalKoere(c2, '2026-12-01'), 'kl. 04 når den ikke har kørt i dag');
tjek(W.skalKoere(c2, null), 'første gang nogensinde');
tjek(!W.skalKoere(c2, '2026-12-02'), 'ikke to gange samme døgn');
tjek(W.skalKoere({ dato: '2026-12-02', time: 15 }, '2026-12-01'), 'indhenter om eftermiddagen, hvis den var nede kl. 04');

// ---------------------------------------------------------------- 6. teksten i Værkstedet
const nuTxt = Date.parse('2026-12-02T08:00:00Z');
const t0 = T.beskrivAutoOprydning(null, nuTxt);
tjek(/ikke kørt endnu/.test(t0.tekst) && !t0.advarsel, t0.tekst);
const t1 = T.beskrivAutoOprydning({ tid: '2026-12-02T03:00:12Z', udfald: 'ok', fundet: 3, fjernet: 3, pr: { forum: 2, meld: 1, avatar: 0, besked: 0 } }, nuTxt);
tjek(t1.tekst === 'Sidste automatiske oprydning: 2. dec. kl. 04.00 - 3 filer fjernet (forum: 2, meld: 1).' && !t1.advarsel, t1.tekst);
const t2 = T.beskrivAutoOprydning({ tid: '2026-12-02T03:00:12Z', udfald: 'ok', fundet: 0, fjernet: 0, pr: {} }, nuTxt);
tjek(t2.tekst.endsWith('- 0 filer fjernet.'), t2.tekst);
const t3 = T.beskrivAutoOprydning({ tid: '2026-12-02T03:00:12Z', udfald: 'stoppet', fundet: 73, fjernet: 0, loft: 50, pr: { forum: 73 } }, nuTxt);
tjek(/STOPPET: fandt 73 filer \(forum: 73\), mere end loftet på 50\. Intet slettet/.test(t3.tekst) && t3.advarsel, t3.tekst);
const t4 = T.beskrivAutoOprydning({ tid: '2026-12-02T03:00:12Z', udfald: 'fejl', fundet: 0, fjernet: 0, fejl: 'storage nede' }, nuTxt);
tjek(/fejlede: storage nede/.test(t4.tekst) && t4.advarsel, t4.tekst);
const t5 = T.beskrivAutoOprydning({ tid: '2026-11-30T03:00:00Z', udfald: 'ok', fundet: 1, fjernet: 1 }, nuTxt);
tjek(/OBS: ikke kørt i over et døgn/.test(t5.tekst) && t5.advarsel, t5.tekst);
const t6 = T.beskrivAutoOprydning({ tid: '2026-12-02T03:00:00Z', udfald: 'ok', fundet: 1, fjernet: 1 }, nuTxt);
tjek(t6.tekst.includes('1 fil fjernet'), t6.tekst);

// ---------------------------------------------------------------- 7. ingen lange tankestreger
import fs from 'node:fs';
for (const f of ['video-worker/billed-oprydning.mjs', 'lib/auto-oprydning.ts', 'lib/auto-oprydning-tekst.ts', 'components/admin/StorageOprydningPanel.tsx'])
  tjek(!/[–—]/.test(fs.readFileSync(path.join(ROD, f), 'utf8')), `lange tankestreger i ${f}`);
const wk = fs.readFileSync(path.join(ROD, 'video-worker/worker.mjs'), 'utf8');
tjek(!/[–—]/.test(wk), 'lange tankestreger i worker.mjs');
tjek(/COPY worker\.mjs billed-oprydning\.mjs/.test(fs.readFileSync(path.join(ROD, 'video-worker/Dockerfile'), 'utf8')), 'Dockerfile kopierer modulet');

server.close();
console.log(`p61-test: ${ok}/${ok + fejl}`);
process.exit(fejl ? 1 : 0);
