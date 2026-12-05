// P85: klokke-tekster for meldinger (da/sv/en/nb) + "Slå fra"-linjen + SQL-fallback.
// Kør (fra repo-roden):
//   printf "export * from './lib/notif-tekst';\nexport { ORDBOGER } from './lib/i18n';\n" > p85-indgang.ts
//   npx esbuild p85-indgang.ts --bundle --format=esm --outfile=/tmp/p85/p85.js && rm p85-indgang.ts
//   node scripts/p85-test.mjs /tmp/p85
import fs from 'node:fs';

const dir = process.argv[2];
const { notifTekst, ORDBOGER } = await import(`${dir}/p85.js`);

let ok = 0, fejl = 0;
const t = (navn, betingelse, info = '') => {
  if (betingelse) ok++; else { fejl++; console.log(`FEJL ${navn} ${info}`); }
};

const T = 'Bagklap åbner ikke';
const r = (sp, type, params) => notifTekst({ type, tekst: 'FALLBACK', params }, ORDBOGER[sp].notif.tekster);

// Mockuppens tekster ordret (godkendt af Torben 5-12).
const forvent = {
  da: [`Mette kommenterede din melding "${T}"`, `Mette kommenterede "${T}"`,
       `"${T}" har fået ny status: Sendt til Zeekr`, `Der er markeret en løsning på "${T}"`],
  sv: [`Mette kommenterade din rapport "${T}"`, `Mette kommenterade "${T}"`,
       `"${T}" har fått ny status: Skickad till Zeekr`, `En lösning har markerats på "${T}"`],
  en: [`Mette commented on your report "${T}"`, `Mette commented on "${T}"`,
       `"${T}" has a new status: Sent to Zeekr`, `A solution was marked on "${T}"`],
  nb: [`Mette kommenterte meldingen din "${T}"`, `Mette kommenterte "${T}"`,
       `"${T}" har fått ny status: Sendt til Zeekr`, `Det er markert en løsning på "${T}"`],
};
const knapper = {
  da: ['Du får besked om denne melding', 'Du får ikke besked om denne melding', 'Du får besked om denne tråd', 'Du får ikke besked om denne tråd', 'Slå fra', 'Slå til'],
  sv: ['Du får notiser om den här rapporten', 'Du får inga notiser om den här rapporten', 'Du får notiser om den här tråden', 'Du får inga notiser om den här tråden', 'Stäng av', 'Slå på'],
  en: ['You get notifications about this report', "You don't get notifications about this report", 'You get notifications about this thread', "You don't get notifications about this thread", 'Turn off', 'Turn on'],
  nb: ['Du får varsler om denne meldingen', 'Du får ikke varsler om denne meldingen', 'Du får varsler om denne tråden', 'Du får ikke varsler om denne tråden', 'Slå av', 'Slå på'],
};

for (const sp of ['da', 'sv', 'en', 'nb']) {
  const f = forvent[sp];
  t(`${sp} kommentar din`, r(sp, 'melding_kommentar', { navn: 'Mette', titel: T, din: true }) === f[0], r(sp, 'melding_kommentar', { navn: 'Mette', titel: T, din: true }));
  t(`${sp} kommentar`, r(sp, 'melding_kommentar', { navn: 'Mette', titel: T, din: false }) === f[1]);
  t(`${sp} status`, r(sp, 'melding_status', { titel: T, status: 'sendt_til_zeekr' }) === f[2], r(sp, 'melding_status', { titel: T, status: 'sendt_til_zeekr' }));
  t(`${sp} løsning`, r(sp, 'melding_loesning', { titel: T }) === f[3]);
  // Uden navn (slettet/tomt visningsnavn) -> ordbogens "En ejer".
  t(`${sp} uden navn`, r(sp, 'melding_kommentar', { titel: T }).startsWith(ORDBOGER[sp].notif.tekster.enEjer + ' '));
  // Alle fem statusser har et navn; samme som sidens egne status-labels.
  for (const s of ['ny', 'bekraeftet', 'sendt_til_zeekr', 'afklaret', 'loest_i_ota'])
    t(`${sp} status ${s} = sidens label`, ORDBOGER[sp].notif.tekster.status[s] === ORDBOGER[sp].config.status[s]);
  // Ukendt status / mangler titel -> dansk fallback (aldrig halv sætning).
  t(`${sp} ukendt status -> fallback`, r(sp, 'melding_status', { titel: T, status: 'xx' }) === 'FALLBACK');
  t(`${sp} mangler titel -> fallback`, r(sp, 'melding_loesning', {}) === 'FALLBACK');
  // Slå fra-linjen.
  const k = ORDBOGER[sp].notif.slaaFra;
  t(`${sp} slå-fra tekster`, JSON.stringify([k.meldingTil, k.meldingFra, k.traadTil, k.traadFra, k.knapFra, k.knapTil]) === JSON.stringify(knapper[sp]));
  t(`${sp} ingen lange tankestreger`, !/[–—]/.test(JSON.stringify(k) + f.join('')));
}

// SQL'ens danske fallback-tekster skal være ordret som da.ts (så gamle klienter
// og fallback viser det samme).
const SQL = fs.readFileSync('supabase/migrations/20261205120000_p85_melding_notif.sql', 'utf8');
t('SQL kommentar din', SQL.includes(`v_navn || ' kommenterede din melding "' || v_titel || '"'`));
t('SQL kommentar', SQL.includes(`v_navn || ' kommenterede "' || v_titel || '"'`));
t('SQL status', SQL.includes(`'"' || new.title || '" har fået ny status: ' || public.p85_status_navn(v_ny)`));
t('SQL løsning', SQL.includes(`'Der er markeret en løsning på "' || v_titel || '"'`));
const da = ORDBOGER.da.config.status;
for (const [k, v] of Object.entries(da)) t(`SQL statusnavn ${k}`, SQL.includes(`when '${k}' then '${v}'`));
const inserts = SQL.match(/insert into public\.notifications \([^)]*\)/g) ?? [];
t('SQL alle notif-inserts har params', inserts.length === 3 && inserts.every((x) => x.includes('params')), String(inserts.length));
t('SQL ingen lange tankestreger', !/[–—]/.test(SQL));

console.log(`\n${ok}/${ok + fejl} assertioner grønne.`);
if (fejl) process.exit(1);
