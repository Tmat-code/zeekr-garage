// P93e: bjælken "et andet sted", telefon-koder, VAPID-nøgle-tjek + teksterne.
// Kør (fra repo-roden):
//   printf "export * from './lib/push-enhed';\nexport { ORDBOGER } from './lib/i18n';\n" > p93e-indgang.ts
//   npx esbuild p93e-indgang.ts --bundle --format=esm --outfile=/tmp/p93e/p93e.js && rm p93e-indgang.ts
//   node scripts/p93e-test.mjs /tmp/p93e
import fs from 'node:fs';

const dir = process.argv[2];
const { findEnhed, erTelefonKode, skalViseBjaelke, harNoegle, BJAELKE_PAUSE_MS, ORDBOGER } = await import(`${dir}/p93e.js`);

let ok = 0, fejl = 0;
const t = (navn, b, info = '') => { if (b) ok++; else { fejl++; console.log(`FEJL ${navn} ${info}`); } };

const UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1',
  ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  android: 'Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  samsung: 'Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36',
};
const NU = 1_800_000_000_000;
const vis = (ua, o = {}, a = {}) =>
  skalViseBjaelke({
    enhed: findEnhed(ua, o),
    egenTilmeldt: false,
    andreKoder: ['iphone hjemmeskaerm'],
    skjultFra: null,
    nu: NU,
    ...a,
  });

// Koder
t('kode iphone', erTelefonKode('iphone hjemmeskaerm'));
t('kode android', erTelefonKode('android Chrome'));
t('kode ipad', erTelefonKode('ipad hjemmeskaerm'));
t('kode computer nej', !erTelefonKode('computer Chrome'));
t('kode tom nej', !erTelefonKode('') && !erTelefonKode(null));

// Hvornår vises bjælken
t('iphone safari + ikon andetsteds', vis(UA.iphone));
t('iphone chrome + ikon andetsteds', vis(UA.iphoneChrome));
t('iphone ikon -> aldrig', !vis(UA.iphone, { fraHjem: true }));
t('ipad safari', vis(UA.ipad, { touchPunkter: 5 }));
t('computer -> aldrig', !vis(UA.mac, { touchPunkter: 0 }));
t('android chrome uden egen push + android andetsteds', vis(UA.android, {}, { andreKoder: ['android Chrome'] }));
t('samsung + android chrome andetsteds', vis(UA.samsung, {}, { andreKoder: ['android Chrome'] }));
t('egen tilmeldt -> nej', !vis(UA.samsung, {}, { egenTilmeldt: true }));
t('kun computer andetsteds -> nej', !vis(UA.iphone, {}, { andreKoder: ['computer Chrome'] }));
t('ingen andre -> nej', !vis(UA.iphone, {}, { andreKoder: [] }));
t('ikke nu for 1 dag siden -> nej', !vis(UA.iphone, {}, { skjultFra: NU - 86_400_000 }));
t('ikke nu for 31 dage siden -> ja', vis(UA.iphone, {}, { skjultFra: NU - 31 * 86_400_000 }));
t('ikke nu lige på 30 dage -> ja', vis(UA.iphone, {}, { skjultFra: NU - BJAELKE_PAUSE_MS }));
t('ikke nu i fremtiden (forkert ur) -> ja', vis(UA.iphone, {}, { skjultFra: NU + 86_400_000 }));

// VAPID-nøgle
const k = new Uint8Array([1, 2, 3]);
t('nøgle ens', harNoegle({ options: { applicationServerKey: new Uint8Array([1, 2, 3]).buffer } }, k));
t('nøgle anden', !harNoegle({ options: { applicationServerKey: new Uint8Array([1, 2, 4]).buffer } }, k));
t('nøgle længde', !harNoegle({ options: { applicationServerKey: new Uint8Array([1, 2]).buffer } }, k));
t('nøgle ukendt', harNoegle({}, k));

// Tekster på alle 4 sprog
const NYE_PUSH = ['ikonNote', 'iphoneLogin', 'bjaelkeTekst', 'bjaelkeLogUd', 'bjaelkeIkkeNu', 'bjaelkeAria', 'fod'];
const NYE_LINJE = ['meldingTil', 'meldingTilTelefon', 'meldingFra', 'traadTil', 'traadTilTelefon', 'traadFra'];
for (const s of ['da', 'sv', 'en', 'nb']) {
  const o = ORDBOGER[s];
  for (const n of NYE_PUSH) t(`${s} push.${n}`, typeof o.push[n] === 'string' && o.push[n].length > 2);
  for (const n of NYE_LINJE) t(`${s} slaaFra.${n}`, typeof o.notif.slaaFra[n] === 'string');
  t(`${s} {navn} én gang`, o.push.bjaelkeTekst.split('{navn}').length === 2);
  const alle = JSON.stringify([o.push, o.notif.slaaFra]);
  t(`${s} ingen lange tankestreger`, !/[–—]/.test(alle));
  t(`${s} direkte svar i tråd-fra`, o.notif.slaaFra.traadFra.split('.').length >= 3);
  t(`${s} melding-fra nævner ikke direkte svar`, !/direkte|direkt|direct/i.test(o.notif.slaaFra.meldingFra));
}
// Torbens godkendte danske tekster ordret
const da = ORDBOGER.da;
t('da tråd fra', da.notif.slaaFra.traadFra === 'Du får ikke besked om nye svar i tråden. Svar direkte til dig kommer stadig.');
t('da melding til telefon', da.notif.slaaFra.meldingTilTelefon === 'Du får besked om denne melding - under klokken og på telefonen');
t('da ikon-note', da.push.ikonNote === 'På iPhone er ikonet og Safari hver sit login. Brug altid ikonet - det er dér, beskederne kommer.');
t('da bjælke', da.push.bjaelkeTekst.startsWith('Du får beskeder fra garagen et andet sted'));

// Log ud afmelder IKKE browseren længere (kun serverens række slettes).
const logUd = fs.readFileSync(new URL('../lib/push-log-ud.ts', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
t('log ud: ingen unsubscribe', !logUd.includes('unsubscribe'));
const felt = fs.readFileSync(new URL('../components/PushFelt.tsx', import.meta.url), 'utf8');
t('kort: slå fra glemmer ønsket', /glemOensket\(\);\s*setVis\('fra'\)/.test(felt));

console.log(`\n${ok}/${ok + fejl} assertioner grønne.`);
process.exit(fejl ? 1 : 0);
