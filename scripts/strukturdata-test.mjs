// Test af struktureret data (lib/strukturdata.ts).
// Kør: npx esbuild lib/strukturdata.ts --format=esm --outdir=/tmp/sd
//      node scripts/strukturdata-test.mjs /tmp/sd
const dir = process.argv[2];
const { jsonLdTekst, websiteJsonLd, traadJsonLd } = await import(`${dir}/strukturdata.js`);

let ok = 0, fejl = 0;
const t = (navn, fik, vent) => {
  const a = JSON.stringify(fik), b = JSON.stringify(vent);
  if (a === b) ok++; else { fejl++; console.log(`FEJL ${navn}: fik ${a} ventede ${b}`); }
};

// WebSite
const w = websiteJsonLd('https://zeekr-garage.dk', 'Zeekr Garage', 'zeekr-garage.dk', 'Beskrivelse');
t('website type', w['@type'], 'WebSite');
t('website navn', w.name, 'Zeekr Garage');
t('website url med /', w.url, 'https://zeekr-garage.dk/');
t('website alternateName', w.alternateName, ['zeekr-garage.dk']);

// Escape
const ondt = jsonLdTekst({ text: 'hej </script><script>alert(1)</script> \u2028' });
t('ingen </script> i output', ondt.includes('</script'), false);
t('ingen < i output', ondt.includes('<'), false);
t('escapet tilbage til samme tekst', JSON.parse(ondt).text, 'hej </script><script>alert(1)</script> \u2028');

// Tråd
const URL = 'https://zeekr-garage.dk/forum/zeekr-7gt/test';
const tr = { titel: 'Selealarm', createdAt: '2026-12-01T10:00:00Z', visninger: 42 };
const p = (id, o = {}) => ({ id, tekst: 'tekst ' + id, forfatter: 'Navn ' + id, createdAt: '2026-12-01T11:00:00Z', isOpening: false, isRemoved: false, billeder: [], ...o });

const j = traadJsonLd(tr, [p('a', { isOpening: true, billeder: ['https://r2/x.jpg'] }), p('b'), p('c', { isRemoved: true, tekst: '' }), p('d', { forfatter: null }), p('e', { tekst: '   ' })], URL, 'Ejer');
t('tråd type', j['@type'], 'DiscussionForumPosting');
t('headline', j.headline, 'Selealarm');
t('text = åbning', j.text, 'tekst a');
t('url', j.url, URL);
t('dato', j.datePublished, '2026-12-01T10:00:00Z');
t('forfatter', j.author, { '@type': 'Person', name: 'Navn a' });
t('billede', j.image, ['https://r2/x.jpg']);
t('kun synlige svar', j.comment.map((c) => c.text), ['tekst b', 'tekst d']);
t('svar-url med anker', j.comment[0].url, URL + '#post-b');
t('slettet konto -> fallback-navn', j.comment[1].author.name, 'Ejer');
t('intet billede på svar uden billeder', 'image' in j.comment[0], false);
t('visninger', j.interactionStatistic[0].userInteractionCount, 42);
t('antal svar = synlige', j.interactionStatistic[1].userInteractionCount, 2);

const uden = traadJsonLd(tr, [p('a', { isOpening: true })], URL, 'Ejer');
t('ingen svar -> ingen comment', 'comment' in uden, false);
t('ingen billede -> ingen image', 'image' in uden, false);
t('0 svar', uden.interactionStatistic[1].userInteractionCount, 0);

t('fjernet åbning -> null', traadJsonLd(tr, [p('a', { isOpening: true, isRemoved: true, tekst: '' }), p('b')], URL, 'Ejer'), null);
t('tom åbning -> null', traadJsonLd(tr, [p('a', { isOpening: true, tekst: '  ' })], URL, 'Ejer'), null);
t('ingen åbning -> null', traadJsonLd(tr, [p('b')], URL, 'Ejer'), null);
t('blankt navn -> fallback', traadJsonLd(tr, [p('a', { isOpening: true, forfatter: '  ' })], URL, 'Ejer').author.name, 'Ejer');

console.log(`strukturdata: ${ok} ok, ${fejl} fejl`);
process.exit(fejl ? 1 : 0);
