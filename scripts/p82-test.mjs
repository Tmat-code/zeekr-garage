// P82: test af modelforaenes ejer-tal (lib/forum-ejertal.ts).
// Kør: npx esbuild lib/forum-ejertal.ts --format=esm --outdir=/tmp/p82
//      node scripts/p82-test.mjs /tmp/p82
const dir = process.argv[2];
const { taelModelEjere } = await import(`${dir}/forum-ejertal.js`);

let ok = 0, fejl = 0;
const t = (navn, fik, vent) => {
  const a = JSON.stringify(fik), b = JSON.stringify(vent);
  if (a === b) ok++; else { fejl++; console.log(`FEJL ${navn}: fik ${a} ventede ${b}`); }
};

// A: medlem med 7X + 7GT. B: medlem med to 7GT. C: ubekræftet med 7X.
// D: slettet med 001 (ikke i medlemslisten). E: medlem uden bil.
const biler = [
  { owner_id: 'A', model_id: '7x' }, { owner_id: 'A', model_id: '7gt' },
  { owner_id: 'B', model_id: '7gt' }, { owner_id: 'B', model_id: '7gt' },
  { owner_id: 'C', model_id: '7x' },
  { owner_id: 'D', model_id: '001' },
  { owner_id: null, model_id: '7x' }, { owner_id: 'A', model_id: null },
];
const bekr = [{ model_id: '7x' }, { model_id: '7x' }, { model_id: '001' }, { model_id: null }];
const medl = new Set(['A', 'B', 'E']);

const r = taelModelEjere(biler, bekr, medl);
t('7X: kun medlem A', r['7x'], { ejere: 1, biler: 1, bekraeftelser: 2 });
t('7GT: A + B, B har 2 biler', r['7gt'], { ejere: 2, biler: 3, bekraeftelser: 0 });
t('001: slettet tæller ikke, stemmen bliver', r['001'], { ejere: 0, biler: 0, bekraeftelser: 1 });
t('ejer af 2 modeller tæller i begge', r['7x'].ejere + r['7gt'].ejere, 3);
t('ingen ukendte modeller', Object.keys(r).sort(), ['001', '7gt', '7x']);

const f = taelModelEjere(biler, bekr, null);
t('fallback (null): som før - 7X', f['7x'], { ejere: 2, biler: 3, bekraeftelser: 2 });
t('fallback (null): 001', f['001'], { ejere: 1, biler: 1, bekraeftelser: 1 });

t('tom medlemsliste: ingen ejere', taelModelEjere(biler, [], new Set())['7x'], undefined);
t('tomt input', taelModelEjere([], [], medl), {});

// Torbens tal 4-12 (blok 1+2): 7X 45, 7GT 79, 001 2, X 1 medlemmer.
const tal = { '7x': [45, 2], '7gt': [79, 5], '001': [2, 0], 'x': [1, 0] };
const B = [], M = new Set();
let n = 0;
for (const [mid, [m, u]] of Object.entries(tal)) {
  for (let i = 0; i < m; i++) { const id = `m${n++}`; M.add(id); B.push({ owner_id: id, model_id: mid }); }
  for (let i = 0; i < u; i++) B.push({ owner_id: `u${n++}`, model_id: mid });
}
const R = taelModelEjere(B, [], M);
t('Torbens tal: 7X', R['7x'].ejere, 45);
t('Torbens tal: 7GT', R['7gt'].ejere, 79);
t('Torbens tal: sum', Object.values(R).reduce((s, x) => s + x.ejere, 0), 127);

console.log(`p82: ${ok}/${ok + fejl}`);
process.exit(fejl ? 1 : 0);
