// P83: test af /fra-bugherrer-helperne (lib/fra-bugherrer.ts) + garagens cutover-dato
// (lib/cutover.ts).
// Kør: npx esbuild lib/fra-bugherrer.ts lib/cutover.ts --format=esm --outdir=/tmp/p83
//      node scripts/p83-test.mjs /tmp/p83
const dir = process.argv[2];
const { bugherrerId, fraBugherrerMaal } = await import(`${dir}/fra-bugherrer.js`);
const { CUTOVER, efterCutover } = await import(`${dir}/cutover.js`);

let ok = 0, fejl = 0;
const t = (navn, fik, vent) => {
  const a = JSON.stringify(fik), b = JSON.stringify(vent);
  if (a === b) ok++; else { fejl++; console.log(`FEJL ${navn}: fik ${a} ventede ${b}`); }
};

t('id 1', bugherrerId('1'), 1);
t('id 42', bugherrerId('42'), 42);
t('stort id', bugherrerId('123456789'), 123456789);
t('for stort', bugherrerId('1234567890'), null);
t('0', bugherrerId('0'), null);
t('førende nul', bugherrerId('07'), null);
t('negativ', bugherrerId('-3'), null);
t('decimal', bugherrerId('1.5'), null);
t('tekst', bugherrerId('abc'), null);
t('sql', bugherrerId("1' or 1=1"), null);
t('tom', bugherrerId(''), null);
t('null', bugherrerId(null), null);

const u = '0b8f2c1e-1234-4abc-9def-0123456789ab';
t('fundet -> melding', fraBugherrerMaal(u), `/melding/${u}`);
t('ikke fundet -> feedback', fraBugherrerMaal(null), '/feedback');
t('tom -> feedback', fraBugherrerMaal(''), '/feedback');
t('skrald -> feedback', fraBugherrerMaal('../admin'), '/feedback');
t('open redirect -> feedback', fraBugherrerMaal('//evil.example'), '/feedback');

// Cutover: 1-1-2027 00.00 dansk tid = 2026-12-31T23:00:00Z.
t('cutover-tidspunkt', CUTOVER.toISOString(), '2026-12-31T23:00:00.000Z');
t('31-12 23.59 dansk tid: før', efterCutover(new Date('2026-12-31T22:59:59Z')), false);
t('1-1 00.00 dansk tid: efter', efterCutover(new Date('2026-12-31T23:00:00Z')), true);
t('i dag (4-12): før', efterCutover(new Date('2026-12-04T21:00:00Z')), false);
t('februar 2027: efter', efterCutover(new Date('2027-02-01T12:00:00Z')), true);

console.log(`${ok}/${ok + fejl} ok`);
if (fejl) process.exit(1);
