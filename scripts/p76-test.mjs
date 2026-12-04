// P76: test af vækst-tælleren (lib/vaekst-kerne.ts).
// Kør: npx esbuild lib/vaekst-kerne.ts --format=esm --outdir=/tmp/p76
//      node scripts/p76-test.mjs /tmp/p76
const dir = process.argv[2];
const { beregnVaekst, kurveSti, taeller } = await import(`${dir}/vaekst-kerne.js`);

let ok = 0, fejl = 0;
const t = (navn, fik, vent) => {
  const a = JSON.stringify(fik), b = JSON.stringify(vent);
  if (a === b) ok++; else { fejl++; console.log(`FEJL ${navn}: fik ${a} ventede ${b}`); }
};

// "nu" = 4-12-2026 kl. 12.00 dansk tid
const NU = new Date('2026-12-04T11:00:00Z');
const k = (email, conf) => ({ email, email_confirmed_at: conf });

t('ubekræftet tæller ikke', taeller(k('a@b.dk', null)), false);
t('slettet tæller ikke', taeller(k('anonym-1@slettet.invalid', '2026-11-01T10:00:00Z')), false);
t('bekræftet tæller', taeller(k('a@b.dk', '2026-11-01T10:00:00Z')), true);
t('tom mail men bekræftet tæller', taeller(k(null, '2026-11-01T10:00:00Z')), true);

const K = [
  k('gammel@x.dk', '2026-09-01T10:00:00Z'),         // før vinduet
  k('a@x.dk', '2026-11-20T10:00:00Z'),               // i kurven, ikke ny
  k('b@x.dk', '2026-11-27T22:30:00Z'),               // = 27-11 23.30 dansk: IKKE ny (7 dage = 28-11..4-12)
  k('c@x.dk', '2026-11-27T23:30:00Z'),               // = 28-11 00.30 dansk: ny
  k('d@x.dk', '2026-12-04T10:00:00Z'),               // i dag: ny
  k('e@x.dk', null),                                 // ubekræftet
  k('anonym-9@slettet.invalid', '2026-12-03T10:00:00Z'), // forladt
];
const v = beregnVaekst(K, NU);
t('i alt', v.ialt, 5);
t('nye 7 dage (dansk dato-kant)', v.nye, 2);
t('kurve 30 punkter (første medlem > 30 dage)', v.kurve.length, 30);
t('ikke fraStart', v.fraStart, false);
t('kurve sidste = i alt', v.kurve[29], 5);
t('kurve første (5-11) = kun den gamle', v.kurve[0], 1);
t('kurve 27-11 (indeks 22)', v.kurve[22], 3);
t('kurve 28-11 (indeks 23)', v.kurve[23], 4);
t('kurve går aldrig ned', v.kurve.every((x, i) => i === 0 || x >= v.kurve[i - 1]), true);

// første medlem 20-11 -> kurve fra 20-11 til 4-12 = 15 punkter, "siden start"
const K2 = [k('t@x.dk', '2026-11-20T10:00:00Z'), k('u@x.dk', '2026-12-02T10:00:00Z'), k('v@x.dk', '2026-12-04T08:00:00Z')];
const v2 = beregnVaekst(K2, NU);
t('fra start: 15 punkter', v2.kurve.length, 15);
t('fra start: flag', v2.fraStart, true);
t('fra start: første punkt = 1', v2.kurve[0], 1);
t('fra start: kurve', v2.kurve, [1,1,1,1,1,1,1,1,1,1,1,1,2,2,3]);
// første medlem i går -> mindst 7 punkter
const v3 = beregnVaekst([k('w@x.dk', '2026-12-03T10:00:00Z')], NU);
t('min 7 punkter', v3.kurve.length, 7);
t('min 7: start 0', v3.kurve, [0,0,0,0,0,1,1]);
t('min 7: fraStart', v3.fraStart, true);
// præcis 30 dage (5-11) -> 30 punkter, fraStart
const v4 = beregnVaekst([k('z@x.dk', '2026-11-05T10:00:00Z')], NU);
t('30 dage: 30 punkter + fraStart', [v4.kurve.length, v4.fraStart], [30, true]);
const tom = beregnVaekst([], NU);
t('tom: 0 / 0', [tom.ialt, tom.nye], [0, 0]);
t('tom: flad kurve', tom.kurve.every((x) => x === 0), true);
t('tom: 7 punkter', tom.kurve.length, 7);

const s = kurveSti([0, 10], 260, 64);
t('sti start i bunden', s.linje.startsWith('M0 64'), true);
t('sti slut i x=260', s.linje.endsWith(' L260 4.7'), true);
t('flade lukket', s.flade.endsWith('L260 64 L0 64 Z'), true);
t('sti af tom', kurveSti([]).linje, '');
t('flad 0-kurve giver ikke NaN', kurveSti([0, 0, 0]).linje.includes('NaN'), false);

console.log(`p76: ${ok}/${ok + fejl}`);
if (fejl) process.exit(1);
