// P101: del-knappen (share/kopiér), boksen "Få garagen på hjemmeskærmen" + teksterne.
// Kør (fra repo-roden):
//   printf "export * from './lib/push-enhed';\nexport * from './lib/hjem-boks';\nexport { ORDBOGER } from './lib/i18n';\n" > p101-indgang.ts
//   npx esbuild p101-indgang.ts --bundle --format=esm --outfile=/tmp/p101/p101.js && rm p101-indgang.ts
//   node scripts/p101-test.mjs /tmp/p101
import fs from 'node:fs';

const dir = process.argv[2];
const { findEnhed, boksTilstand, delMaade, ORDBOGER } = await import(`${dir}/p101.js`);

let ok = 0, fejl = 0;
const t = (navn, b, info = '') => { if (b) ok++; else { fejl++; console.log(`FEJL ${navn} ${info}`); } };
const lig = (navn, a, b) => t(navn, JSON.stringify(a) === JSON.stringify(b), `fik ${JSON.stringify(a)}, ville have ${JSON.stringify(b)}`);

const UA = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  android: 'Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  samsung: 'Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36',
};
const std = { side: 'forside', lukket: false, installeret: false, harPrompt: false, venter: false };
const b = (ua, o = {}, a = {}) => boksTilstand(findEnhed(ua, o), { ...std, ...a });

// --- boksen ---
lig('iPhone Safari forside -> trin', b(UA.iphone), 'iphone');
lig('iPhone Safari Min garage -> ingen (push-kortet har trinene)', b(UA.iphone, {}, { side: 'garage' }), null);
lig('iPhone fra ikonet -> ingen', b(UA.iphone, { fraHjem: true }), null);
lig('iPad (Macintosh + touch) forside -> trin', b(UA.ipad, { touchPunkter: 5 }), 'iphone');
lig('Mac -> ingen', b(UA.mac), null);
lig('Mac selv med prompt -> ingen', b(UA.mac, {}, { harPrompt: true }), null);
lig('Android med prompt -> knap', b(UA.android, {}, { harPrompt: true }), 'androidKnap');
lig('Android Min garage med prompt -> knap', b(UA.android, {}, { side: 'garage', harPrompt: true }), 'androidKnap');
lig('Android uden prompt, venter -> intet endnu', b(UA.android, {}, { venter: true }), null);
lig('Android uden prompt efter ventetid -> trin', b(UA.android), 'androidTrin');
lig('Samsung Internet -> trin', b(UA.samsung), 'androidTrin');
lig('Android fra ikonet -> ingen', b(UA.android, { fraHjem: true }, { harPrompt: true }), null);
lig('Lukket -> ingen (iPhone)', b(UA.iphone, {}, { lukket: true }), null);
lig('Lukket -> ingen (Android)', b(UA.android, {}, { lukket: true, harPrompt: true }), null);
lig('Installeret -> ingen', b(UA.android, {}, { installeret: true }), null);

// --- del-knappen ---
lig('iPhone med share -> share', delMaade(findEnhed(UA.iphone), true), 'share');
lig('iPhone fra ikonet -> share', delMaade(findEnhed(UA.iphone, { fraHjem: true }), true), 'share');
lig('Android med share -> share', delMaade(findEnhed(UA.android), true), 'share');
lig('Android uden share -> kopiér', delMaade(findEnhed(UA.android), false), 'kopier');
lig('Mac med share (Safari) -> kopiér', delMaade(findEnhed(UA.mac), true), 'kopier');
lig('Mac uden share -> kopiér', delMaade(findEnhed(UA.mac), false), 'kopier');

// --- tekster ---
const lange = /[–—]/;
for (const [kode, o] of Object.entries(ORDBOGER)) {
  for (const [k, v] of Object.entries({ ...o.del, ...o.hjemBoks })) {
    t(`${kode} ${k} udfyldt`, typeof v === 'string' && v.trim().length > 0);
    t(`${kode} ${k} ingen lange tankestreger`, !lange.test(v), v);
  }
  t(`${kode} iPhone-trin 1-2 genbrugt fra push-kortet`, o.push.iphoneTrin.length >= 2);
}
lig('knap-ord', ['da', 'sv', 'nb', 'en'].map((k) => ORDBOGER[k].del.knap), ['Del', 'Dela', 'Del', 'Share']);
lig('kopieret', ['da', 'sv', 'nb', 'en'].map((k) => ORDBOGER[k].del.kopieret), ['Link kopieret', 'Länken kopierad', 'Lenken er kopiert', 'Link copied']);
t('login-linjen nævner ikonet (da)', /ikonet/i.test(ORDBOGER.da.hjemBoks.iphoneLogin));
lig('Safari-linjen før trinene', ['da', 'sv', 'nb', 'en'].map((k) => ORDBOGER[k].hjemBoks.iphoneIntro), ['Det skal være Safari - sådan gør du:', 'Det måste vara Safari - gör så här:', 'Det må være Safari - slik gjør du:', 'It has to be Safari - here is how:']);
{ const k = fs.readFileSync('components/PushFelt.tsx', 'utf8'); t('push-kortet: Safari-linjen over trinene', k.indexOf('hjemBoks.iphoneIntro') > 0 && k.indexOf('hjemBoks.iphoneIntro') < k.indexOf('t.iphoneTrin.map')); }
for (const [kode, o] of Object.entries(ORDBOGER)) t(`${kode} push.iphoneNote nævner ikke Safari mere`, !/Safari/.test(o.push.iphoneNote) && /16\.4/.test(o.push.iphoneNote), o.push.iphoneNote);
{ const k = fs.readFileSync('components/HjemmeskaermBoks.tsx', 'utf8'); t('Safari-linjen står over trinene', k.indexOf('t.iphoneIntro') > 0 && k.indexOf('t.iphoneIntro') < k.indexOf('<ol')); }

// --- placering (forslag A) ---
const laes = (f) => fs.readFileSync(f, 'utf8');
for (const f of ['app/forum/[kategori]/[traad]/page.tsx', 'app/melding/[id]/page.tsx', 'app/events/[slug]/page.tsx']) {
  t(`${f}: DelKnap`, laes(f).includes('<DelKnap'));
}
t('forsiden: boks', laes('app/page.tsx').includes('<HjemmeskaermBoks side="forside"'));
t('Min garage: boks', laes('app/garage/page.tsx').includes('<HjemmeskaermBoks side="garage"'));
t('layout: lytter på alle sider', laes('app/layout.tsx').includes('<InstallerLytter />'));
const lager = laes('lib/hjem-boks-lager.ts');
t('lager: try/catch om localStorage', (lager.match(/try \{/g) || []).length >= 2);
t('lager: beforeinstallprompt + preventDefault + appinstalled', lager.includes("'beforeinstallprompt'") && lager.includes('preventDefault') && lager.includes("'appinstalled'"));
const priv = laes('lib/i18n/privatliv.ts');
t('/privatliv nævner boksen på 4 sprog', ['boksen om at lægge garagen', 'rutan om att lägga garaget', 'box about adding the garage', 'boksen om å legge garasjen'].every((x) => priv.includes(x)));

console.log(`\n${ok}/${ok + fejl} assertioner grønne.`);
process.exit(fejl ? 1 : 0);
