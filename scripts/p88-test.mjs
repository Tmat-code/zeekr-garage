// P88: datoen under versionsfeltet (ikke i listen). Kør:
//   npx esbuild lib/i18n/format.ts --bundle --format=esm --outfile=/tmp/p88/format.js --alias:@=.
//   npx esbuild lib/i18n/index.ts --bundle --format=esm --outfile=/tmp/p88/i18n.js --alias:@=.
//   node scripts/p88-test.mjs /tmp/p88
const dir = process.argv[2];
const { otaDato } = await import(`${dir}/format.js`);
const { ordbog } = await import(`${dir}/i18n.js`);
let ok = 0, fejl = 0;
const t = (navn, faa, vil) => {
  if (faa === vil) ok++;
  else { fejl++; console.log(`FEJL ${navn}: fik "${faa}", ville have "${vil}"`); }
};
const forventet = {
  da: ['Udgivet 22. aug. 2026', 'Udgivet sep. 2026', 'Udgivet Q1 2026'],
  sv: ['Släppt 22 aug. 2026', 'Släppt sep. 2026', 'Släppt Q1 2026'],
  en: ['Released 22 Aug 2026', 'Released Sept 2026', 'Released Q1 2026'],
  nb: ['Utgitt 22. aug. 2026', 'Utgitt sep. 2026', 'Utgitt Q1 2026'],
};
for (const [sp, [dag, mdr, kv]] of Object.entries(forventet)) {
  const u = ordbog(sp).meld.softwareUdgivet;
  t(`${sp} dag`, u(otaDato('2026-08-22', 'dag', sp)), dag);
  t(`${sp} maaned`, u(otaDato('2026-09-01', 'maaned', sp)), mdr);
  t(`${sp} kvartal`, u(otaDato('2026-01-01', 'kvartal', sp)), kv);
}
console.log(`p88: ${ok}/${ok + fejl}`);
process.exit(fejl ? 1 : 0);
