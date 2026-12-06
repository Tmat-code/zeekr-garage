// P63b: test af rapport-linjen "efter OTA".
// Kør: npx esbuild lib/ota-rapport-linje.ts --bundle --format=esm --outfile=/tmp/p63b-t/ota-rapport-linje.js --alias:@=.
//      node scripts/p63b-test.mjs /tmp/p63b-t
// (P94c: ota-rapport-linje importerer nu også zeekr-nej-kerne, derfor --bundle.)
import { readFileSync } from 'node:fs';
const dir = process.argv[2];
const { vaelgNyesteOtaLinjer, otaLinjeTekst, otaLinjerTekst, kortModelNavn } = await import(`${dir}/ota-rapport-linje.js`);

let ok = 0, fejl = 0;
const t = (navn, fik, vent) => {
  const a = JSON.stringify(fik), b = JSON.stringify(vent);
  if (a === b) ok++; else { fejl++; console.log(`FEJL ${navn}: fik ${a} ventede ${b}`); }
};

const r = (issueId, modelId, modelNavn, noegle, visning, stadig, rettet) =>
  ({ issueId, modelId, modelNavn, noegle, visning, stadig, rettet });

// 1) Modelnavn
t('kort 7GT', kortModelNavn('Zeekr 7GT'), '7GT');
t('kort 001', kortModelNavn('zeekr  001'), '001');
t('kort uden prefix', kortModelNavn('7X'), '7X');
t('kort kun Zeekr', kortModelNavn('Zeekr'), 'Zeekr');

// 2) Nyeste version pr. (melding, model)
const data = [
  r('A', 'gt', 'Zeekr 7GT', '3.0.4', 'OS 3.0.4', 9, 0),
  r('A', 'gt', 'Zeekr 7GT', '3.0.5', 'OS 3.0.5', 5, 2),
  r('A', 'gt', 'Zeekr 7GT', '3.0.10', 'OS 3.0.10', 1, 0),
  r('A', 'x', 'Zeekr 7X', '2.2', 'OS 2.2', 0, 3),
  r('A', 'x', 'Zeekr 7X', '2.2a', 'OS 2.2a', 1, 1),
  r('B', 'gt', 'Zeekr 7GT', '3.0.5', 'OS 3.0.5', 0, 0), // ingen svar -> ingen linje
  r('C', '001', 'Zeekr 001', '5', 'OTA 5', 2, 0),
];
const ud = vaelgNyesteOtaLinjer(data);
t('A: 3.0.10 > 3.0.5 og 2.2a > 2.2, sorteret efter model', ud.A,
  [{ model: '7GT', visning: 'OS 3.0.10', stadig: 1, rettet: 0 }, { model: '7X', visning: 'OS 2.2a', stadig: 1, rettet: 1 }]);
t('B: 0 svar giver ingen linje', ud.B, undefined);
t('C: OTA-præfiks', ud.C, [{ model: '001', visning: 'OTA 5', stadig: 2, rettet: 0 }]);
t('tom', vaelgNyesteOtaLinjer([]), {});
const omvendt = vaelgNyesteOtaLinjer([...data].reverse());
t('rækkefølge i input er ligegyldig', [omvendt.A, omvendt.B, omvendt.C], [ud.A, ud.B, ud.C]);

// 3) Teksten på tre sprog (afklaret med Torben 1-12)
const l = { model: '7GT', visning: 'OS 3.0.5', stadig: 5, rettet: 2 };
t('da', otaLinjeTekst(l, 'da'), 'Efter OS 3.0.5 (7GT): stadig til stede hos 5, rettet hos 2');
t('sv', otaLinjeTekst(l, 'sv'), 'Efter OS 3.0.5 (7GT): kvarstår hos 5, åtgärdat hos 2');
t('en', otaLinjeTekst(l, 'en'), 'After OS 3.0.5 (7GT): still present for 5, fixed for 2');
t('ingen linjer', otaLinjerTekst(undefined, 'da'), []);
t('to linjer', otaLinjerTekst(ud.A, 'en').length, 2);
for (const s of ['da', 'sv', 'en']) {
  t(`ingen lange tankestreger (${s})`, /[\u2013\u2014]/.test(otaLinjeTekst(l, s)), false);
}

// 4) CSV-kolonnerne: "Efter OTA" står efter Status på alle tre sprog, og
//    Billeder er stadig sidst (den skæres af, når billeder er fravalgt).
const i18n = readFileSync(new URL('../lib/rapport-i18n.ts', import.meta.url), 'utf8');
for (const [navn, kol] of [['da', "'Status', 'Efter OTA', 'Beskrivelse'"], ['en', "'Status', 'After OTA', 'Description'"], ['sv', "'Status', 'Efter OTA', 'Beskrivning'"]]) {
  t(`csv-kolonne ${navn}`, i18n.includes(kol), true);
}
const csvRoute = readFileSync(new URL('../app/api/admin/rapport/csv/route.ts', import.meta.url), 'utf8');
t('csv: OTA-feltet ligger lige efter status', /oversaetStatus\(f\.status, sprog\),\s*otaLinjerTekst/.test(csvRoute), true);

// 5) SQL: rapport_ota_svar tager kun versioner fra OTA-siden
const sql = readFileSync(new URL('../supabase/migrations/20261201170000_p63b_ota_rapport.sql', import.meta.url), 'utf8');
t('sql: kun moderator', sql.includes("if not public.er_moderator() then raise exception 'Kun moderator/admin.'"), true);
t('sql: kun lagt ind', /where s\.issue_id = any\(p_issue_ids\)\s*and exists \(select 1 from public\.software_updates/.test(sql), true);

console.log(`p63b-test: ${ok}/${ok + fejl}`);
process.exit(fejl ? 1 : 0);
