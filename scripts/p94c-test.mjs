// P94c: test af "Zeekr siger rettet, ejerne siger nej" (kerne + rapport-linje + Værkstedets tekster).
// Kør: npx esbuild scripts/p94c-indgang.ts --bundle --format=esm --outfile=/tmp/p94c/p94c.js --alias:@=.
//      node scripts/p94c-test.mjs /tmp/p94c
import { readFileSync } from 'node:fs';
const dir = process.argv[2];
const m = await import(`${dir}/p94c.js`);
const { bygZeekrNej, zeekrNejTilRapport, sorterZeekrNej, zeekrNejTekst, udfald, TAERSKEL_ZEEKR_NEJ } = m;
const { otaLinjerTekst, medZeekrNejLinjer, erZeekrNej, vaelgNyesteOtaLinjer, VORD } = m;

let ok = 0, fejl = 0;
const t = (navn, fik, vent) => {
  const a = JSON.stringify(fik), b = JSON.stringify(vent);
  if (a === b) ok++; else { fejl++; console.log(`FEJL ${navn}: fik ${a} ventede ${b}`); }
};

// --- Tærskel og udfald
t('tærskel', TAERSKEL_ZEEKR_NEJ, 3);
t('0 svar', udfald(0, 0), 'faa');
t('2 stadig', udfald(2, 0), 'faa');
t('3 stadig', udfald(3, 0), 'nej');
t('2 stadig 1 rettet', udfald(2, 1), 'nej');
t('1 stadig 2 rettet', udfald(1, 2), 'ikkeNej');
t('lige 2-2', udfald(2, 2), 'ikkeNej');
t('7 af 9', udfald(7, 2), 'nej');

// --- Tælling: kun samme melding, samme nøgle og OTA'ens modeller
const K = [
  { issueId: 'sele', updateId: 'u303', version: 'OS 3.0.3', noegle: '3.0.3', modelIds: ['gt'], linjeNr: 7, linjeTekst: 'Selealarm' },
  { issueId: 'acc', updateId: 'u303', version: 'OS 3.0.3', noegle: '3.0.3', modelIds: ['gt'], linjeNr: 2, linjeTekst: 'ACC' },
  { issueId: 'fler', updateId: 'u2', version: 'OS 2.2', noegle: '2.2', modelIds: ['7x', 'gt'], linjeNr: 1, linjeTekst: 'Fælles' },
  { issueId: 'uden', updateId: 'u9', version: 'OTA X', noegle: null, modelIds: ['gt'], linjeNr: 1, linjeTekst: 'x' },
];
const S = [
  { issueId: 'sele', modelId: 'gt', noegle: '3.0.3', stadig: 7, rettet: 2 },
  { issueId: 'sele', modelId: 'gt', noegle: '3.0.4', stadig: 5, rettet: 0 }, // anden version tæller ikke
  { issueId: 'sele', modelId: '7x', noegle: '3.0.3', stadig: 9, rettet: 0 }, // anden model tæller ikke
  { issueId: 'acc', modelId: 'gt', noegle: '3.0.3', stadig: 1, rettet: 1 },
  { issueId: 'fler', modelId: '7x', noegle: '2.2', stadig: 1, rettet: 0 },
  { issueId: 'fler', modelId: 'gt', noegle: '2.2', stadig: 1, rettet: 2 },
  { issueId: 'uden', modelId: 'gt', noegle: '', stadig: 4, rettet: 0 },
];
const P = bygZeekrNej(K, S);
t('sele tal', [P[0].stadig, P[0].rettet, P[0].svar, P[0].udfald], [7, 2, 9, 'nej']);
t('acc for få', [P[1].svar, P[1].udfald], [2, 'faa']);
t('flere modeller lægges sammen', [P[2].stadig, P[2].rettet, P[2].udfald], [2, 2, 'ikkeNej']);
t('uden nøgle = 0', [P[3].svar, P[3].udfald], [0, 'faa']);
t('ingen svar', bygZeekrNej([K[0]], [])[0].udfald, 'faa');
t('note-linjen følger med', P[0].linjeTekst, 'Selealarm');

// --- Grænsen: 2 svar (ikke med) -> 3 svar (med)
const under = bygZeekrNej([K[1]], [{ issueId: 'acc', modelId: 'gt', noegle: '3.0.3', stadig: 2, rettet: 0 }]);
t('under grænsen ikke i rapport', zeekrNejTilRapport(under), {});
const over = bygZeekrNej([K[1]], [{ issueId: 'acc', modelId: 'gt', noegle: '3.0.3', stadig: 2, rettet: 1 }]);
t('over grænsen i rapport', zeekrNejTilRapport(over), { acc: [{ visning: 'OS 3.0.3', stadig: 2, svar: 3 }] });
const lige = bygZeekrNej([K[1]], [{ issueId: 'acc', modelId: 'gt', noegle: '3.0.3', stadig: 2, rettet: 2 }]);
t('lige mange ikke i rapport', zeekrNejTilRapport(lige), {});

