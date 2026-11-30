#!/usr/bin/env node
// P46: enhedstests af sitemap-kernen + robots-reglerne.
// Kør: node scripts/p46-seo-test.mjs
//
// Transpilerer lib/sitemap-kerne.ts og ROBOTS_DISALLOW fra lib/seo.ts i
// hukommelsen (samme mønster som i18n-test). Robots-matcheren følger Googles
// regler: præfiks-match, '*' = vilkårlige tegn, '$' = slut; længste regel vinder,
// allow vinder ved lige længde.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';

const ROD = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'zg-p46-'));
const kilde = fs.readFileSync(path.join(ROD, 'lib/sitemap-kerne.ts'), 'utf8');
fs.writeFileSync(
  path.join(TMP, 'k.mjs'),
  ts.transpileModule(kilde, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText,
);
const { bygSitemap, metaBeskrivelse, STATISKE_SIDER } = await import(path.join(TMP, 'k.mjs'));

const seo = fs.readFileSync(path.join(ROD, 'lib/seo.ts'), 'utf8');
const blok = seo.match(/ROBOTS_DISALLOW = \[([\s\S]*?)\];/)[1];
const DISALLOW = [...blok.matchAll(/^\s*'([^']+)'/gm)].map((m) => m[1]);

let ok = 0;
let fejl = 0;
function lig(navn, faktisk, forventet) {
  const a = JSON.stringify(faktisk);
  const b = JSON.stringify(forventet);
  if (a === b) ok++;
  else {
    fejl++;
    console.log(`FEJL  ${navn}: fik ${a}, forventede ${b}`);
  }
}

// --- robots ---
function regex(regel) {
  const slut = regel.endsWith('$');
  const r = (slut ? regel.slice(0, -1) : regel).replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${r}${slut ? '$' : ''}`);
}
function tilladt(sti) {
  let bedst = { len: 1, allow: true }; // allow: '/'
  for (const d of DISALLOW) if (regex(d).test(sti) && d.length > bedst.len) bedst = { len: d.length, allow: false };
  return bedst.allow;
}
const aabne = ['/', '/feedback', '/feedback?model=7gt', '/melding/0b1c-uuid', '/forum', '/forum/7gt', '/forum/7gt/hej-abc1',
  '/forum/regler', '/software', '/links', '/om', '/events', '/events/traef-2027', '/kontakt', '/privatliv', '/sitemap.xml', '/og-default.png'];
for (const s of aabne) lig(`robots tillader ${s}`, tilladt(s), true);
const lukkede = ['/admin', '/admin/rapport', '/api/admin/rapport/pdf', '/api/sync/import', '/auth/callback', '/beskeder', '/beskeder/123',
  '/garage', '/notifikationer', '/login', '/login?naeste=/x', '/logout', '/nulstil', '/meld', '/meld?type=fejl', '/forum/soeg',
  '/forum/soeg?q=bremse', '/forum/7gt/ny', '/events/ny', '/events/traef/rediger', '/events/traef/ics'];
for (const s of lukkede) lig(`robots spærrer ${s}`, tilladt(s), false);

// --- sitemap ---
const O = 'https://zeekr-garage.dk';
const sm = bygSitemap(O, {
  meldinger: [
    { id: 'a1', updated_at: '2026-11-20T10:00:00Z', created_at: '2026-11-01T10:00:00Z', sammenlagt_i: null },
    { id: 'dublet', updated_at: '2026-11-21T10:00:00Z', sammenlagt_i: 'a1' },
    { id: 'b2', updated_at: null, created_at: '2026-11-02T10:00:00Z' },
  ],
  kategorier: [{ slug: '7gt', created_at: '2026-11-21T00:00:00Z' }, { slug: 'tom', created_at: '2026-11-21T00:00:00Z' }],
  traade: [
    { slug: 't1', last_post_at: '2026-11-25T00:00:00Z', updated_at: '2026-11-24T00:00:00Z', kategori: { slug: '7gt' } },
    { slug: 't2', last_post_at: '2026-11-26T00:00:00Z', kategori: { slug: '7gt' } },
    { slug: 'fjernet', last_post_at: '2026-11-27T00:00:00Z', is_removed: true, kategori: { slug: '7gt' } },
    { slug: 'foraeldreloes', last_post_at: '2026-11-27T00:00:00Z', kategori: null },
  ],
  events: [{ slug: 'traef', updated_at: '2026-11-22T00:00:00Z' }],
});
const urls = sm.map((p) => p.url);
lig('statiske sider først', urls.slice(0, STATISKE_SIDER.length), STATISKE_SIDER.map((s) => O + (s.sti === '/' ? '' : s.sti)));
lig('forside uden skråstreg', urls[0], O);
lig('melding med', urls.includes(`${O}/melding/a1`), true);
lig('P43-dublet udeladt', urls.some((u) => u.includes('dublet')), false);
lig('melding uden updated_at -> created_at', sm.find((p) => p.url.endsWith('/melding/b2')).lastModified, '2026-11-02T10:00:00Z');
lig('tråd-URL med kategori', urls.includes(`${O}/forum/7gt/t1`), true);
lig('fjernet tråd udeladt', urls.some((u) => u.includes('fjernet')), false);
lig('tråd uden kategori udeladt', urls.some((u) => u.includes('foraeldreloes')), false);
lig('tråd lastModified = nyeste', sm.find((p) => p.url.endsWith('/t1')).lastModified, '2026-11-25T00:00:00Z');
lig('kategori lastModified = nyeste synlige tråd', sm.find((p) => p.url === `${O}/forum/7gt`).lastModified, '2026-11-26T00:00:00Z');
lig('tom kategori -> created_at', sm.find((p) => p.url === `${O}/forum/tom`).lastModified, '2026-11-21T00:00:00Z');
lig('event med', urls.includes(`${O}/events/traef`), true);
lig('ingen dubletter', new Set(urls).size, urls.length);
lig('alle URLer tilladt af robots', urls.every((u) => tilladt(u.slice(O.length) || '/')), true);
lig('alle URLer absolutte på domænet', urls.every((u) => u.startsWith(O)), true);
const tom = bygSitemap(O, { meldinger: [], kategorier: [], traade: [], events: [] });
lig('tom DB -> kun statiske', tom.length, STATISKE_SIDER.length);
lig('slug kodes', bygSitemap(O, { meldinger: [], kategorier: [{ slug: 'a b' }], traade: [], events: [] }).some((p) => p.url.endsWith('/forum/a%20b')), true);

// --- P50: emnesider i sitemap'en (kun emner med mindst én synlig tråd) ---
const sm50 = bygSitemap(O, {
  meldinger: [],
  kategorier: [{ slug: 'zeekr-7gt' }, { slug: 'praesenter-dig' }],
  traade: [
    { slug: 'a', last_post_at: '2026-11-25T00:00:00Z', emne: 'hjul-daek-tpms', kategori: { slug: 'zeekr-7gt' } },
    { slug: 'b', last_post_at: '2026-11-27T00:00:00Z', updated_at: '2026-11-28T00:00:00Z', emne: 'hjul-daek-tpms', kategori: { slug: 'zeekr-7gt' } },
    { slug: 'c', last_post_at: '2026-11-26T00:00:00Z', emne: 'andet', kategori: { slug: 'zeekr-7gt' } },
    { slug: 'd', last_post_at: '2026-11-29T00:00:00Z', emne: 'lys-ruder-udsyn', is_removed: true, kategori: { slug: 'zeekr-7gt' } },
    { slug: 'e', last_post_at: '2026-11-29T00:00:00Z', emne: null, kategori: { slug: 'praesenter-dig' } },
  ],
  events: [],
});
const u50 = sm50.map((p) => p.url);
const emneUrls = u50.filter((u) => u.includes('?emne='));
lig('P50: to emnesider (kun emner med tråde)', emneUrls.sort(), [`${O}/forum/zeekr-7gt?emne=andet`, `${O}/forum/zeekr-7gt?emne=hjul-daek-tpms`]);
lig('P50: emne med kun fjernet tråd udeladt', u50.some((u) => u.includes('lys-ruder-udsyn')), false);
lig('P50: generelt rum uden emnesider', u50.some((u) => u.includes('praesenter-dig?')), false);
lig('P50: emneside lastModified = nyeste tråd i emnet', sm50.find((p) => p.url.endsWith('?emne=hjul-daek-tpms')).lastModified, '2026-11-28T00:00:00Z');
lig('P50: emnesider står efter modelforummet', u50.indexOf(`${O}/forum/zeekr-7gt?emne=andet`) > u50.indexOf(`${O}/forum/zeekr-7gt`), true);
lig('P50: tråd-URLer uændrede', u50.includes(`${O}/forum/zeekr-7gt/a`), true);
lig('P50: emnesider tilladt af robots', emneUrls.every((u) => tilladt(u.slice(O.length))), true);
lig('P50: ny tråd med emne spærret', tilladt('/forum/zeekr-7gt/ny?emne=andet'), false);

// --- metaBeskrivelse ---
lig('beskrivelse null', metaBeskrivelse(null), undefined);
lig('beskrivelse kun whitespace', metaBeskrivelse('  \n '), undefined);
lig('beskrivelse kort urørt + whitespace komprimeret', metaBeskrivelse(' Hej\n\nverden  '), 'Hej verden');
const lang = 'Bilen bremser pludselig hårdt ved motorvejskørsel, når adaptiv fartpilot er slået til og der er en lastbil i nabobanen. Det er sket tre gange efter 3.0.3 og det er ret ubehageligt for passagererne.';
const b = metaBeskrivelse(lang);
lig('lang afkortes <= 155', b.length <= 155, true);
lig('lang slutter på ...', b.endsWith('...'), true);
lig('afkortet ved ordskel', lang.startsWith(b.slice(0, -3)) && lang[b.length - 3] === ' ', true);
lig('præcis 155 urørt', metaBeskrivelse('x'.repeat(155)), 'x'.repeat(155));
lig('ét langt ord afkortes hårdt', metaBeskrivelse('y'.repeat(300)).length, 155);
lig('ingen lange tankestreger i kernen', /[—–]/.test(kilde), false);

console.log(`\np46-seo-test: ${ok}/${ok + fejl} OK`);
process.exit(fejl ? 1 : 0);
