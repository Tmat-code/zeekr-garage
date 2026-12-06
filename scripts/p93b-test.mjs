// P93b: enhed/browser/tilstand for push-kortet + teksterne på da/sv/en/nb.
// Kør (fra repo-roden):
//   printf "export * from './lib/push-enhed';\nexport { ORDBOGER } from './lib/i18n';\n" > p93b-indgang.ts
//   npx esbuild p93b-indgang.ts --bundle --format=esm --outfile=/tmp/p93b/p93b.js && rm p93b-indgang.ts
//   node scripts/p93b-test.mjs /tmp/p93b
import fs from 'node:fs';

const dir = process.argv[2];
const { findEnhed, enhedsLinje, enhedsKode, grundTilstand, base64UrlTilBytes, ORDBOGER } = await import(`${dir}/p93b.js`);

let ok = 0, fejl = 0;
const t = (navn, betingelse, info = '') => {
  if (betingelse) ok++; else { fejl++; console.log(`FEJL ${navn} ${info}`); }
};

const UA = {
  iphoneSafari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1',
  ipadOS: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  macChrome: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  macSafari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  androidChrome: 'Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  androidSamsung: 'Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36',
  winEdge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  winFirefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
};

const da = ORDBOGER.da.push;
const linje = (ua, o) => enhedsLinje(findEnhed(ua, o), da);

t('iphone safari', linje(UA.iphoneSafari) === 'iPhone - Safari (ikke fra hjemmeskærmen)', linje(UA.iphoneSafari));
t('iphone hjem', linje(UA.iphoneSafari, { fraHjem: true }) === 'iPhone - åbnet fra hjemmeskærmen');
t('iphone chrome', linje(UA.iphoneChrome) === 'iPhone - Chrome (ikke fra hjemmeskærmen)');
t('ipad (Macintosh + touch)', findEnhed(UA.ipadOS, { touchPunkter: 5 }).type === 'ipad');
t('mac safari = computer', findEnhed(UA.macSafari, { touchPunkter: 0 }).type === 'computer');
t('mac chrome', linje(UA.macChrome) === 'Computer - Chrome', linje(UA.macChrome));
t('mac safari', linje(UA.macSafari) === 'Computer - Safari');
t('android chrome', linje(UA.androidChrome) === 'Android-telefon - Chrome');
t('android samsung', linje(UA.androidSamsung) === 'Android-telefon - Samsung Internet');
t('edge', linje(UA.winEdge) === 'Computer - Edge');
t('firefox', linje(UA.winFirefox) === 'Computer - Firefox');
t('ukendt browser', linje('Foo/1.0') === 'Computer - browser');

t('kode iphone hjem', enhedsKode(findEnhed(UA.iphoneSafari, { fraHjem: true })) === 'iphone hjemmeskaerm');
t('kode android', enhedsKode(findEnhed(UA.androidChrome)) === 'android Chrome');

// Tilstande
const g = (ua, o, a) => grundTilstand(findEnhed(ua, o), a);
t('iphone safari -> hjælp', g(UA.iphoneSafari, {}, { understoettet: false, tilladelse: null }) === 'iphone');
t('iphone safari -> hjælp også hvis blokeret', g(UA.iphoneSafari, {}, { understoettet: true, tilladelse: 'denied' }) === 'iphone');
t('iphone hjem -> spørg', g(UA.iphoneSafari, { fraHjem: true }, { understoettet: true, tilladelse: 'default' }) === null);
t('iphone hjem, gammel iOS -> ikke understøttet', g(UA.iphoneSafari, { fraHjem: true }, { understoettet: false, tilladelse: null }) === 'ikkeUnderstoettet');
t('blokeret', g(UA.macChrome, {}, { understoettet: true, tilladelse: 'denied' }) === 'blokeret');
t('android default', g(UA.androidChrome, {}, { understoettet: true, tilladelse: 'default' }) === null);
t('ikke understøttet', g(UA.winFirefox, {}, { understoettet: false, tilladelse: null }) === 'ikkeUnderstoettet');

// VAPID-nøgle -> 65 bytes (ukomprimeret P-256-punkt, starter med 0x04)
const k = 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';
const b = base64UrlTilBytes(k);
t('vapid længde', b.length === 65, b.length);
t('vapid start 0x04', b[0] === 4);

// Teksterne: samme nøgler på alle 4 sprog, 3 iPhone-trin, ingen lange tankestreger.
const noegler = Object.keys(da).sort().join(',');
for (const sp of ['da', 'sv', 'en', 'nb']) {
  const p = ORDBOGER[sp].push;
  t(`${sp} samme nøgler`, Object.keys(p).sort().join(',') === noegler);
  t(`${sp} 3 trin`, Array.isArray(p.iphoneTrin) && p.iphoneTrin.length === 3);
  t(`${sp} typer`, ['computer', 'android', 'iphone', 'ipad'].every((x) => typeof p.typer[x] === 'string' && p.typer[x]));
  const alt = JSON.stringify(p);
  t(`${sp} ingen — eller –`, !/[–—]/.test(alt));
  t(`${sp} titel`, typeof p.titel === 'string' && p.titel.length > 3);
}
// Ordene Torben valgte (P93a): da notifikationer, sv notiser, en notifications, nb varsler.
t('da ord', ORDBOGER.da.push.titel === 'Notifikationer på telefonen');
t('sv ord', ORDBOGER.sv.push.titel === 'Notiser i telefonen');
t('en ord', ORDBOGER.en.push.titel === 'Notifications on your phone');
t('nb ord', ORDBOGER.nb.push.titel === 'Varsler på telefonen');

// Service workeren: kun push + notificationclick, ingen fetch/cache.
const sw = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
t('sw push', sw.includes("addEventListener('push'"));
t('sw klik', sw.includes("addEventListener('notificationclick'"));
t('sw ingen fetch', !sw.includes("addEventListener('fetch'"));
t('sw ingen cache', !/caches\./.test(sw));

console.log(`\n${ok}/${ok + fejl} assertioner grønne.`);
process.exit(fejl ? 1 : 0);
