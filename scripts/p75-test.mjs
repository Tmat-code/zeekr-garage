#!/usr/bin/env node
// P75: "Mente du ...?"-hintet + Værkstedets fejl-nøgler for "Slet konto".
// Kør: node scripts/p75-test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';

const ROD = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'zg-p75-'));
const laes = (p) => fs.readFileSync(path.join(ROD, p), 'utf8');
function transp(fil, navn) {
  fs.writeFileSync(
    path.join(TMP, navn),
    ts.transpileModule(laes(fil), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText,
  );
  return import(path.join(TMP, navn));
}
const { foreslaaMail } = await transp('lib/mail-forslag.ts', 'm.mjs');
const { vFejlFraDb } = await transp('lib/vaerksted-fejl.ts', 'v.mjs');

let ok = 0;
let fejl = 0;
function lig(navn, faktisk, forventet) {
  if (JSON.stringify(faktisk) === JSON.stringify(forventet)) ok++;
  else {
    fejl++;
    console.error(`FEJL ${navn}: fik ${JSON.stringify(faktisk)}, forventede ${JSON.stringify(forventet)}`);
  }
}

// Stavefejl -> forslag
const rettes = {
  'hepe1980@gmail.co': 'hepe1980@gmail.com',
  'a@gmail.con': 'a@gmail.com',
  'a@gmial.com': 'a@gmail.com',
  'a@gmal.com': 'a@gmail.com',
  'a@gamil.com': 'a@gmail.com',
  'a@gmail.cm': 'a@gmail.com',
  'a@hotmail.co': 'a@hotmail.com',
  'a@hotmai.com': 'a@hotmail.com',
  'a@hotmial.dk': 'a@hotmail.dk',
  'a@outlook.con': 'a@outlook.com',
  'a@outlok.dk': 'a@outlook.dk',
  'a@icloud.co': 'a@icloud.com',
  'a@iclod.com': 'a@icloud.com',
  ' Hepe1980@GMAIL.CO ': 'hepe1980@gmail.com',
};
for (const [ind, ud] of Object.entries(rettes)) lig(ind, foreslaaMail(ind), ud);

// Rigtige mails -> intet forslag
for (const m of [
  'hepe1980@gmail.com', 'a@hotmail.dk', 'a@live.dk', 'a@live.se', 'a@outlook.com', 'a@icloud.com',
  'a@me.com', 'a@ymail.com', 'a@gmx.com', 'a@mail.dk', 'a@tryg.dk', 'a@firma.co', 'a@zeekr-garage.dk',
  'a@googlemail.com', 'a@live.no', 'a@mac.com', 't.mathiasen@outlook.com', 'pestell.mathiasen+zeekr@gmail.com',
  '', 'ingen-snabel', 'a@', '@gmail.co', 'a@b@gmail.co', 'a@dk',
]) lig(m, foreslaaMail(m), null);

// Fejl-nøgler fra RPC'en (teksterne læses fra migrationen)
const mig = laes('supabase/migrations/20261204130000_p75_slet_ubekraeftet.sql');
const raises = [...mig.matchAll(/raise exception '([^']+)'/g)].map((m) => m[1]);
lig('antal raise', raises.length, 4);
for (const r of raises) {
  const k = vFejlFraDb(r);
  if (!k) { fejl++; console.error('FEJL: ingen nøgle for', r); } else ok++;
}
lig('kun admin', vFejlFraDb('P75: kun admin kan slette konti'), 'ingenAdgang');
lig('kan ikke', vFejlFraDb('P75: kontoen kan ikke slettes'), 'kanIkkeSlettes');
lig('findes ikke', vFejlFraDb('P75: kontoen findes ikke'), 'brugerFindesIkke');

// Tekster findes på alle tre sprog
for (const sp of ['da', 'sv', 'en']) {
  const v = laes(`lib/i18n/vaerksted/${sp}.ts`);
  for (const n of ['ikkeBekraeftet', 'sletKonto', 'sletForklaring', 'sletSubmit', 'sletAnnuller', 'kanIkkeSlettes'])
    lig(`${sp}.${n}`, new RegExp(`\\b${n}:`).test(v), true);
  lig(`${sp}.menteDu`, /\bmenteDu:/.test(laes(`lib/i18n/${sp}.ts`)), true);
}

// Ingen lange tankestreger i de nye filer
for (const f of ['lib/mail-forslag.ts', 'supabase/migrations/20261204130000_p75_slet_ubekraeftet.sql', 'scripts/p75-test.mjs']) {
  lig(`tankestreg ${f}`, /[\u2013\u2014]/.test(laes(f)), false);
}

console.log(`p75-test: ${ok}/${ok + fejl}`);
process.exit(fejl ? 1 : 0);
