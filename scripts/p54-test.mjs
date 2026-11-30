#!/usr/bin/env node
// P54: tjek at "Forlad garagen" hænger sammen på tværs af filerne.
//  - de fejltekster appen genkender (app/garage/actions.ts) findes ordret i
//    RPC'en i migrationen (ellers vises "Noget gik galt" i stedet for den rigtige)
//  - bekræftelses-ordet findes på alle tre sprog og er med store bogstaver
//  - ingen lange tankestreger i de nye filer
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

const migration = laes('supabase/migrations/20261130140000_p54_forlad_garagen.sql');
const action = laes('app/garage/actions.ts');
for (const m of action.matchAll(/besked\.includes\('([^']+)'\)/g)) {
  tjek(migration.includes(m[1]), `RPC-fejlteksten "${m[1]}" findes ikke i migrationen`);
}
tjek(/revoke all on function public\.p54_ryd_konto\(uuid\) from public, anon, authenticated/.test(migration), 'hjælperen er ikke låst for klienter');
tjek(/grant execute on function public\.forlad_garagen\(\) to authenticated/.test(migration), 'forlad_garagen mangler grant');
tjek(!/banned_until\s*=\s*'infinity'/.test(migration), "banned_until må ikke være 'infinity' (GoTrue kan ikke læse den)");

// P54b: skrive-værnet - 21 tabeller x 3 (insert/update/delete) = 63, som kontrollen siger.
const p54b = laes('supabase/migrations/20261130150000_p54b_slettet_konto_skrivevaern.sql');
const tabeller = (p54b.match(/foreach t in array array\[([\s\S]*?)\]/) ?? [, ''])[1].match(/'[a-z_]+'/g) ?? [];
tjek(tabeller.length === 21, `P54b: forventede 21 tabeller, fandt ${tabeller.length}`);
tjek(p54b.includes('skal give: true | 63 | 1'), 'P54b: kontrol-tallet passer ikke til tabellerne');
tjek(/as restrictive/.test(p54b), 'P54b: værnet skal være restrictive');
tjek(!/[\u2013\u2014]/.test(p54b), 'P54b: lang tankestreg fundet');

for (const sprog of ['da', 'sv', 'en']) {
  const s = laes(`lib/i18n/${sprog}.ts`);
  const m = s.match(/forlad: \{[\s\S]*?ord: '([^']+)'/);
  tjek(!!m, `${sprog}: forlad.ord mangler`);
  if (m) tjek(m[1] === m[1].toUpperCase() && m[1].length >= 4, `${sprog}: ordet "${m[1]}" skal være med store bogstaver`);
  tjek(/farvel: \{/.test(s), `${sprog}: farvel-namespacet mangler`);
}

for (const f of [
  'supabase/migrations/20261130140000_p54_forlad_garagen.sql',
  'app/garage/actions.ts',
  'app/farvel/page.tsx',
  'components/ForladGaragen.tsx',
]) {
  tjek(!/[–—]/.test(laes(f)), `${f}: lang tankestreg fundet`);
}
for (const sprog of ['da', 'sv', 'en']) {
  const s = laes(`lib/i18n/${sprog}.ts`);
  const blok = s.slice(s.indexOf('    forlad: {'), s.indexOf('  notif: {'));
  tjek(!/[–—]/.test(blok), `${sprog}: lang tankestreg i P54-teksterne`);
}

console.log(`p54-test: ${ok}/${ok + fejl} ${fejl ? 'FEJL' : 'ok'}`);
process.exit(fejl ? 1 : 0);
