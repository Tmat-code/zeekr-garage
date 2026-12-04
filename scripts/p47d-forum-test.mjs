#!/usr/bin/env node
// P47d: isolerede tests af forum-gist-værnet i lib/forum-enheder.ts.
// Kør: node scripts/p47d-forum-test.mjs
//
// Transpilerer lib/forum-enheder.ts + lib/rapport-ordliste.ts + ordbøgerne i
// hukommelsen (typescript er en dev-afhængighed). LT erstattes af stubs, der
// efterligner de kendte artefakter: taber emoji, km -> miles, "Mig med" -> "Me
// with", taber listestreger, og (i én stub) skader tokens.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';

const ROD = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'zg-p47d-'));
const tr = (rel, ud, erstat = (s) => s) => {
  const kilde = fs.readFileSync(path.join(ROD, rel), 'utf8');
  const js = ts.transpileModule(kilde, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  fs.writeFileSync(path.join(TMP, ud), erstat(js));
};
tr('lib/rapport-ordliste.ts', 'ro.mjs');
tr('lib/forum-format.ts', 'ff.mjs');
tr('lib/forum-links.ts', 'fl.mjs');
tr('lib/forum-enheder.ts', 'fe.mjs', (s) => s.replace("'@/lib/rapport-ordliste'", "'./ro.mjs'").replace("'@/lib/forum-format'", "'./ff.mjs'").replace("'@/lib/forum-links'", "'./fl.mjs'"));
for (const n of ['da', 'sv', 'en', 'nb']) tr(`lib/i18n/${n}.ts`, `${n}.mjs`, (s) => s.replace(/from '\.\/(\w+)'/g, "from './$1.mjs'"));

const fe = await import(path.join(TMP, 'fe.mjs'));
const { da } = await import(path.join(TMP, 'da.mjs'));
const { sv } = await import(path.join(TMP, 'sv.mjs'));
const { en } = await import(path.join(TMP, 'en.mjs'));
const { nb } = await import(path.join(TMP, 'nb.mjs'));

let ok = 0;
let fejl = 0;
function lig(navn, faktisk, forventet) {
  const a = JSON.stringify(faktisk);
  const b = JSON.stringify(forventet);
  if (a === b) ok++;
  else {
    fejl++;
    console.log(`FEJL  ${navn}:\n  fik        ${a}\n  forventede ${b}`);
  }
}
const sand = (navn, v) => lig(navn, !!v, true);

// --- Stubs ---------------------------------------------------------------
// "Ordbog" for stub-oversættelsen: ord for ord, ukendte ord står.
const ORD = {
  hej: 'hi', 'ejere': 'owners', velkommen: 'welcome', ombord: 'aboard', tryk: 'press',
  'mig med': 'me with', km: 'miles', 'km/t': 'mph', hvor: 'where', mange: 'many',
  'har du kørt': 'have you driven', 'i garagen': 'to the garage', godt: 'good', vi: 'we', ses: 'see you',
};
function stubOversaet(t) {
  let s = t.replace(/\p{Extended_Pictographic}\uFE0F?/gu, '').replace(/[^\S\n]{2,}/g, ' '); // taber emoji
  for (const [d, e] of Object.entries(ORD).sort((a, b) => b[0].length - a[0].length)) {
    s = s.replace(new RegExp(`(?<![\\p{L}\\p{N}])${d.replace('/', '\\/')}(?![\\p{L}\\p{N}])`, 'giu'), e);
  }
  s = s.replace(/^- /gm, ''); // taber listestreger
  return s.trim();
}
let kaldLog = [];
const stub = async (tekster) => {
  kaldLog.push(tekster);
  return { oversat: tekster.map(stubOversaet), kilde: 'da' };
};
const skadeStub = async (tekster) => {
  kaldLog.push(tekster);
  return { oversat: tekster.map((t) => stubOversaet(t).replace(/ZQX\d+/g, '')), kilde: 'da' };
};
const identitet = async (tekster) => {
  kaldLog.push(tekster);
  return { oversat: tekster.map((t) => t.trim()), kilde: 'da' };
};

// --- Version + knap-tekster ----------------------------------------------
lig('version f6', fe.FORUM_OVERSAET_VERSION, 'f6');
// find migMed uanset namespace-navn
const findMigMed = (o) => {
  for (const v of Object.values(o)) if (v && typeof v === 'object' && typeof v.migMed === 'string') return v.migMed;
  return null;
};
lig('MIG_MED da/sv/en/nb fra ordbogen', [findMigMed(da), findMigMed(sv), findMigMed(en), findMigMed(nb)], [fe.MIG_MED.da, fe.MIG_MED.sv, fe.MIG_MED.en, fe.MIG_MED.nb]);

// --- Invariant: join === body ---------------------------------------------
const SEED_7GT = `Hej 7GT-ejere 👋

Jeg kører selv 7GT, så det her forum ligger mit hjerte nært. Brug denne tråd til alt det, der ikke behøver sin egen tråd: spørgsmål, små tips, første indtryk og "er det kun mig, der ...".

Til at starte samtalen:
- Hvilken variant har du, og hvor mange km har du kørt?
- Hvad overraskede dig positivt efter de første uger?
- Hvad ville du ønske, du havde vidst, før du hentede bilen?

En fejl eller et problem i bilen hører hjemme under Feedback (Meld en fejl). Der kan andre 7GT-ejere trykke "Mig med", og det er de stemmer, der kommer med i rapporten til Zeekr.

Velkommen i garagen!`;
const ALM = `Hej alle

Jeg har haft min bil i tre uger nu. Den kører fint, men appen logger mig ud en gang imellem. Er der andre der oplever det?

Mvh Nicolaj`;
const prøver = [
  SEED_7GT, ALM, '', 'Hej 👋', '👋 Hej', '🚗', 'Tak 👍🏽 vi ses', '🇸🇪 Hej\n- en\n- to', 'Velkommen ombord. 🚗',
  'tag mig med på tur', 'Mig med en Zeekr X', '"mig med"-stemmer', 'kør 60-130 km/t', 'Ladet 11 kW, 75 kWh.',
  'Familie 👨‍👩‍👧 klar', '1️⃣ Åbn appen', 'Se [[0]] her 👋', 'Zeekr® 001',
];
for (const p of prøver) lig(`invariant ${JSON.stringify(p).slice(0, 30)}`, fe.delForumIndlaeg(p).map((s) => s.tekst).join(''), p);

// --- Opdeling: emoji i kanten pilles af -------------------------------------
lig('del "Hej 7GT-ejere 👋\\n\\nJeg"', fe.delForumIndlaeg('Hej 7GT-ejere 👋\n\nJeg kører.'), [
  { tekst: 'Hej 7GT-ejere', sprog: true },
  { tekst: ' 👋\n\n', sprog: false },
  { tekst: 'Jeg kører.', sprog: true },
]);
lig('del "🇸🇪 Hej"', fe.delForumIndlaeg('🇸🇪 Hej'), [
  { tekst: '🇸🇪 ', sprog: false },
  { tekst: 'Hej', sprog: true },
]);
lig('del almindeligt indlæg = ét stykke', fe.delForumIndlaeg(ALM), [{ tekst: ALM, sprog: true }]);
lig('del P42 "ombord. 🚗" uændret', fe.delForumIndlaeg('Velkommen ombord. 🚗'), [
  { tekst: 'Velkommen ombord.', sprog: true },
  { tekst: ' 🚗', sprog: false },
]);

// --- Beskyttelse -----------------------------------------------------------
lig('beskyt inner emoji', fe.beskytForum('Tak 👍🏽 vi ses', 'en'), { tekst: 'Tak ZQX0 vi ses', erstatninger: ['👍🏽'] });
lig('beskyt ZWJ-familie som én', fe.beskytForum('Familie 👨‍👩‍👧 klar', 'en').erstatninger, ['👨‍👩‍👧']);
lig('beskyt "Mig med" (citat) -> en', fe.beskytForum('trykke "Mig med", og', 'en'), { tekst: 'trykke "ZQX0", og', erstatninger: ['Me too'] });
lig('beskyt "Mig med" (citat) -> sv', fe.beskytForum('trykke "Mig med", og', 'sv').erstatninger, ['Jag med']);
lig('beskyt "mig med"-stemmer -> en', fe.beskytForum('dine "mig med"-stemmer', 'en').erstatninger, ['me too']);
lig('beskyt "me too" -> sv', fe.beskytForum('press "me too". Those', 'sv').erstatninger, ['jag med']);
lig('beskyt "me too" -> da', fe.beskytForum('press "me too".', 'da').erstatninger, ['mig med']);
lig('beskyt tryk Mig med (stort, midt)', fe.beskytForum('tryk Mig med nu', 'en'), { tekst: 'tryk ZQX0 nu', erstatninger: ['Me too'] });
lig('rør ikke "tag mig med"', fe.beskytForum('tag mig med på tur', 'en'), { tekst: 'tag mig med på tur', erstatninger: [] });
lig('rør ikke "Mig med" ved sætningsstart', fe.beskytForum('Mig med en Zeekr X', 'en').erstatninger, []);
lig('rør ikke "me too" uden citat', fe.beskytForum('I want one me too', 'sv').erstatninger, []);
lig('km/t -> km/h (en)', fe.beskytForum('typisk 60-130 km/t.', 'en'), { tekst: 'typisk 60-130 ZQX0.', erstatninger: ['km/h'] });
lig('km/t -> km/h (sv)', fe.beskytForum('60 km/t', 'sv').erstatninger, ['km/h']);
lig('km/kW/kWh ordret', fe.beskytForum('450 km på 75 kWh med 11 kW', 'en').erstatninger, ['km', 'kWh', 'kW']);
lig('rør ikke "kmt"/"skm"', fe.beskytForum('kmt skm akm', 'en').erstatninger, []);
lig('eksisterende ZQX -> ingen beskyttelse', fe.beskytForum('Se ZQX0 her 👋', 'en').erstatninger, []);
lig('almindeligt indlæg -> ingen tokens', fe.beskytForum(ALM, 'en'), { tekst: ALM, erstatninger: [] });

// --- Listestreger ----------------------------------------------------------
lig('genskab tabte streger', fe.genskabListestreger('Spørgsmål:\n- Hvor?\n- Hvad?', 'Questions:\nWhere?\nWhat?'), 'Questions:\n- Where?\n- What?');
lig('genskab bevarede streger uændret', fe.genskabListestreger('- Hvor?\n- Hvad?', '- Where?\n- What?'), '- Where?\n- What?');
lig('genskab anden markør -> original', fe.genskabListestreger('- Hvor?\n- Hvad?', '• Where?\n* What?'), '- Where?\n- What?');
lig('genskab nummer', fe.genskabListestreger('1. Åbn\n2. Tryk', 'Open\n2. Press'), '1. Open\n2. Press');
lig('genskab spiser ikke 3.0.4', fe.genskabListestreger('- 3.0.4 er ude\n- ok', '3.0.4 is out\nok'), '- 3.0.4 is out\n- ok');
lig('genskab spiser ikke 60-130', fe.genskabListestreger('- 60-130 km\n- x', '60-130 km\nx'), '- 60-130 km\n- x');
lig('forskelligt linjeantal -> urørt', fe.genskabListestreger('- a\n- b', 'a b'), 'a b');
lig('ingen liste -> urørt', fe.genskabListestreger('Hej\nmed dig', 'Hi\nyou'), 'Hi\nyou');
lig('streg uden mellemrum er ikke liste', fe.genskabListestreger('-5 grader\nkoldt', '-5 degrees\ncold'), '-5 degrees\ncold');

// --- Hele turen med stub ---------------------------------------------------
kaldLog = [];
let r = await fe.oversaetForumTekst('Hej 7GT-ejere 👋', stub, 'en');
lig('tur: "Hej 7GT-ejere 👋" (en)', r.oversat, 'hi 7GT-owners 👋');
lig('tur: emoji sendes ikke til LT', kaldLog, [['Hej 7GT-ejere']]);

kaldLog = [];
r = await fe.oversaetForumTekst(SEED_7GT, stub, 'en');
sand('tur 7GT: 👋 bevaret', r.oversat.startsWith('hi 7GT-owners 👋\n\n'));
sand('tur 7GT: km bevaret (ikke miles)', r.oversat.includes('many km') && !r.oversat.includes('miles'));
sand('tur 7GT: "Me too" i stedet for "Me with"', r.oversat.includes('"Me too"') && !/me with/i.test(r.oversat));
sand('tur 7GT: listestreger genskabt', (r.oversat.match(/^- /gm) ?? []).length === 3);
lig('tur 7GT: ét LT-kald', kaldLog.length, 1);
lig('tur 7GT: 2 sprog-stykker', kaldLog[0].length, 2);

kaldLog = [];
r = await fe.oversaetForumTekst('Tak 👍 vi ses', stub, 'sv');
lig('tur: inner emoji tilbage', r.oversat, 'Tak 👍 we see you');

kaldLog = [];
r = await fe.oversaetForumTekst('Tak 👋\n"Mig med".', stub, 'sv');
lig('tur: stykke kun af BEVAR-ord løses lokalt', r.oversat, 'Tak 👋\n"Jag med".');
lig('tur: kun sprog-stykket sendt', kaldLog, [['Tak']]);

kaldLog = [];
r = await fe.oversaetForumTekst('Tak 👍 vi ses', skadeStub, 'en');
lig('tur: skadet token -> nyt kald uden tokens', kaldLog, [['Tak ZQX0 vi ses'], ['Tak 👍 vi ses']]);
sand('tur: skadet token vises aldrig', !/ZQX/.test(r.oversat));

kaldLog = [];
r = await fe.oversaetForumTekst('Tak 👍 vi ses', async (t) => {
  kaldLog.push(t);
  if (kaldLog.length === 1) return { oversat: t.map((x) => x.replace('ZQX0', '')), kilde: 'da' };
  throw new Error('LT nede');
}, 'en');
lig('tur: genforsøg forsøgt', kaldLog.length, 2);
lig('tur: genforsøg fejler -> original', r.oversat, 'Tak 👍 vi ses');

kaldLog = [];
r = await fe.oversaetForumTekst('Tak 👍 vi ses', async (t) => ({ oversat: t.map((x) => x.replace('ZQX0', 'zqx 0')), kilde: 'da' }), 'en');
lig('tur: tolerant genindsæt (zqx 0)', r.oversat, 'Tak 👍 vi ses');

kaldLog = [];
r = await fe.oversaetForumTekst('Jeg kørte 450 km i går og 300 km i dag', async (t) => {
  kaldLog.push(t);
  return { oversat: t.map((x) => (kaldLog.length === 1 ? x.replace(/ i dag$/, '').replace(/ZQX1/, '') : x)), kilde: 'da' };
}, 'en');
lig('tur: to ens erstatninger - én tabt -> genforsøg', kaldLog.length, 2);

kaldLog = [];
r = await fe.oversaetForumTekst('Tryk ZQX9 her 👋 tak', stub, 'en');
sand('brugerens egen ZQX -> sendt uden tokens', kaldLog[0][0].includes('👋'));

// Uændret adfærd: almindeligt indlæg = samme LT-input som f2 (hele body, én streng)
kaldLog = [];
r = await fe.oversaetForumTekst(ALM, identitet, 'en');
lig('alm: LT-input = hele body', kaldLog, [[ALM]]);
lig('alm: svar uændret', r.oversat, ALM);

kaldLog = [];
r = await fe.oversaetForumTekst('🚗', stub, 'en');
lig('kun emoji: intet kald', [r.oversat, r.kaldt, kaldLog.length], ['🚗', false, 0]);

kaldLog = [];
r = await fe.oversaetForumTekst('Velkommen ombord. 🚗', stub, 'en');
lig('P42 stadig: 🚗 ordret, kun sprog sendt', [r.oversat, kaldLog], ['welcome aboard. 🚗', [['Velkommen ombord.']]]);

// Ingen lange tankestreger i den nye kode
const kilde = fs.readFileSync(path.join(ROD, 'lib/forum-enheder.ts'), 'utf8');
lig('ingen lange tankestreger i forum-enheder.ts', /[\u2013\u2014]/.test(kilde), false);

console.log(`\np47d-forum-test: ${ok}/${ok + fejl} ok`);
fs.rmSync(TMP, { recursive: true, force: true });
process.exit(fejl ? 1 : 0);
