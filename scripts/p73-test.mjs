// P73: test af svar-mailen (tekster på da/sv/en/nb, uddrag, escaping, links).
// Kør (fra repo-roden):
//   printf "export * from './lib/svar-mail';\nexport { ORDBOGER } from './lib/i18n';\n" > p73-indgang.ts
//   npx esbuild p73-indgang.ts --bundle --format=esm --outfile=/tmp/p73/p73.js && rm p73-indgang.ts
//   node scripts/p73-test.mjs /tmp/p73
const dir = process.argv[2];
const { bygSvarMail, uddrag, erAfmeldToken, UDDRAG_TEGN, ORDBOGER } = await import(`${dir}/p73.js`);

let ok = 0, fejl = 0;
const t = (navn, betingelse, info = '') => {
  if (betingelse) ok++; else { fejl++; console.log(`FEJL ${navn} ${info}`); }
};

const basis = {
  navn: 'Henrik', titel: 'Bagklappen lukker ikke helt', tekst: 'Det samme skete for mig.',
  harBillede: false, harVideo: false,
  link: 'https://zeekr-garage.dk/forum/k/t#post-1',
  afmeldLink: 'https://zeekr-garage.dk/afmeld/svar-mail?t=abc',
  garageLink: 'https://zeekr-garage.dk/garage',
};

// Mockuppens tekster ordret (godkendt af Torben 4-12).
const forvent = {
  da: ['Nyt svar i din tråd "Bagklappen lukker ikke helt"', 'Henrik har svaret i', 'Se svaret',
       'Kommer der flere svar, får du ikke flere mails om denne tråd, før du har været inde og læse den.',
       'Du får denne mail, fordi du har startet tråden på Zeekr Garage.', 'Slå disse mails fra', 'Indstillinger i Min garage'],
  sv: ['Nytt svar i din tråd "Bagklappen lukker ikke helt"', 'Henrik har svarat i', 'Se svaret',
       'Om fler svar publiceras kommer du inte att få fler mejl om den här tråden förrän du har besökt och läst den.',
       'Du får det här mejlet eftersom du har startat tråden på Zeekr Garage.', 'Stäng av de här mejlen', 'Inställningar i Mitt garage'],
  en: ['New reply in your thread "Bagklappen lukker ikke helt"', 'Henrik replied in', 'See the reply',
       'If more replies are posted, you will not receive any further emails about this thread until you have visited and read it.',
       'getting this email because you started the thread on Zeekr Garage.', 'Turn off these emails', 'Settings in My garage'],
  // P77 N3: norsk (lib/i18n/nb.ts, oversat fra mockuppens danske tekst).
  nb: ['Nytt svar i tråden din "Bagklappen lukker ikke helt"', 'Henrik har svart i', 'Se svaret',
       'Kommer det flere svar, får du ikke flere e-poster om denne tråden før du har vært inne og lest den.',
       'Du får denne e-posten fordi du har startet tråden på Zeekr Garage.', 'Slå av disse e-postene', 'Innstillinger i Min garasje'],
};
for (const sp of ['da', 'sv', 'en', 'nb']) {
  const { emne, html } = bygSvarMail(ORDBOGER[sp].svarMail, { ...basis, sprog: sp });
  t(`${sp} emne`, emne === forvent[sp][0], emne);
  for (const s of forvent[sp].slice(1)) t(`${sp} har "${s}"`, html.includes(s.replace(/'/g, '&#39;')) || html.includes(s));
  t(`${sp} lang`, html.includes(`<html lang="${sp}">`));
  t(`${sp} link til svaret`, html.includes('href="https://zeekr-garage.dk/forum/k/t#post-1"'));
  t(`${sp} afmeld-link`, html.includes('href="https://zeekr-garage.dk/afmeld/svar-mail?t=abc"'));
  t(`${sp} garage-link`, html.includes('href="https://zeekr-garage.dk/garage"'));
  t(`${sp} kobber-knap`, html.includes('background:#b45309'));
  t(`${sp} ingen lang tankestreg`, !/[—–]/.test(html + emne));
  // Uden navn -> "En ejer" på sproget
  const u = bygSvarMail(ORDBOGER[sp].svarMail, { ...basis, navn: '  ', sprog: sp }).html;
  t(`${sp} uden navn`, u.includes(ORDBOGER[sp].svarMail.enEjer));
  // Kun billede / kun video
  const b = bygSvarMail(ORDBOGER[sp].svarMail, { ...basis, tekst: '', harBillede: true, sprog: sp }).html;
  t(`${sp} kun billede`, b.includes(ORDBOGER[sp].svarMail.billede));
  const v = bygSvarMail(ORDBOGER[sp].svarMail, { ...basis, tekst: ' ', harBillede: true, harVideo: true, sprog: sp }).html;
  t(`${sp} video vinder`, v.includes(ORDBOGER[sp].svarMail.video));
  // Ingen tekst og intet medie -> intet citat-felt
  const ingen = bygSvarMail(ORDBOGER[sp].svarMail, { ...basis, tekst: '', sprog: sp }).html;
  t(`${sp} intet tomt citat`, !ingen.includes('background:#fafaf9'));
}

// Escaping: navn, titel og tekst er indhold
const ond = bygSvarMail(ORDBOGER.da.svarMail, { ...basis, navn: '<b>X</b>', titel: 'A "B" & <C>', tekst: '<script>alert(1)</script>', sprog: 'da' }).html;
t('escape navn', ond.includes('&lt;b&gt;X&lt;/b&gt;') && !ond.includes('<b>X</b>'));
t('escape titel', ond.includes('A &quot;B&quot; &amp; &lt;C&gt;'));
t('escape tekst', !ond.includes('<script>') && ond.includes('&lt;script&gt;'));
// Ukendt sprog -> lang da
t('ukendt sprog', bygSvarMail(ORDBOGER.da.svarMail, { ...basis, sprog: 'nn' }).html.includes('<html lang="da">'));
t('nb kendt (P77 N3)', bygSvarMail(ORDBOGER.nb.svarMail, { ...basis, sprog: 'nb' }).html.includes('<html lang="nb">'));

// Uddrag
const tk = ORDBOGER.da.svarMail;
t('uddrag kort', uddrag('  hej\n\n  med   dig ', false, false, tk) === 'hej med dig');
const lang = ('ord '.repeat(100)).trim();
const ud = uddrag(lang, false, false, tk);
t('uddrag klippet', ud.endsWith('...') && ud.length <= UDDRAG_TEGN + 3, ud.length);
t('uddrag ved ord', !ud.slice(0, -3).endsWith(' ') && ud.slice(0, -3).split(' ').every((w) => w === 'ord'));
t('uddrag præcis 200', uddrag('x'.repeat(200), false, false, tk) === 'x'.repeat(200));
t('uddrag 201 uden mellemrum', uddrag('x'.repeat(201), false, false, tk) === 'x'.repeat(200) + '...');
t('uddrag tom', uddrag('', false, false, tk) === '');
t('uddrag null', uddrag(null, true, false, tk) === '[Billede]');

// Token
t('token ok', erAfmeldToken('0d3895ad-606d-4f7f-b09c-afdaa18837a4'));
t('token forkert', !erAfmeldToken('abc') && !erAfmeldToken('') && !erAfmeldToken(null) && !erAfmeldToken("1' or 1=1"));

console.log(`${ok}/${ok + fejl} ok`);
process.exit(fejl ? 1 : 0);