// --- Rapport: kun "nej", nyeste version først
const to = bygZeekrNej(
  [K[0], { ...K[0], updateId: 'u304', version: 'OS 3.0.4', noegle: '3.0.4' }],
  [S[0], S[1]],
);
t('to versioner nyeste først', zeekrNejTilRapport(to).sele.map((x) => x.visning), ['OS 3.0.4', 'OS 3.0.3']);
t('rapport kun nej', Object.keys(zeekrNejTilRapport(P)), ['sele']);

// --- Tekster (ordret som Torbens prompt for dansk)
t('da', zeekrNejTekst('OS 3.0.3', 7, 9, 'da'), 'Zeekr siger rettet i OS 3.0.3 - ejerne siger nej (7 af 9)');
t('sv', zeekrNejTekst('OS 3.0.3', 7, 9, 'sv'), 'Zeekr säger åtgärdat i OS 3.0.3 - ägarna säger nej (7 av 9)');
t('en', zeekrNejTekst('OS 3.0.3', 7, 9, 'en'), 'Zeekr says fixed in OS 3.0.3 - owners say not fixed (7 of 9)');

// --- Sammen med P63b-linjen (efter-linjen først, P63b-objekterne urørte)
const efter = vaelgNyesteOtaLinjer([
  { issueId: 'sele', modelId: 'gt', modelNavn: 'Zeekr 7GT', noegle: '3.0.4', visning: 'OS 3.0.4', stadig: 5, rettet: 0 },
]);
t('P63b-objekt uændret', efter.sele[0], { model: '7GT', visning: 'OS 3.0.4', stadig: 5, rettet: 0 });
const samlet = medZeekrNejLinjer(efter, zeekrNejTilRapport(P));
t('to linjer da', otaLinjerTekst(samlet.sele, 'da'), [
  'Efter OS 3.0.4 (7GT): stadig til stede hos 5, rettet hos 0',
  'Zeekr siger rettet i OS 3.0.3 - ejerne siger nej (7 af 9)',
]);
t('to linjer en', otaLinjerTekst(samlet.sele, 'en')[1], 'Zeekr says fixed in OS 3.0.3 - owners say not fixed (7 of 9)');
t('erZeekrNej', samlet.sele.map(erZeekrNej), [false, true]);
t('kun nej uden P63b', otaLinjerTekst(medZeekrNejLinjer({}, { x: [{ visning: 'OS 1.5', stadig: 3, svar: 3 }] }).x, 'sv'), [
  'Zeekr säger åtgärdat i OS 1.5 - ägarna säger nej (3 av 3)',
]);
t('efter urørt objekt', efter.sele.length, 1);

// --- Værkstedets sortering
const sorteret = sorterZeekrNej([
  { ...P[1] },
  { ...P[2] },
  { ...P[0] },
  { ...P[0], issueId: 'sele2', stadig: 3, rettet: 0, svar: 3, udfald: 'nej' },
]);
t('sortering', sorteret.map((p) => p.issueId), ['sele', 'sele2', 'acc', 'fler']);

// --- Værkstedets ordbøger (da/sv/en/nb)
for (const sp of ['da', 'sv', 'en', 'nb']) {
  const o = VORD[sp].otaSvar;
  t(`${sp} har alle nøgler`, ['zeekrNej', 'zeekrNejIntro', 'ikkeNej', 'ingenKoblet'].every((k) => typeof o[k] === 'string' && o[k].length > 3), true);
  t(`${sp} funktioner`, [o.ejerneNej(7, 9).includes('7'), o.forFaa(2).includes('2'), o.linje(7).includes('7'), o.ikkeNejTitel(1).includes('1')], [true, true, true, true]);
}
t('da titel', VORD.da.otaSvar.zeekrNej, 'Zeekr siger rettet, ejerne siger nej');
t('da for få', VORD.da.otaSvar.forFaa(2), 'for få svar endnu (2 af mindst 3)');
t('da nej', VORD.da.otaSvar.ejerneNej(7, 9), 'ejerne siger nej (7 af 9)');

// --- Ingen lange tankestreger i de nye filer
for (const f of ['lib/zeekr-nej-kerne.ts', 'lib/zeekr-nej.ts', 'components/admin/ZeekrNejPanel.tsx', 'lib/ota-rapport-linje.ts']) {
  const s = readFileSync(f, 'utf8');
  t(`ingen tankestreg ${f}`, /[–—]/.test(s), false);
}
// P94 ændrer aldrig status: de nye filer skriver intet
for (const f of ['lib/zeekr-nej.ts', 'components/admin/ZeekrNejPanel.tsx']) {
  const s = readFileSync(f, 'utf8');
  t(`ingen skrivning ${f}`, /\.(insert|update|upsert|delete)\(|markerLoest/.test(s), false);
}

console.log(`${ok} ok, ${fejl} fejl`);
process.exit(fejl ? 1 : 0);
