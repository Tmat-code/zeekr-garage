// P66d: test af valget af seneste OTA på forsiden.
// Kør: npx esbuild lib/forside-ota.ts --format=esm --outdir=/tmp/p66d
//      node scripts/p66d-test.mjs /tmp/p66d
const dir = process.argv[2];
const { vaelgForsideOta } = await import(`${dir}/forside-ota.js`);

let ok = 0, fejl = 0;
const t = (navn, fik, vent) => {
  const a = JSON.stringify(fik), b = JSON.stringify(vent);
  if (a === b) ok++; else { fejl++; console.log(`FEJL ${navn}: fik ${a} ventede ${b}`); }
};

const NU = new Date('2026-12-02T09:00:00Z');
const g7gt = { slug: 'zeekr-7gt', name: 'Zeekr 7GT', opdateringer: [
  { id: 'a', version: 'OS 3.0.4', releasedAt: '2026-11-18', createdAt: '2026-11-18T10:00:00+00:00' },
  { id: 'o', version: 'OS 3.0.1', releasedAt: '2026-09-01', createdAt: '2026-09-01T10:00:00+00:00' },
] };
const g7x = { slug: 'zeekr-7x', name: 'Zeekr 7X', opdateringer: [
  { id: 'b', version: 'OS 2.2', releasedAt: '2026-07-30', createdAt: '2026-11-20T10:00:00+00:00' },
] };
const gX = { slug: 'zeekr-x', name: 'Zeekr X', opdateringer: [] };
const G = [g7x, g7gt, gX];

const m = (type, status, created_at, ...slugs) => ({ type, status, created_at, models: slugs.map((slug) => ({ slug })) });
const M = [
  m('fejl', 'ny', '2026-11-10T08:00:00Z', 'zeekr-7gt'),             // før -> tæller
  m('fejl', 'sendt_til_zeekr', '2026-10-01T08:00:00Z', 'zeekr-7gt', 'zeekr-7x'), // før -> tæller
  m('fejl', 'bekraeftet', '2026-11-25T08:00:00Z', 'zeekr-7gt'),     // efter -> ikke
  m('fejl', 'loest_i_ota', '2026-11-01T08:00:00Z', 'zeekr-7gt'),    // lukket -> ikke
  m('oenske', 'ny', '2026-11-01T08:00:00Z', 'zeekr-7gt'),           // ønske -> ikke
  m('fejl', 'ny', '2026-11-01T08:00:00Z', 'zeekr-7x'),              // anden model -> ikke
  // samme dag som OTA'en, men lagt ind FØR OTA'en blev lagt ind -> tæller (P63-reglen)
  m('fejl', 'ny', '2026-11-18T08:00:00Z', 'zeekr-7gt'),
  // samme dag, efter OTA'en blev lagt ind -> ikke
  m('fejl', 'ny', '2026-11-18T12:00:00Z', 'zeekr-7gt'),
];

const en = (r) => (r.length === 1 ? r[0] : { flere: r.length });

// 1) logget ud: én linje, nyeste på tværs = 7GT OS 3.0.4 (7X's 2.2 er udgivet tidligere)
const r1 = vaelgForsideOta(G, M, null, NU);
t('ud antal linjer', r1.length, 1);
t('ud id', r1[0]?.id, 'a');
t('ud version', r1[0]?.version, 'OS 3.0.4');
t('ud modeller', r1[0]?.modeller, [{ slug: 'zeekr-7gt', name: 'Zeekr 7GT' }]);
t('ud tal', r1[0]?.aabne, 3);

// 2) 7X-ejer: OS 2.2 er fra 30-7 -> over 60 dage -> intet (ingen udfyldning)
t('7X-ejer gammel', vaelgForsideOta(G, M, ['zeekr-7x'], NU), []);

// 3) 7GT + 7X-ejer, kun 7GT frisk -> én linje (7GT)
t('to biler, én frisk', vaelgForsideOta(G, M, ['zeekr-7x', 'zeekr-7gt'], NU).map((x) => x.version), ['OS 3.0.4']);

// 4) ejer af model uden OTA -> intet
t('X-ejer', vaelgForsideOta(G, M, ['zeekr-x'], NU), []);

// 5) tom liste ([]) = som logget ud
t('tom liste', en(vaelgForsideOta(G, M, [], NU)).version, 'OS 3.0.4');

// 6) 60-dages-grænsen: 18-11 + 60 dage = 17-1-2027 vises, 18-1 ikke
t('dag 60', en(vaelgForsideOta(G, M, null, new Date('2027-01-17T22:30:00Z'))).version, 'OS 3.0.4'); // 23.30 dansk tid
t('dag 61', vaelgForsideOta(G, M, null, new Date('2027-01-17T23:30:00Z')), []); // 00.30 dansk tid 18-1

// 7) én OTA på to modeller -> én linje med begge, tal over begge
const fælles = { id: 'f', version: 'OS 9.9', releasedAt: '2026-12-01', createdAt: '2026-12-01T09:00:00+00:00' };
const G2 = [{ ...g7x, opdateringer: [fælles] }, { ...g7gt, opdateringer: [fælles] }];
const r7 = vaelgForsideOta(G2, M, null, NU);
t('fælles linjer', r7.length, 1);
t('fælles modeller', r7[0]?.modeller.map((x) => x.slug), ['zeekr-7x', 'zeekr-7gt']);
t('fælles tal', r7[0]?.aabne, 6);
t('fælles 7GT-ejer', en(vaelgForsideOta(G2, M, ['zeekr-7gt'], NU)).modeller.map((x) => x.slug), ['zeekr-7gt']);
t('fælles ejer af begge = én linje', vaelgForsideOta(G2, M, ['zeekr-7gt', 'zeekr-7x'], NU).length, 1);

// 8) samme udgivelsesdato -> sidst lagt ind vinder
const s1 = { id: 's1', version: 'OS 1', releasedAt: '2026-11-30', createdAt: '2026-11-30T08:00:00+00:00' };
const s2 = { id: 's2', version: 'OS 2', releasedAt: '2026-11-30', createdAt: '2026-11-30T09:00:00+00:00' };
t('tie', en(vaelgForsideOta([{ ...g7gt, opdateringer: [s1, s2] }], [], null, NU)).version, 'OS 2');

// 9) ingen OTA'er
t('ingen', vaelgForsideOta([], M, null, NU), []);

// 10) Torben 2-12: ejer af 7GT + 7X, begge med hver sin friske OTA -> to linjer, nyeste først
const x7ny = { id: 'x', version: 'OS 2.3', releasedAt: '2026-11-25', createdAt: '2026-11-25T09:00:00+00:00' };
const G3 = [{ ...g7x, opdateringer: [x7ny, ...g7x.opdateringer] }, g7gt, gX];
const r10 = vaelgForsideOta(G3, M, ['zeekr-7gt', 'zeekr-7x'], NU);
t('to friske = to linjer', r10.map((x) => [x.version, x.modeller.map((m) => m.slug)]), [
  ['OS 2.3', ['zeekr-7x']],
  ['OS 3.0.4', ['zeekr-7gt']],
]);
t('to friske tal', r10.map((x) => x.aabne), [2, 3]); // 7X: ny 1-11 + sendt 1-10
// logget ud ser stadig kun én (den nyeste = 7X OS 2.3)
t('to friske, logget ud', vaelgForsideOta(G3, M, null, NU).map((x) => x.version), ['OS 2.3']);

console.log(`p66d-test: ${ok} ok, ${fejl} fejl`);
if (fejl) process.exit(1);
