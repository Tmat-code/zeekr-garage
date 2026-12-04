#!/usr/bin/env node
// P80: punktlister + fed i forum-indlæg (lib/forum-format.ts) + fed gennem
// oversættelsen (lib/forum-enheder.ts). Kør: node scripts/p80-test.mjs

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';

const ROD = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'zg-p80-'));
const tr = (rel, ud, erstat = (s) => s) => {
  const js = ts.transpileModule(fs.readFileSync(path.join(ROD, rel), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  fs.writeFileSync(path.join(TMP, ud), erstat(js));
};
tr('lib/rapport-ordliste.ts', 'ro.mjs');
tr('lib/forum-format.ts', 'ff.mjs');
tr('lib/forum-links.ts', 'fl.mjs');
tr('lib/forum-enheder.ts', 'fe.mjs', (s) =>
  s.replace("'@/lib/rapport-ordliste'", "'./ro.mjs'").replace("'@/lib/forum-format'", "'./ff.mjs'").replace("'@/lib/forum-links'", "'./fl.mjs'"),
);
const ff = await import(path.join(TMP, 'ff.mjs'));
const fe = await import(path.join(TMP, 'fe.mjs'));

let ok = 0;
let fejl = 0;
function lig(navn, a, b) {
  if (JSON.stringify(a) === JSON.stringify(b)) ok++;
  else {
    fejl++;
    console.log(`FEJL  ${navn}:\n  fik        ${JSON.stringify(a)}\n  forventede ${JSON.stringify(b)}`);
  }
}

// --- Punkter -------------------------------------------------------------
lig('ingen punkter', ff.harPunkter('Hej\nmed dig'), false);
lig('"-5 grader" er ikke et punkt', ff.harPunkter('-5 grader i nat'), false);
lig('"60-130" er ikke et punkt', ff.harPunkter('60-130 km/t\n3.0.4'), false);
lig('streg uden indhold er ikke et punkt', ff.harPunkter('- \n-'), false);
lig('punkt', ff.harPunkter('Intro\n- et punkt'), true);
lig('punkt med mellemrum foran', ff.harPunkter('  - et punkt'), true);
lig('"• " er ikke et punkt (kun "- ")', ff.harPunkter('• et punkt'), false);

const torben =
  'Status:\n\nSPROG\n- Norsk er kommet med.\n\nFORUM\n- Videoer.\n- Mosaik med https://zeekr-garage.dk/forum.\n\nTak!';
lig('Torbens opslag i blokke', ff.delBlokke(torben), [
  { t: 'tekst', s: 'Status:\n\nSPROG' },
  { t: 'liste', punkter: ['Norsk er kommet med.'] },
  { t: 'tekst', s: '\nFORUM' },
  { t: 'liste', punkter: ['Videoer.', 'Mosaik med https://zeekr-garage.dk/forum.'] },
  { t: 'tekst', s: '\nTak!' },
]);
lig('tom linje lige før liste bevares som luft', ff.delBlokke('Intro\n\n- a'), [
  { t: 'tekst', s: 'Intro\n\n' },
  { t: 'liste', punkter: ['a'] },
]);
lig('to lister adskilt af tom linje', ff.delBlokke('- a\n\n- b'), [
  { t: 'liste', punkter: ['a'] },
  { t: 'tekst', s: ' ' },
  { t: 'liste', punkter: ['b'] },
]);
lig('kun liste', ff.delBlokke('- a\n- b'), [{ t: 'liste', punkter: ['a', 'b'] }]);
lig('ingen punkter = én blok, ordret', ff.delBlokke('Hej\n\nmed dig'), [{ t: 'tekst', s: 'Hej\n\nmed dig' }]);

// --- Fed -----------------------------------------------------------------
lig('fed midt i', ff.fedSegmenter('et **vigtigt** punkt'), [
  { fed: false, s: 'et ' },
  { fed: true, s: 'vigtigt' },
  { fed: false, s: ' punkt' },
]);
lig('hel linje fed', ff.fedSegmenter('**Nyt i Garagen**'), [{ fed: true, s: 'Nyt i Garagen' }]);
lig('to fede', ff.fedSegmenter('**a** og **b**').filter((x) => x.fed).map((x) => x.s), ['a', 'b']);
lig('link inde i fed', ff.fedSegmenter('**se https://x.dk/a**'), [{ fed: true, s: 'se https://x.dk/a' }]);
lig('ingen fed over linjeskift', ff.fedSegmenter('**a\nb**'), [{ fed: false, s: '**a\nb**' }]);
lig('"** a **" (mellemrum) er ikke fed', ff.fedSegmenter('** a **'), [{ fed: false, s: '** a **' }]);
lig('2*3*4 er ikke fed', ff.fedSegmenter('2*3*4'), [{ fed: false, s: '2*3*4' }]);
lig('enkelt-stjerne røres ikke', ff.fedSegmenter('*vigtigt*'), [{ fed: false, s: '*vigtigt*' }]);
lig('tom tekst', ff.fedSegmenter(''), []);
lig('fjernFed', ff.fjernFed('**Nyt**: se **her**'), 'Nyt: se her');

// --- fedTilbage ----------------------------------------------------------
const A = ff.FED_AAB;
const L = ff.FED_LUK;
lig('tilbage + strammet', ff.fedTilbage(`a ${A} News in the Garage ${L}: b`), 'a **News in the Garage**: b');
lig('byttet om -> fed droppes', ff.fedTilbage(`a ${L} x ${A} b`), 'a x b');
lig('uden markører uændret', ff.fedTilbage('a b'), 'a b');

// --- Oversættelse --------------------------------------------------------
lig('version f6', fe.FORUM_OVERSAET_VERSION, 'f6');
let log = [];
const engelsk = async (tekster) => {
  log.push(tekster);
  return {
    oversat: tekster.map((t) =>
      t.replace(/Nyt i Garagen/g, 'News in the Garage').replace(/vigtigt/g, 'important').replace(/Hej/g, 'Hi'),
    ),
    kilde: 'da',
  };
};
let r = await fe.oversaetForumTekst('**Nyt i Garagen**\n- et **vigtigt** punkt\n- Hej', engelsk, 'en');
lig('fed + punkter overlever', r.oversat, '**News in the Garage**\n- et **important** punkt\n- Hi');
lig('motoren ser tokens, ikke stjerner', log.flat().some((t) => t.includes('*')), false);

// Motor der taber tokens -> nyt kald uden stjerner, fed tabes, ingen rester.
log = [];
const taber = async (tekster) => {
  log.push(tekster);
  return { oversat: tekster.map((t) => t.replace(/ZQX\d+/g, '').replace(/Hej/g, 'Hi')), kilde: 'da' };
};
r = await fe.oversaetForumTekst('Hej **Hej** igen', taber, 'en');
lig('skadet: genkald uden stjerner', log[1], ['Hej Hej igen']);
lig('skadet: ren tekst', r.oversat, 'Hi Hi igen');

// Motor der bytter rækkefølgen på tokens -> fed droppes, teksten står.
const bytter = async (tekster) => ({
  oversat: tekster.map((t) => t.replace('ZQX0', 'TMP').replace('ZQX1', 'ZQX0').replace('TMP', 'ZQX1')),
  kilde: 'da',
});
r = await fe.oversaetForumTekst('Hej **med** dig', bytter, 'en');
lig('byttet: ingen stjerner/markører', /[*\u0001\u0002]|ZQX/.test(r.oversat), false);

// Links: motoren laver "https: //x.dk/ a" -> links sendes som tokens og står ordret.
const linkSkader = async (tekster) => {
  log.push(tekster);
  return { oversat: tekster.map((t) => t.replace(/https:\/\//g, 'https: //').replace(/Se/g, 'See')), kilde: 'da' };
};
log = [];
r = await fe.oversaetForumTekst('Se https://zeekr-garage.dk/forum nu\n- **fed https://x.dk/a**', linkSkader, 'en');
lig('links ordret (også i fed + punkt)', r.oversat, 'See https://zeekr-garage.dk/forum nu\n- **fed https://x.dk/a**');
lig('motoren ser ikke URL', log.flat().some((t) => t.includes('http')), false);
log = [];
r = await fe.oversaetForumTekst('https://zeekr-garage.dk/forum', linkSkader, 'en');
lig('kun link: intet kald', [r.oversat, log.length], ['https://zeekr-garage.dk/forum', 0]);

// Uden fed: samme LT-input som før P80.
log = [];
await fe.oversaetForumTekst('Hej med dig\n- punkt', engelsk, 'en');
lig('uden fed: samme input', log[0], ['Hej med dig\n- punkt']);

console.log(`\nP80: ${ok}/${ok + fejl} ok`);
process.exit(fejl ? 1 : 0);
