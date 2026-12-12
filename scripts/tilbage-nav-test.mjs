// 12-12: smartere tilbage (‹-rækken + bundmenu-tryk). Kør fra repo-roden:
//   npx esbuild lib/tilbage-nav.ts --format=esm --outfile=/tmp/tn/tn.js && node scripts/tilbage-nav-test.mjs /tmp/tn
const { brugHistorik, erFanensForside } = await import(`${process.argv[2]}/tn.js`);
let ok = 0, fejl = 0;
const t = (navn, b) => { if (b) ok++; else { fejl++; console.log('FEJL', navn); } };
t('kom fra kategorien -> tilbage', brugHistorik('/forum/nyt-fra-admin', '/forum/nyt-fra-admin'));
t('kom fra emne-visning -> tilbage', brugHistorik('/forum/7gt?emne=lys', '/forum/7gt?emne=lys'));
t('kom fra modellens "alle" til emne-tråd -> tilbage til det man så', brugHistorik('/forum/7gt', '/forum/7gt?emne=lys'));
t('kom fra andet emne -> tilbage til listen man kom fra', brugHistorik('/forum/7gt?emne=app', '/forum/7gt?emne=lys'));
t('kom fra forsiden -> link', !brugHistorik('/', '/forum/nyt-fra-admin'));
t('kom fra søgning -> link', !brugHistorik('/forum/soeg?q=lys', '/forum'));
t('kom fra anden tråd -> link', !brugHistorik('/forum/7gt/en-anden-traad', '/forum/7gt'));
t('ingen forrige (notifikation/ny fane) -> link', !brugHistorik(null, '/forum/7gt'));
t('tom forrige -> link', !brugHistorik('', '/forum'));
t('skråstreg til sidst', brugHistorik('/forum/', '/forum'));
t('hash ignoreres', brugHistorik('/feedback#x', '/feedback'));
t('kun interne href', !brugHistorik('https://x.dk/forum', 'https://x.dk/forum'));
t('Forum-fane på /forum -> top', erFanensForside('/forum', '/forum'));
t('Forum-fane i tråd -> link', !erFanensForside('/forum/7gt/traad', '/forum'));
t('Forside-fane på / -> top', erFanensForside('/', '/'));
t('Forside-fane på /forum -> link', !erFanensForside('/forum', '/'));
t('Feedback på /feedback -> top', erFanensForside('/feedback', '/feedback'));
console.log(`${ok}/${ok + fejl}`);
process.exit(fejl ? 1 : 0);
