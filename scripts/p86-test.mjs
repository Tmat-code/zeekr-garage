// P86: test af softwareversion-dropdownens hjælpere + dato-præcision.
// Kør: npx esbuild lib/ota-version.ts lib/meld-version.ts --format=esm --outdir=/tmp/p86 --alias:@/lib=./lib
//      (format.ts bundles: npx esbuild lib/i18n/format.ts --bundle --format=esm --outfile=/tmp/p86/format.js --alias:@=.)
//      node scripts/p86-test.mjs /tmp/p86 [psql-forbindelse til SQL-paritet, valgfri]
import { execFileSync } from 'node:child_process';
const dir = process.argv[2];
const { tolkVersion } = await import(`${dir}/ota-version.js`);
const mv = await import(`${dir}/meld-version.js`);
const { otaDato } = await import(`${dir}/format.js`);

let ok = 0, fejl = 0;
const t = (navn, fik, vent) => {
  const a = JSON.stringify(fik), b = JSON.stringify(vent);
  if (a === b) ok++; else { fejl++; console.log(`FEJL ${navn}: fik ${a} ventede ${b}`); }
};

// 1) Grænsen for "sidste ca. 12 måneder"
t('grænse 5-12-2026', mv.versionsGraense(new Date('2026-12-05T10:00:00Z')), '2025-12-01');
t('grænse 1-1-2027 00.30 dansk', mv.versionsGraense(new Date('2026-12-31T23:30:00Z')), '2026-01-01');
t('grænse 31-12 22.00 UTC', mv.versionsGraense(new Date('2026-12-31T22:59:00Z')), '2025-12-01');
t('grænse januar', mv.versionsGraense(new Date('2027-01-15T12:00:00Z')), '2026-01-01');
t('grænse marts', mv.versionsGraense(new Date('2026-03-31T12:00:00Z')), '2025-03-01');

// 2) Sortering nyeste først (dato, så version)
const L = [
  { visning: 'OS 2.1', noegle: '2.1', dato: '2026-01-01', praecision: 'maaned' },
  { visning: 'OS 2.2a', noegle: '2.2a', dato: '2026-08-22', praecision: 'dag' },
  { visning: 'OS 2.2', noegle: '2.2', dato: '2026-07-30', praecision: 'dag' },
  { visning: 'OS 2.1.2', noegle: '2.1.2', dato: '2026-04-01', praecision: 'maaned' },
  { visning: 'OS 2.1.1', noegle: '2.1.1', dato: '2026-04-01', praecision: 'maaned' },
];
t('sortering', mv.sorterMeldVersioner(L).map((x) => x.visning), ['OS 2.2a', 'OS 2.2', 'OS 2.1.2', 'OS 2.1.1', 'OS 2.1']);
t('sortering rører ikke input', L[0].visning, 'OS 2.1');

// 3) Samlet tekst på meldingen
t('én model', mv.samletVersion([{ navn: 'Zeekr 7GT', visning: 'OS 3.0.4' }]), 'OS 3.0.4');
t('to modeller', mv.samletVersion([{ navn: 'Zeekr 7GT', visning: 'OS 3.0.4' }, { navn: 'Zeekr 7X', visning: 'OS 2.3' }]), '7GT OS 3.0.4 · 7X OS 2.3');
t('ønske, en uden', mv.samletVersion([{ navn: 'Zeekr 7GT', visning: null }, { navn: 'Zeekr X', visning: 'OS 1.5' }]), 'X OS 1.5');
t('ingen versioner', mv.samletVersion([{ navn: 'Zeekr 7GT', visning: null }]), null);
t('ingen modeller', mv.samletVersion([]), null);
t('001 Sport', mv.samletVersion([{ navn: 'Zeekr 001 Sport Edition', visning: 'OTA 5' }, { navn: 'Zeekr 001', visning: 'OTA 5' }]), '001 Sport Edition OTA 5 · 001 OTA 5');
t('kort navn', mv.kortModelNavn('Zeekr 9X'), '9X');

// 4) Dato efter præcision, alle sprog
t('dag da', otaDato('2026-11-18', 'dag', 'da'), '18. nov. 2026');
t('kvartal da', otaDato('2026-01-01', 'kvartal', 'da'), 'Q1 2026');
t('kvartal sep', otaDato('2026-09-01', 'kvartal', 'sv'), 'Q3 2026');
t('kvartal dec', otaDato('2025-12-01', 'kvartal', 'en'), 'Q4 2025');
for (const [sp, vent] of [['da', /sep/], ['sv', /sep/], ['en', /Sep/], ['nb', /sep/]]) {
  const v = otaDato('2026-09-01', 'maaned', sp);
  t(`måned ${sp} (${v})`, vent.test(v) && v.includes('2026') && !/\b1\b/.test(v.replace('2026', '')), true);
}
t('ugyldig dato', otaDato('xx', 'maaned', 'da'), 'xx');
t('standard = dag', otaDato('2026-07-30', undefined, 'da'), '30. jul. 2026');

// 5) Det formularen gemmer, er altid reglens visning (= DB-tjekket)
for (const raa of ['os 3.0.5', 'Zeekr OS 2.3', 'ota5', '2.2A', 'v1.4.2']) {
  const v = tolkVersion(raa).visning;
  t(`gemmes kanonisk: ${raa}`, tolkVersion(v).visning, v);
}

// 6) SQL-paritet: DB-tjekket issue_models_version_regel godtager præcis det
//    formularen gemmer og afviser alt andet
const pg = process.argv[3];
if (pg) {
  const q = (sql) => execFileSync('psql', [pg, '-Atqc', sql]).toString().trim();
  for (const raa of ['os 3.0.5', 'Zeekr OS 2.3', 'ota5', '2.2A', 'v1.4.2', '3.0.4']) {
    const v = tolkVersion(raa).visning;
    t(`SQL godtager ${v}`, q(`select '${v}' = coalesce(public.ota_version_visning('${v}'), '#')`), 't');
  }
  for (const v of ['3.0.4', 'os 3.0.4', 'nyeste', 'OS 3.0.4 (EU)', '']) {
    t(`SQL afviser '${v}'`, q(`select '${v}' = coalesce(public.ota_version_visning('${v}'), '#')`), 'f');
  }
}

console.log(`p86-test: ${ok}/${ok + fejl}`);
process.exit(fejl ? 1 : 0);
