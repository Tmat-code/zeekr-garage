#!/usr/bin/env node
// P55: tjek at privatlivssiden hænger sammen.
//  - samme struktur på da/sv/en (9 sektioner, samme id'er, samme blok-typer,
//    samme antal punkter/rækker), så ingen sprog mangler et afsnit
//  - kontakt-mailen står på alle tre sprog, ingen pladsholdere, ingen lange tankestreger
//  - cookie-tabellen nævner de tre cookies; sessionStorage/localStorage bruges
//    ingen steder i koden (siden lover "vi gemmer ikke andet i din browser")
//  - links: footer + opret konto peger på /privatliv; sitemap har siden
//  - migrationen sletter login-loggen og er pakket ind, så Forlad garagen ikke kan vælte
import fs from 'node:fs';
import path from 'node:path';

const ROD = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const laes = (p) => fs.readFileSync(path.join(ROD, p), 'utf8');
let ok = 0;
let fejl = 0;
function tjek(betingelse, tekst) {
  if (betingelse) ok++;
  else {
    fejl++;
    console.error('FEJL:', tekst);
  }
}

// Teksten (TS-modulet er ren data - læs objekterne ud som JSON).
const kilde = laes('lib/i18n/privatliv.ts');
const tekster = {};
for (const sprog of ['da', 'sv', 'en']) {
  const m = kilde.match(new RegExp(`const ${sprog}: PrivatlivTekst = (\\{[\\s\\S]*?\\n\\});`));
  tjek(!!m, `${sprog}: teksten mangler`);
  if (m) tekster[sprog] = JSON.parse(m[1]);
}
const form = (t) =>
  t.sektioner.map((s) => `${s.id}:` + s.blokke.map((b) => (b.type === 'liste' ? `l${b.punkter.length}` : b.type === 'tabel' ? `t${b.raekker.length}` : 'p')).join(','));
for (const sprog of ['sv', 'en']) {
  if (!tekster.da || !tekster[sprog]) continue;
  tjek(JSON.stringify(form(tekster[sprog])) === JSON.stringify(form(tekster.da)), `${sprog}: strukturen afviger fra dansk`);
}
for (const [sprog, t] of Object.entries(tekster)) {
  const alt = JSON.stringify(t);
  tjek(t.sektioner.length === 9, `${sprog}: forventede 9 sektioner`);
  tjek((alt.match(/kontakt@zeekr-garage\.dk/g) ?? []).length >= 2, `${sprog}: kontakt-mailen skal stå mindst 2 steder`);
  tjek(!/\[[A-ZÆØÅ ]{3,}\]|AFHÆNGER|NAVN\]|MAIL\]/.test(alt), `${sprog}: pladsholder fundet`);
  tjek(!/[–—]/.test(alt), `${sprog}: lang tankestreg fundet`);
  for (const c of ['sb-zeekr-garage-auth', 'zg_sprog', '__cf_bm']) tjek(alt.includes(c), `${sprog}: cookien ${c} mangler i tabellen`);
  tjek(alt.includes('(/garage)') && alt.includes('(/kontakt)'), `${sprog}: links til Min garage/Kontakt mangler`);
  tjek(alt.includes('Torben Mathiasen'), `${sprog}: navnet mangler`);
}
tjek(/Sidst opdateret/.test(JSON.stringify(tekster.da ?? {})), 'da: dato mangler');

// Login-cookiens navn i tabellen = den storageKey, koden faktisk bruger.
const noegle = (laes('lib/supabase/client.ts').match(/storageKey: '([^']+)'/) ?? [])[1];
tjek(noegle === 'sb-zeekr-garage-auth', `storageKey er ${noegle} - ret cookie-tabellen i privatlivsteksten`);

