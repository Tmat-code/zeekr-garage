#!/usr/bin/env node
// P48: audit-fladens fejltekster + Fortryd-synlighed.
// Kør: node scripts/p48-audit-test.mjs
//
// Transpilerer lib/audit-fejl.ts i hukommelsen (samme mønster som p46-testen) og
// tjekker, at HVER `raise exception` i superadmin_revert (læst direkte fra
// migrationsfilen) giver en kendt, ENDELIG dansk tekst - så en ny raise i SQL'en
// uden mapping fanges her og ikke som "Kunne ikke fortryde" i UI'et.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';

const ROD = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'zg-p48-'));
const kilde = fs.readFileSync(path.join(ROD, 'lib/audit-fejl.ts'), 'utf8');
fs.writeFileSync(
  path.join(TMP, 'a.mjs'),
  ts.transpileModule(kilde, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText,
);
const { auditFejl, visFortryd, AUDIT_FEJL, AUDIT_UKENDT_FORTRYD } = await import(path.join(TMP, 'a.mjs'));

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

// --- raises i superadmin_revert (nyeste definition på tværs af migrationerne) ---
const migDir = path.join(ROD, 'supabase/migrations');
let revertKrop = null;
for (const f of fs.readdirSync(migDir).sort()) {
  const s = fs.readFileSync(path.join(migDir, f), 'utf8');
  const m = s.match(/function public\.superadmin_revert\([\s\S]*?\$\$([\s\S]*?)\$\$;/);
  if (m) revertKrop = m[1];
}
lig('superadmin_revert fundet i migrationerne', revertKrop !== null, true);
const raises = [...(revertKrop ?? '').matchAll(/raise exception '((?:[^']|'')+)'/g)].map((m) => m[1].replace(/''/g, "'"));
lig('mindst 8 raises i superadmin_revert', raises.length >= 8, true);
for (const r of raises) {
  const f = auditFejl(r);
  lig(`raise mappet: ${r}`, f.endelig, true);
  lig(`raise har dansk tekst: ${r}`, f.besked !== AUDIT_UKENDT_FORTRYD && f.besked.length > 0, true);
  // PostgREST kan sætte noget foran beskeden.
  lig(`raise mappet med præfiks: ${r}`, auditFejl('ERROR: ' + r).besked, f.besked);
}
// Ingen mapping der ikke længere findes i SQL'en (død nøgle).
for (const k of Object.keys(AUDIT_FEJL)) lig(`nøgle findes i SQL: ${k}`, raises.includes(k), true);

// --- konkrete beskeder (P48's tilfælde) ---
lig('findes ikke -> dansk', auditFejl('Raekken findes ikke laengere - kan ikke fortrydes.'), {
  besked: 'Rækken findes ikke længere - kan ikke fortrydes.',
  endelig: true,
});
lig('ændret siden -> dansk', auditFejl('Raekken er aendret siden - fortryd manuelt.').besked, 'Rækken er ændret siden - fortryd manuelt.');
lig('ikke-fortrydelige felter -> dansk', auditFejl('Aendringen omfatter felter der ikke kan fortrydes - goer det manuelt.').besked,
  'Ændringen omfatter felter, der ikke kan fortrydes - gør det manuelt.');
lig('ukendt fejl -> generisk, ikke endelig', auditFejl('connection refused'), { besked: AUDIT_UKENDT_FORTRYD, endelig: false });
lig('null -> generisk', auditFejl(null).endelig, false);
lig('rå DB-tekst lækker ikke', auditFejl('duplicate key value violates unique constraint "x"').besked, AUDIT_UKENDT_FORTRYD);
// Ingen lange tankestreger i teksterne (projekt-konvention).
for (const t of [...Object.values(AUDIT_FEJL), AUDIT_UKENDT_FORTRYD]) lig(`ingen —/– i: ${t}`, /[—–]/.test(t), false);

// --- visFortryd ---
lig('kan + findes -> vis', visFortryd({ kanFortrydes: true, raekkeFindes: true }), true);
lig('kan + ukendt (null/før migration) -> vis', visFortryd({ kanFortrydes: true, raekkeFindes: null }), true);
lig('kan + væk -> skjul', visFortryd({ kanFortrydes: true, raekkeFindes: false }), false);
lig('kan ikke + findes -> skjul', visFortryd({ kanFortrydes: false, raekkeFindes: true }), false);

console.log(`${fejl === 0 ? 'OK' : 'FEJL'}: ${ok}/${ok + fejl}`);
process.exit(fejl === 0 ? 0 : 1);
