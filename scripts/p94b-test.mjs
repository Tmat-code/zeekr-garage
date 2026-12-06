// P94b: test af koblings-kernen (note-linje <-> meldt fejl) + mærkets tekster.
// Kør: npx esbuild lib/ota-kobling-kerne.ts --format=esm --outdir=/tmp/p94b
//      npx esbuild lib/i18n/index.ts --bundle --format=esm --outfile=/tmp/p94b/i18n.js --alias:@=.
//      node scripts/p94b-test.mjs /tmp/p94b
const dir = process.argv[2];
const k = await import(`${dir}/ota-kobling-kerne.js`);
const { ORDBOGER } = await import(`${dir}/i18n.js`);

let ok = 0, fejl = 0;
const t = (navn, fik, vent) => {
  const a = JSON.stringify(fik), b = JSON.stringify(vent);
  if (a === b) ok++; else { fejl++; console.log(`FEJL ${navn}: fik ${a} ventede ${b}`); }
};

const P = ['A linje', 'B linje', 'Selealarm forbedret'];
t('find samme nr', k.findLinje(P, 3, 'Selealarm forbedret'), 2);
t('find flyttet', k.findLinje(['Ny', ...P], 3, 'Selealarm forbedret'), 3);
t('find rettet', k.findLinje(['A linje', 'B linje', 'Selealarm rettet'], 3, 'Selealarm forbedret'), -1);
t('find dublet-tekst foretrækker nr', k.findLinje(['X', 'X'], 2, 'X'), 1);
t('find nr uden for', k.findLinje(P, 9, 'A linje'), 0);

const O = ['A line', 'B line', 'Seat belt improved'];
t('mærke oversat', k.maerkeLinje(P, O, 3, 'Selealarm forbedret'), { tekst: 'Seat belt improved', dansk: false });
t('mærke uden oversættelse', k.maerkeLinje(P, undefined, 3, 'Selealarm forbedret'), { tekst: 'Selealarm forbedret', dansk: true });
t('mærke forkert længde', k.maerkeLinje(P, ['x'], 3, 'Selealarm forbedret'), { tekst: 'Selealarm forbedret', dansk: true });
t('mærke rettet note', k.maerkeLinje(['Ny tekst'], ['New text'], 1, 'Gammel'), { tekst: 'Gammel', dansk: true });
t('mærke tom oversat linje', k.maerkeLinje(P, ['a', 'b', ' '], 3, 'Selealarm forbedret'), { tekst: 'Selealarm forbedret', dansk: true });

const M = [
  { id: '1', updateId: 'u303', version: 'OS 3.0.3', noegle: '3.0.3', releasedAt: '2026-09-29', modelIds: ['gt'], linje: 'x', linjeDansk: true },
  { id: '2', updateId: 'u304', version: 'OS 3.0.4', noegle: '3.0.4', releasedAt: '2026-11-18', modelIds: ['gt', 'x'], linje: 'y', linjeDansk: true },
  { id: '3', updateId: 'u7x', version: 'OS 2.2', noegle: '2.2', releasedAt: '2026-07-30', modelIds: ['7x'], linje: 'z', linjeDansk: true },
];
t('mærker for 7GT nyeste først', k.maerkerForModeller(M, ['gt']).map((m) => m.id), ['2', '1']);
t('mærker for 7X', k.maerkerForModeller(M, ['7x']).map((m) => m.id), ['3']);
t('mærker ingen', k.maerkerForModeller(M, ['9x']).length, 0);
t('forvalg nyeste koblede', k.forvalgtNoegle(M, 'gt', ['3.0.4', '3.0.3']), '3.0.4');
t('forvalg kun 3.0.3 i listen', k.forvalgtNoegle(M, 'gt', ['3.0.3']), '3.0.3');
t('forvalg intet', k.forvalgtNoegle(M, '9x', ['1.0']), null);
t('forvalg kun selealarm', k.forvalgtNoegle([M[0]], 'gt', ['3.0.4', '3.0.3']), '3.0.3');

const K = [
  { id: 'a', linjeNr: 3, linjeTekst: 'Selealarm forbedret' },
  { id: 'b', linjeNr: 1, linjeTekst: 'Væk' },
  { id: 'c', linjeNr: 3, linjeTekst: 'Selealarm forbedret' },
];
const f = k.fordelPaaLinjer(P, K);
t('fordel pr. linje', f.pr.map((l) => l.map((x) => x.id)), [[], [], ['a', 'c']]);
t('fordel ændrede', f.aendrede.map((x) => x.id), ['b']);
t('fordel tom note', k.fordelPaaLinjer([], K).aendrede.length, 3);

// Mærkets tekster ordret fra lærredet "P94 - OTA-match" (VALG 6-12 11.41).
const V = 'OS 3.0.3';
t('da', ORDBOGER.da.otaSvar.zeekrSiger(V), 'Zeekr siger, at OS 3.0.3 retter denne fejl - er den rettet hos dig?');
t('sv', ORDBOGER.sv.otaSvar.zeekrSiger(V), 'Zeekr säger att OS 3.0.3 åtgärdar det här felet - är det åtgärdat hos dig?');
t('en', ORDBOGER.en.otaSvar.zeekrSiger(V), 'Zeekr says OS 3.0.3 fixes this issue - is it fixed for you?');
t('nb', ORDBOGER.nb.otaSvar.zeekrSiger(V), 'Zeekr sier at OS 3.0.3 retter denne feilen - er den rettet hos deg?');
for (const s of ['da', 'sv', 'en', 'nb']) {
  t(`${s} noten findes`, typeof ORDBOGER[s].otaSvar.noten, 'string');
  t(`${s} ingen lang tankestreg`, /[—–]/.test(ORDBOGER[s].otaSvar.zeekrSiger(V) + ORDBOGER[s].otaSvar.noten), false);
}

console.log(`p94b: ${ok}/${ok + fejl}`);
if (fejl) process.exit(1);
