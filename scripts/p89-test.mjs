// P89: test af tallene for slettede konti (lib/forladt-kerne.ts).
// Kør: npx esbuild lib/forladt-kerne.ts --format=esm --outdir=/tmp/p89
//      node scripts/p89-test.mjs /tmp/p89
const dir = process.argv[2];
const { beregnSlettede, isoUge, mandag, erSlettetMail, brugereUdenSlettede } = await import(
  `${dir}/forladt-kerne.js`
);

let ok = 0, fejl = 0;
const t = (navn, fik, vent) => {
  const a = JSON.stringify(fik), b = JSON.stringify(vent);
  if (a === b) ok++; else { fejl++; console.log(`FEJL ${navn}: fik ${a} ventede ${b}`); }
};

// ISO-uger
t('uge 5-12-2026', isoUge('2026-12-05'), { aar: 2026, uge: 49 });
t('uge mandag 30-11', isoUge('2026-11-30'), { aar: 2026, uge: 49 });
t('uge søndag 29-11', isoUge('2026-11-29'), { aar: 2026, uge: 48 });
t('uge 1-1-2027 (fredag) = 2026-U53', isoUge('2027-01-01'), { aar: 2026, uge: 53 });
t('uge 4-1-2027 = 2027-U1', isoUge('2027-01-04'), { aar: 2027, uge: 1 });
t('uge 29-12-2025 = 2026-U1', isoUge('2025-12-29'), { aar: 2026, uge: 1 });
t('mandag af søndag', mandag('2026-12-06'), '2026-11-30');
t('mandag af mandag', mandag('2026-11-30'), '2026-11-30');

// "nu" = 5-12-2026 kl. 11.30 dansk tid
const NU = new Date('2026-12-05T10:30:00Z');
const r = (handling, maal_id, created_at) => ({ handling, maal_id, created_at });

const tom = beregnSlettede([], NU);
t('tom: i alt 0', tom.iAlt, { selv: 0, stab: 0, ubekraeftet: 0 });
t('tom: én uge (denne)', tom.uger.map((u) => u.noegle), ['2026-U49']);
t('tom: én måned (denne)', tom.maaneder.map((m) => m.noegle), ['2026-12']);

const R = [
  r('anonymiser', 'a1', '2026-11-24T10:00:00Z'),          // stab, uge 48, nov
  r('forlad_garagen', 'f1', '2026-11-30T13:50:00Z'),      // selv, uge 49
  r('forlad_garagen', 'f2', '2026-11-29T23:30:00Z'),      // = 30-11 00.30 dansk: uge 49
  r('forlad_garagen', 'f3', '2026-11-29T22:30:00Z'),      // = 29-11 23.30 dansk: uge 48
  r('anonymiser', 'f1', '2026-12-01T10:00:00Z'),          // samme konto som f1: tæller ikke igen
  r('slet_ubekraeftet', 'u1', '2026-12-04T11:00:00Z'),    // ubekræftet (knap)
  r('auto_slet_ubekraeftet', 'u2', '2026-12-04T11:30:00Z'), // ubekræftet (auto)
  r('auto_slet_ubekraeftet', null, '2026-12-04T11:40:00Z'), // uden id: tæller
  r('ban', 'x', '2026-12-02T10:00:00Z'),                  // anden handling: ignoreres
  r('anonymiser', 'gammel', '2026-10-31T23:30:00Z'),       // = 1-11 00.30 dansk -> nov, > 30 dage
];
const s = beregnSlettede(R, NU);
t('i alt', s.iAlt, { selv: 3, stab: 2, ubekraeftet: 3 });
t('sidste 30 dage (fra 6-11)', s.sidste30, { selv: 3, stab: 1, ubekraeftet: 3 });
t('uger fra første (uge 44) og nyeste først, højst 8',
  s.uger.map((u) => u.noegle),
  ['2026-U49', '2026-U48', '2026-U47', '2026-U46', '2026-U45', '2026-U44']);
const u49 = s.uger[0];
t('uge 49 tal', [u49.selv, u49.stab, u49.ubekraeftet], [2, 0, 3]);
t('uge 49 fra/til', [u49.fra, u49.til], ['2026-11-30', '2026-12-06']);
const u48 = s.uger[1];
t('uge 48 tal', [u48.selv, u48.stab, u48.ubekraeftet], [1, 1, 0]);
t('måneder', s.maaneder.map((m) => m.noegle), ['2026-12', '2026-11']);
t('dec tal', [s.maaneder[0].selv, s.maaneder[0].stab, s.maaneder[0].ubekraeftet], [0, 0, 3]);
t('nov tal (30-11 + gammel 1-11 dansk)', [s.maaneder[1].selv, s.maaneder[1].stab, s.maaneder[1].ubekraeftet], [3, 2, 0]);
t('sum uger+før = i alt', s.uger.reduce((a, u) => a + u.selv + u.stab + u.ubekraeftet, 0), 8);

// Loft: hændelse for et år siden -> 8 uger og 12 måneder
const l = beregnSlettede([r('forlad_garagen', 'z', '2025-11-01T10:00:00Z')], NU);
t('loft uger', l.uger.length, 8);
t('loft måneder', l.maaneder.length, 12);
t('loft sidste måned', l.maaneder[11].noegle, '2026-01');
t('loft i alt tæller stadig', l.iAlt.selv, 1);

// Årsskifte: nu = 3-1-2027, hændelse 28-12-2026
const aa = beregnSlettede([r('forlad_garagen', 'y', '2026-12-28T10:00:00Z')], new Date('2027-01-03T10:00:00Z'));
t('årsskifte uger', aa.uger.map((u) => u.noegle), ['2026-U53']);
t('årsskifte måneder', aa.maaneder.map((m) => m.noegle), ['2027-01', '2026-12']);

// Brugere i alt
t('slettet mail', erSlettetMail('anonym-1@slettet.invalid'), true);
t('slettet mail store bogstaver', erSlettetMail('Anonym-1@Slettet.Invalid'), true);
t('rigtig mail', erSlettetMail('a@b.dk'), false);
t('tom mail', erSlettetMail(null), false);
t('brugere uden slettede', brugereUdenSlettede(130, 4), 126);
t('aldrig negativ', brugereUdenSlettede(2, 5), 0);

console.log(`p89-test: ${ok}/${ok + fejl}`);
if (fejl) process.exit(1);
