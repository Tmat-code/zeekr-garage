#!/usr/bin/env node
// P102: nyt siden sidst i forummet - hjælpere + tekster.
// Kør: npx esbuild lib/forum-ulaest.ts lib/i18n/da.ts lib/i18n/sv.ts lib/i18n/nb.ts lib/i18n/en.ts --bundle --format=esm --outdir=/tmp/p102 --alias:@=.
//      node scripts/p102-test.mjs /tmp/p102
import fs from 'node:fs';
import path from 'node:path';
const DIR = process.argv[2] || '/tmp/p102';
const find = (n) => {
  for (const p of [path.join(DIR, `${n}.js`), path.join(DIR, 'lib', `${n}.js`), path.join(DIR, 'i18n', `${n}.js`), path.join(DIR, 'lib', 'i18n', `${n}.js`)])
    if (fs.existsSync(p)) return p;
  throw new Error('mangler ' + n);
};
const u = await import(find('forum-ulaest'));
const { da } = await import(find('da'));
const { sv } = await import(find('sv'));
const { nb } = await import(find('nb'));
const { en } = await import(find('en'));
let ok = 0, fejl = 0;
const lig = (n, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) ok++; else { fejl++; console.log(`FEJL ${n}: fik ${x}, forventede ${y}`); } };

const rows = [
  { thread_id: 't1', category_id: 'k1', emne: 'klima', ny: false, nye_svar: 2 },
  { thread_id: 't2', category_id: 'k1', emne: 'opladning', ny: true, nye_svar: 0 },
  { thread_id: 't3', category_id: 'k1', emne: null, ny: false, nye_svar: 1 },
  { thread_id: 't4', category_id: 'k2', emne: null, ny: true, nye_svar: 4 },
  { thread_id: 't5', category_id: 'k2', emne: null, ny: false, nye_svar: 0 },
];
const l = u.fraRpc(rows);
lig('fraRpc dropper tomme', l.length, 4);
lig('fraRpc ikke-array', u.fraRpc(null), []);
lig('prKategori (tråde, ikke indlæg)', u.prKategori(l), { k1: 3, k2: 1 });
lig('prEmne null -> andet', u.prEmne(l, 'k1'), { klima: 1, opladning: 1, andet: 1 });
lig('prEmne anden kategori', u.prEmne(l, 'k3'), {});
const m = u.prTraad(l);
lig('maerke svar', u.traadMaerke(m.t1, da.forum), '2 nye svar');
lig('maerke ny', u.traadMaerke(m.t2, da.forum), 'Ny');
lig('maerke ny vinder over svar', u.traadMaerke(m.t4, da.forum), 'Ny');
lig('maerke 1 svar', u.traadMaerke(m.t3, da.forum), '1 nyt svar');
lig('maerke laest', u.traadMaerke(undefined, da.forum), null);

// Tekster ordret fra lærredet (Torben 7-12: "teksterne er fine")
const T = {
  da: ['1 ny', '3 nye', '99+ nye', 'Ny', '1 nyt svar', '2 nye svar', 'Nyt siden sidst:', '4 tråde', '1 tråd', 'Markér alt som læst', 'Markér som læst', 'Alt er markeret som læst'],
  sv: ['1 ny', '3 nya', '99+ nya', 'Ny', '1 nytt svar', '2 nya svar', 'Nytt sedan sist:', '4 trådar', '1 tråd', 'Markera allt som läst', 'Markera som läst', 'Allt är markerat som läst'],
  nb: ['1 ny', '3 nye', '99+ nye', 'Ny', '1 nytt svar', '2 nye svar', 'Nytt siden sist:', '4 tråder', '1 tråd', 'Merk alt som lest', 'Merk som lest', 'Alt er merket som lest'],
  en: ['1 new', '3 new', '99+ new', 'New', '1 new reply', '2 new replies', 'New since last time:', '4 threads', '1 thread', 'Mark all as read', 'Mark as read', 'Everything is marked as read'],
};
for (const [s, o] of [['da', da], ['sv', sv], ['nb', nb], ['en', en]]) {
  const f = o.forum;
  lig(`${s} tekster`, [f.nyeAntal(1), f.nyeAntal(3), f.nyeAntal(150), f.nyMaerke, f.nyeSvar(1), f.nyeSvar(2), f.nytSidenSidst, f.nytTraade(4), f.nytTraade(1), f.markerAlt, f.markerRum, f.markeretKvittering], T[s]);
  const alle = [f.nytIRummet(1), f.nytIRummet(3), ...T[s]].join(' ');
  lig(`${s} ingen lange tankestreger`, /[–—]/.test(alle), false);
}
lig('da nytIRummet', da.forum.nytIRummet(3), '3 tråde med nyt');

// Koden: ingen prik i bundmenuen, ingen push/klokke i P102-filerne
const rod = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const bund = fs.readFileSync(path.join(rod, 'components/BundMenu.tsx'), 'utf8');
lig('bundmenu uden P102', /forum-ulaest|p102|NytChip/i.test(bund), false);
const mig = fs.readFileSync(path.join(rod, 'supabase/migrations/20261207160000_p102_ulaest.sql'), 'utf8');
lig('migration: ingen notifikationer', /notifications|push_/i.test(mig), false);
lig('migration: første dag', /insert into public\.forum_laest_alt[\s\S]*from public\.profiles/.test(mig), true);

console.log(`p102-test: ${ok}/${ok + fejl}`);
process.exit(fejl ? 1 : 0);
