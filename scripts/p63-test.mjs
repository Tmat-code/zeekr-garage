// P63: test af versions-reglen, sorteringen og Værkstedets lister.
// Kør: npx esbuild lib/ota-version.ts lib/ota-svar-lister.ts --bundle=false --format=esm --outdir=/tmp/p63b
//      node scripts/p63-test.mjs /tmp/p63b [psql-forbindelse til SQL-paritet, valgfri]
import { execFileSync } from 'node:child_process';
const dir = process.argv[2];
const { tolkVersion, sammenlignNoegle } = await import(`${dir}/ota-version.js`);
const { bygOtaSvarLister, antalIOtaLister } = await import(`${dir}/ota-svar-lister.js`);

let ok = 0, fejl = 0;
const t = (navn, fik, vent) => {
  const a = JSON.stringify(fik), b = JSON.stringify(vent);
  if (a === b) ok++; else { fejl++; console.log(`FEJL ${navn}: fik ${a} ventede ${b}`); }
};

// 1) Versions-reglen (formater set på zeekrstats.nl 1-12: OTA 5, OS 1.5, OS 2.2a, OS 3.0.1)
const CASES = [
  ['OTA 5', '5', 'OTA 5'],
  ['ota5', '5', 'OTA 5'],
  ['OS 1.5', '1.5', 'OS 1.5'],
  ['os1.5', '1.5', 'OS 1.5'],
  ['OS 2.2a', '2.2a', 'OS 2.2a'],
  ['OS 2.2A', '2.2a', 'OS 2.2a'],
  ['2.2 a', '2.2a', 'OS 2.2a'],
  ['OS 3.0.1', '3.0.1', 'OS 3.0.1'],
  ['Zeekr OS 3.0.4', '3.0.4', 'OS 3.0.4'],
  ['zeekr 3.0.4', '3.0.4', 'OS 3.0.4'],
  ['v3.0.4', '3.0.4', 'OS 3.0.4'],
  ['OS v3.0.4', '3.0.4', 'OS 3.0.4'],
  ['3.0.4', '3.0.4', 'OS 3.0.4'],
  ['  3.0.4  ', '3.0.4', 'OS 3.0.4'],
  ['3.0.3.4', '3.0.3.4', 'OS 3.0.3.4'],
  ['1.05', '1.05', 'OS 1.05'],
  ['OS   3.0.5', '3.0.5', 'OS 3.0.5'],
  ['3.0.4-tr', null, null],
  ['3.0.4 (EU)', null, null],
  ['Zeekr OS 3.0.4 (EU)', null, null],
  ['3.0.4.1.2', null, null],
  ['3 . 0', null, null],
  ['abc', null, null],
  ['', null, null],
  ['OS', null, null],
  ['3.0.4ab', null, null],
  ['1234.1', null, null],
  ['OS 3.0.5; drop table', null, null],
];
for (const [ind, noegle, visning] of CASES) {
  const r = tolkVersion(ind);
  t(`tolk "${ind}"`, r ? [r.noegle, r.visning] : null, noegle ? [noegle, visning] : null);
}
t('tolk null', tolkVersion(null), null);
t('tolk for lang', tolkVersion('OS 3.0.5 ' + 'x'.repeat(40)), null);
t('OS 5 = OTA 5', tolkVersion('OS 5').noegle, tolkVersion('OTA 5').noegle);

// 2) Sortering, nyeste først
const sorteret = ['3.0.9', '3.0.10', '2.2', '2.2a', '2.2b', '3.0', '5', '1.05', '1.5'].sort(sammenlignNoegle);
t('sortering', sorteret, ['5', '3.0.10', '3.0.9', '3.0', '2.2b', '2.2a', '2.2', '1.05', '1.5']); // 1.05 og 1.5 sorteres ens (tal for tal), men er to versioner
t('3.0 = 3.0.0', sammenlignNoegle('3.0', '3.0.0'), 0);
t('ukendt sidst', ['x', '1.0'].sort(sammenlignNoegle), ['1.0', 'x']);

// 3) Værkstedets lister
const r = (issueId, modelId, noegle, stadig, rettet, lagtInd = true) => ({
  issueId, titel: `Fejl ${issueId}`, modelId, modelNavn: modelId === 'm1' ? 'Zeekr 7GT' : 'Zeekr 001',
  noegle, visning: `OS ${noegle}`, stadig, rettet, lagtInd,
});
const l = bygOtaSvarLister([
  r('a', 'm1', '3.0.5', 0, 3),        // mange rettet (3 > 0)
  r('b', 'm1', '3.0.5', 3, 3),        // lige -> ikke rettet; stadig >= 2 -> stadig der
  r('c', 'm1', '3.0.4', 0, 9),        // gammel version ...
  r('c', 'm1', '3.0.5', 1, 0),        // ... nyeste tæller: 1 stadig -> ingen liste
  r('d', 'm1', '3.0.5', 2, 0),        // stadig der
  r('e', 'm1', '3.0.5', 1, 2),        // under begge tærskler
  r('f', 'm1', '3.0.6', 0, 4, false), // skrevet version, ikke lagt ind -> KUN ikke lagt ind
  r('g', 'm1', '3.0.6', 1, 0, false), // samme ukendte version på en anden melding
  r('a', 'm2', '1.5', 5, 0),          // samme melding, anden model -> stadig der
  r('h', 'm1', '3.0.10', 2, 0),       // 3.0.10 er nyere end 3.0.9
  r('h', 'm1', '3.0.9', 0, 5),
  r('i', 'm1', '3.0.5', 2, 0),        // live-fund 1-12: rigtig OTA med 2 stadig ...
  r('i', 'm1', '3.0.7', 1, 0, false), // ... må ikke skubbes ud af en nyere selvskrevet
]);
t('mange rettet', l.mangeRettet.map((p) => p.issueId + p.visning), ['aOS 3.0.5']);
t('stadig der', l.stadigDer.map((p) => p.issueId + p.modelNavn), ['aZeekr 001', 'bZeekr 7GT', 'dZeekr 7GT', 'hZeekr 7GT', 'iZeekr 7GT']);
t('ikke lagt ind', l.ikkeLagtInd.map((u) => [u.modelNavn, u.visning, u.svar, u.meldinger, u.modelId, u.noegle]), [
  ['Zeekr 7GT', 'OS 3.0.7', 1, 1, 'm1', '3.0.7'],
  ['Zeekr 7GT', 'OS 3.0.6', 5, 2, 'm1', '3.0.6'],
]);
t('antal', antalIOtaLister(l), 8);
t('tom', bygOtaSvarLister([]), { mangeRettet: [], stadigDer: [], ikkeLagtInd: [] });

// 4) SQL-paritet: samme cases gennem public.ota_version_noegle/visning
const pg = process.argv[3];
if (pg) {
  for (const [ind] of CASES) {
    const ud = execFileSync('psql', [pg, '-At', '-c',
      `select coalesce(public.ota_version_noegle($$${ind}$$),'NULL') || '|' || coalesce(public.ota_version_visning($$${ind}$$),'NULL')`,
    ]).toString().trim();
    const js = tolkVersion(ind);
    t(`sql "${ind}"`, ud, js ? `${js.noegle}|${js.visning}` : 'NULL|NULL');
  }
}

console.log(`${ok}/${ok + fejl}`);
process.exit(fejl ? 1 : 0);
