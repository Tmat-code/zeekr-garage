// P52: k6-måling PR. SIDE - hvilke sider koster mest for Next-appen?
//
// Hver side testes ALENE i 30 sekunder med 25 samtidige brugere, én side ad
// gangen (5 s pause imellem). Når Next er flaskehalsen, betyder "flere kald/s"
// en billigere side, og "langsommere svar" en dyrere side.
//
// Kør (fra hjemmemappen, cookien ligger i ~/k6c fra P51):
//   LOGIN_COOKIE="$(tr -d '\n\r' < ~/k6c)" k6 run p52-pr-side.js
// Uden LOGIN_COOKIE springes de indloggede sider over.
//
// Til sidst skrives en tabel: side | kald/s | median | p95 | fejl.

import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE || 'https://zeekr-garage.dk';
const COOKIE = (__ENV.LOGIN_COOKIE || '').trim();
const VU = Number(__ENV.VU || 25);
const VARIGHED = __ENV.VARIGHED || '30s';
const SEK = parseInt(VARIGHED, 10);
const PAUSE = 5;

// Sider (navn -> sti). Tråd, emne og melding findes i setup() fra de rigtige sider.
const ANONYM = [
  ['forside', '/'],
  ['forum', '/forum'],
  ['modelforum', '/forum/zeekr-7gt'],
  ['emneside', '@emne'],
  ['traad', '@traad'],
  ['feedback', '/feedback'],
  ['melding', '@melding'],
  ['software', '/software'],
  ['links', '/links'],
  ['om', '/om'],
];
const LOGGET_IND = [
  ['ind_forside', '/'],
  ['ind_forum', '/forum'],
  ['ind_traad', '@traad'],
  ['ind_feedback', '/feedback'],
  ['ind_garage', '/garage'],
  ['ind_notif', '/notifikationer'],
];
const SIDER = COOKIE ? ANONYM.concat(LOGGET_IND) : ANONYM;

const scenarios = {};
const thresholds = {};
SIDER.forEach(([navn], i) => {
  scenarios[navn] = {
    executor: 'constant-vus',
    vus: VU,
    duration: VARIGHED,
    startTime: `${i * (SEK + PAUSE)}s`,
    gracefulStop: '5s',
    exec: 'side',
    env: { SIDE: navn },
    tags: { side: navn },
  };
  // Tærskler der altid er "grønne" - de får bare k6 til at regne tal pr. side.
  thresholds[`http_req_duration{side:${navn}}`] = ['p(95)>=0'];
  thresholds[`http_reqs{side:${navn}}`] = ['count>=0'];
  thresholds[`http_req_failed{side:${navn}}`] = ['rate>=0'];
});

export const options = { scenarios, thresholds, summaryTrendStats: ['med', 'p(95)', 'max'] };

function hent(sti, medLogin) {
  const headers = { 'Accept-Language': 'da' };
  if (medLogin) headers.Cookie = COOKIE;
  return http.get(BASE + sti, { headers, tags: { setup: '1' } });
}

export function setup() {
  const stier = {};
  const model = hent('/forum/zeekr-7gt').body || '';
  const emner = [...model.matchAll(/href="\/forum\/zeekr-7gt\?emne=([a-z0-9-]+)"/g)].map((m) => m[1]);
  stier['@emne'] = emner.length ? `/forum/zeekr-7gt?emne=${emner[0]}` : '/forum/zeekr-7gt';
  let traad = null;
  for (const e of emner) {
    const side = hent(`/forum/zeekr-7gt?emne=${e}`).body || '';
    const m = side.match(/href="(\/forum\/zeekr-7gt\/(?!ny)[a-z0-9-]+)"/);
    if (m) { traad = m[1]; break; }
  }
  stier['@traad'] = traad || '/forum';
  const fb = hent('/feedback').body || '';
  const mel = fb.match(/href="(\/melding\/[0-9a-f-]+)"/);
  stier['@melding'] = mel ? mel[1] : '/feedback';
  if (COOKIE) {
    const ind = hent('/forum', true).body || '';
    stier.loginOk = /Log ud|Logga ut|Log out/.test(ind);
  }
  console.log(`P52 sider: emne=${stier['@emne']} traad=${stier['@traad']} melding=${stier['@melding']} login=${COOKIE ? stier.loginOk : 'ingen cookie'}`);
  return stier;
}

export function side(stier) {
  const navn = __ENV.SIDE;
  const raa = SIDER.find(([n]) => n === navn)[1];
  const sti = raa.startsWith('@') ? stier[raa] : raa;
  const res = hent(sti, navn.startsWith('ind_'));
  check(res, { 'status 200': (r) => r.status === 200 });
  sleep(0.5);
}

export function handleSummary(data) {
  const m = data.metrics;
  const linjer = ['', 'P52 - pr. side (' + VU + ' samtidige, ' + VARIGHED + ' hver)', ''];
  linjer.push('side            kald/s   median    p95      fejl');
  linjer.push('--------------  ------   -------   -------  -----');
  for (const [navn] of SIDER) {
    const d = m[`http_req_duration{side:${navn}}`];
    const n = m[`http_reqs{side:${navn}}`];
    const f = m[`http_req_failed{side:${navn}}`];
    if (!d || !n) continue;
    const ms = (x) => (x >= 1000 ? (x / 1000).toFixed(2) + ' s' : Math.round(x) + ' ms');
    linjer.push(
      navn.padEnd(16) +
        (n.values.count / SEK).toFixed(1).padStart(6) + '   ' +
        ms(d.values.med).padEnd(10) +
        ms(d.values['p(95)']).padEnd(9) +
        (f ? (f.values.rate * 100).toFixed(1) + ' %' : '-'),
    );
  }
  linjer.push('');
  return { stdout: linjer.join('\n') + '\n' };
}
