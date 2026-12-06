// P93c: push-beskeden for en klokke-notifikation (tekst/sprog/titel/sti/antal).
// Kør (fra repo-roden):
//   printf "export * from './lib/push-besked';\nexport { ORDBOGER } from './lib/i18n';\nexport { notifTekst } from './lib/notif-tekst';\n" > p93c-indgang.ts
//   npx esbuild p93c-indgang.ts --bundle --format=esm --outfile=/tmp/p93c/p93c.js && rm p93c-indgang.ts
//   node scripts/p93c-test.mjs /tmp/p93c
const dir = process.argv[2];
const { bygPushBesked, pushSprog, sikkerSti, ORDBOGER, notifTekst } = await import(`${dir}/p93c.js`);

let ok = 0, fejl = 0;
const t = (navn, betingelse, info = '') => {
  if (betingelse) ok++; else { fejl++; console.log(`FEJL ${navn} ${info}`); }
};

const SPROG = ['da', 'sv', 'en', 'nb'];
const TYPER = ['forum_svar', 'mention', 'pb_besked', 'nyt_event', 'melding_kommentar', 'melding_status',
  'melding_loesning', 'ota', 'moderation', 'advarsel', 'forum_rapport', 'kontakt', 'anden'];

// Alle titler findes og er korte, på alle 4 sprog - og ingen lange tankestreger.
for (const s of SPROG) {
  const ti = ORDBOGER[s].push.titler;
  for (const ty of TYPER) {
    t(`titel ${s}/${ty}`, typeof ti[ty] === 'string' && ti[ty].length > 2 && ti[ty].length <= 24, ti[ty]);
    t(`ingen tankestreg ${s}/${ty}`, !/[–—]/.test(ti[ty] ?? ''));
  }
  t(`samme nøgler ${s}`, JSON.stringify(Object.keys(ti).sort()) === JSON.stringify(Object.keys(ORDBOGER.da.push.titler).sort()));
}

// Teksten = klokkens tekst på modtagerens sprog.
const svar = { id: 'x', type: 'forum_svar', tekst: 'Testbruger svarede i "Tråd"', params: { navn: 'Testbruger', titel: 'Tråd', direkte: false }, href: '/forum/7gt/traad#post-1', ulaest: 3 };
for (const s of SPROG) {
  const b = bygPushBesked({ ...svar, sprog: s });
  t(`svar tekst ${s}`, b.tekst === notifTekst(svar, ORDBOGER[s].notif.tekster), b.tekst);
  t(`svar titel ${s}`, b.titel === ORDBOGER[s].push.titler.forum_svar);
  t(`svar sprog ${s}`, b.sprog === s);
  t(`svar url ${s}`, b.url === '/forum/7gt/traad#post-1');
  t(`svar antal ${s}`, b.antal === 3);
}
t('da tekst ordret', bygPushBesked({ ...svar, sprog: 'da' }).tekst === 'Testbruger svarede i "Tråd"', bygPushBesked({ ...svar, sprog: 'da' }).tekst);
t('sv tekst er svensk', bygPushBesked({ ...svar, sprog: 'sv' }).tekst !== svar.tekst);

const kom = { id: 'y', type: 'melding_kommentar', tekst: 'Testbruger kommenterede din melding "M"', params: { navn: 'Testbruger', titel: 'M', din: true }, href: '/melding/abc#kommentar-1', ulaest: 1 };
t('kommentar da', bygPushBesked({ ...kom, sprog: 'da' }).tekst === 'Testbruger kommenterede din melding "M"');
t('kommentar en', bygPushBesked({ ...kom, sprog: 'en' }).tekst === 'Testbruger commented on your report "M"');
t('kommentar nb', bygPushBesked({ ...kom, sprog: 'nb' }).tekst === 'Testbruger kommenterte meldingen din "M"');
t('kommentar titel sv', bygPushBesked({ ...kom, sprog: 'sv' }).titel === 'Ny kommentar');

// Ukendt type / gamle rækker uden params -> dansk tekst + generel titel.
const ukendt = bygPushBesked({ id: 'z', type: 'noget_nyt', tekst: 'Dansk tekst', params: null, href: '/x', sprog: 'en', ulaest: 0 });
t('ukendt titel', ukendt.titel === ORDBOGER.en.push.titler.anden);
t('ukendt tekst', ukendt.tekst === 'Dansk tekst');

// Sprog: ukendt/null -> da.
t('sprog null', pushSprog(null) === 'da');
t('sprog xx', pushSprog('xx') === 'da');
t('sprog nb', pushSprog('nb') === 'nb');

// Sti: kun garagens egne stier.
t('sti ok', sikkerSti('/beskeder/1') === '/beskeder/1');
t('sti //', sikkerSti('//ond.dk') === '/notifikationer');
t('sti https', sikkerSti('https://ond.dk') === '/notifikationer');
t('sti null', sikkerSti(null) === '/notifikationer');

// Antal: heltal 0-999.
t('antal neg', bygPushBesked({ ...svar, ulaest: -4 }).antal === 0);
t('antal null', bygPushBesked({ ...svar, ulaest: null }).antal === 0);
t('antal stort', bygPushBesked({ ...svar, ulaest: 5000 }).antal === 999);
t('antal brøk', bygPushBesked({ ...svar, ulaest: 2.7 }).antal === 2);

console.log(`p93c-test: ${ok} ok, ${fejl} fejl`);
process.exit(fejl ? 1 : 0);