// Ordet til at forlade garagen i teksten = ordet på knappen.
for (const sprog of ['da', 'sv', 'en']) {
  const ord = (laes(`lib/i18n/${sprog}.ts`).match(/forlad: \{[\s\S]*?ord: '([^']+)'/) ?? [])[1];
  tjek(!!ord && JSON.stringify(tekster[sprog] ?? {}).includes(` ${ord} `), `${sprog}: sletteordet ${ord} står ikke i teksten`);
}

// Ingen browser-lagring nogen steder.
function filer(dir) {
  return fs.readdirSync(path.join(ROD, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? filer(path.join(dir, e.name)) : /\.(tsx?|mjs|js)$/.test(e.name) ? [path.join(dir, e.name)] : [],
  );
}
// P93e: ÉN undtagelse - lib/push-oensket.ts (push ønsket + "Ikke nu"), som
// /privatliv beskriver under Cookies på alle sprog. Kun localStorage dér.
// P101: + lib/hjem-boks-lager.ts ("Luk" på boksen om hjemmeskærmen, også under Cookies).
// 10-12: + lib/tema.ts (lys/mørk skærm, også under Cookies).
const LAGRING_OK = ['lib/push-oensket.ts', 'lib/hjem-boks-lager.ts', 'lib/tema.ts'];
for (const f of [...filer('app'), ...filer('components'), ...filer('lib'), 'middleware.ts']) {
  const s = laes(f).replace(/\/\/.*$/gm, '');
  if (LAGRING_OK.includes(f)) {
    tjek(!/\b(sessionStorage|indexedDB)\b/.test(s), `${f}: må kun bruge localStorage`);
    continue;
  }
  tjek(!/\b(sessionStorage|localStorage|indexedDB)\b/.test(s), `${f}: bruger browser-lagring (siden lover det modsatte)`);
}
for (const sprog of ['da', 'sv', 'en']) {
  const c = JSON.stringify(tekster[sprog] ?? {});
  tjek(/kontonummer|account number/.test(c) && /30 (dage|dagar|days|dager)/.test(c), `${sprog}: /privatliv nævner ikke push ønsket + 30 dage`);
}
{
  const nb = kilde.slice(kilde.indexOf('const nb'));
  tjek(/kontonummer/.test(nb) && /30 dager/.test(nb), 'nb: /privatliv nævner ikke push ønsket + 30 dager');
}

// Links + sitemap.
tjek(laes('components/Footer.tsx').includes('href="/privatliv"'), 'footer-linket mangler');
tjek(/mode === 'opret'[\s\S]{0,200}href="\/privatliv"/.test(laes('components/LoginForm.tsx')), 'linket ved opret konto mangler');
tjek(laes('lib/sitemap-kerne.ts').includes("'/privatliv'"), 'sitemap mangler /privatliv');
for (const sprog of ['da', 'sv', 'en']) {
  const s = laes(`lib/i18n/${sprog}.ts`);
  tjek(/nav: \{[\s\S]*?privatliv: '/.test(s), `${sprog}: nav.privatliv mangler`);
  tjek(/privatlivLink: '/.test(s), `${sprog}: konto.privatlivLink mangler`);
}

// Migrationen.
const mig = laes('supabase/migrations/20261130160000_p55_loginlog_ryd.sql');
tjek(/delete from auth\.audit_log_entries/.test(mig), 'migrationen sletter ikke login-loggen');
tjek(/exception when insufficient_privilege/.test(mig), 'sletningen i p54_ryd_konto er ikke pakket ind');
tjek(/revoke all on function public\.p54_ryd_konto\(uuid\) from public, anon, authenticated/.test(mig), 'hjælperen er ikke låst igen');
tjek(!/[–—]/.test(mig), 'migrationen: lang tankestreg fundet');
// Resten af p54_ryd_konto skal være uændret fra P54.
const p54 = laes('supabase/migrations/20261130140000_p54_forlad_garagen.sql');
const krop = (s) => s.slice(s.indexOf('create or replace function public.p54_ryd_konto'), s.indexOf('revoke all on function public.p54_ryd_konto'));
const udenP55 = krop(mig).replace(/  -- P55:[\s\S]*?  end if;\n\n/, '');
tjek(udenP55 === krop(p54), 'p54_ryd_konto afviger fra P54 ud over P55-blokken');

console.log(`p55-test: ${ok}/${ok + fejl}`);
process.exit(fejl ? 1 : 0);
