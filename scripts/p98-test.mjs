#!/usr/bin/env node
// P98: ren logik - forsidens rækkefølge (fastgjort admin øverst, mobil højst 2),
// periode-tjek, dansk dato og DB-fejl -> nøgle.
// Kør: npx esbuild lib/forside-forum.ts lib/meddelelse.ts lib/forum-fejl.ts --bundle --format=esm --outdir=/tmp/p98
//      node scripts/p98-test.mjs /tmp/p98
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const dir = process.argv[2] ?? '/tmp/p98';
const ff = await import(pathToFileURL(path.join(dir, 'forside-forum.js')).href);
const md = await import(pathToFileURL(path.join(dir, 'meddelelse.js')).href);
const fe = await import(pathToFileURL(path.join(dir, 'forum-fejl.js')).href);
let ok = 0, fejl = 0;
const lig = (navn, a, b) => {
  if (JSON.stringify(a) === JSON.stringify(b)) ok++;
  else { fejl++; console.error(`FEJL ${navn}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`); }
};
const nu = new Date('2026-12-07T12:00:00Z');
const r = (id, pin, kat, oprettet, aktiv) => ({ id, is_pinned: pin, kategoriSlug: kat, created_at: oprettet, last_post_at: aktiv });
const admin1 = r('a1', true, 'nyt-fra-admin', '2026-12-06T10:00:00Z', '2026-12-01T00:00:00Z');
const admin2 = r('a2', true, 'nyt-fra-admin', '2026-12-07T08:00:00Z', '2026-12-02T00:00:00Z');
const admin3 = r('a3', true, 'nyt-fra-admin', '2026-12-05T08:00:00Z', '2026-12-07T11:00:00Z');
const gammel = r('ag', true, 'nyt-fra-admin', '2026-11-20T08:00:00Z', '2026-12-07T11:30:00Z');
const andenPin = r('p', true, 'praesenter-dig', '2026-12-07T08:00:00Z', '2026-12-07T11:00:00Z');
const n = (i, t) => r(`n${i}`, false, '7gt', '2026-11-01T00:00:00Z', t);
const normale = [n(1, '2026-12-07T11:59:00Z'), n(2, '2026-12-07T11:00:00Z'), n(3, '2026-12-06T11:00:00Z'), n(4, '2026-12-05T11:00:00Z'), n(5, '2026-12-04T11:00:00Z')];
const regler = r('rg', false, 'regler', '2026-12-07T08:00:00Z', '2026-12-07T11:59:59Z');

let l = ff.ordnForside([...normale, admin1, regler, gammel, andenPin], 5, nu);
lig('admin øverst trods gammel aktivitet', l.map((x) => x.id), ['a1', 'n1', 'n2', 'n3', 'n4']);
lig('fastgjort-flag', l.map((x) => x.fastgjort), [true, false, false, false, false]);
lig('mobil: 1 admin + 2 normale', l.map((x) => x.paaMobil), [true, true, true, false, false]);

l = ff.ordnForside([...normale, admin1, admin2, admin3], 5, nu);
lig('3 admin nyeste først', l.map((x) => x.id), ['a2', 'a1', 'a3', 'n1', 'n2']);
lig('mobil: højst 2 admin + 1 normal', l.map((x) => x.paaMobil), [true, true, false, true, false]);

l = ff.ordnForside([admin1, admin2], 5, nu);
lig('kun admin: 2 på mobil', l.map((x) => x.paaMobil), [true, true]);
l = ff.ordnForside(normale, 5, nu);
lig('ingen admin: som før', l.map((x) => x.id), ['n1', 'n2', 'n3', 'n4', 'n5']);
lig('ingen admin: mobil 3', l.filter((x) => x.paaMobil).length, 3);

lig('dkIdag sen aften UTC = næste dag i DK', md.dkIdag(new Date('2026-12-07T23:30:00Z')), '2026-12-08');
lig('dkIdag sommertid', md.dkIdag(new Date('2026-06-30T22:30:00Z')), '2026-07-01');
lig('periode ok', md.gyldigPeriode('2026-12-07', '2026-12-14'), true);
lig('periode samme dag ok', md.gyldigPeriode('2026-12-07', '2026-12-07'), true);
lig('periode baglæns', md.gyldigPeriode('2026-12-14', '2026-12-07'), false);
lig('periode ugyldig dato', md.gyldigPeriode('2026-02-30', '2026-03-01'), false);
lig('periode tom', md.gyldigPeriode('', '2026-03-01'), false);
lig('visDato', md.visDato('2026-12-07'), '7.12.2026');
lig('plusDage over årsskifte', md.plusDage('2026-12-28', 7), '2027-01-04');

const db = 'P98_OVERLAP|2026-12-10|2026-12-20|Julehilsen | fra garagen';
lig('overlap -> nøgle', fe.forumFejlFraDb(db), 'meddelelseOverlap');
lig('overlap -> detaljer', fe.meddelelseOverlapFraDb(db), { fra: '2026-12-10', til: '2026-12-20', titel: 'Julehilsen | fra garagen' });
lig('ingen overlap', fe.meddelelseOverlapFraDb('noget andet'), null);
lig('kun staben', fe.forumFejlFraDb('P98_KUN_STABEN'), 'kunModerator');
lig('kun nyt fra admin', fe.forumFejlFraDb('P98_KUN_NYT_FRA_ADMIN'), 'meddelelseKunNytFraAdmin');
lig('periode-check', fe.forumFejlFraDb('new row violates check constraint "forum_threads_meddelelse_periode"'), 'meddelelseDatoer');
lig('superadmin', fe.forumFejlFraDb('P98_KUN_SUPERADMIN'), 'ikkeTilladt');

console.log(`p98: ${ok} ok, ${fejl} fejl`);
process.exit(fejl ? 1 : 0);
