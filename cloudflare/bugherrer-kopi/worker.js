// P84 - bugherrer.dk som fast kopi (Cloudflare Worker, gratis plan).
//
// Hvad den gør:
//  - Sender alle forespørgsler videre til bugherrer-appen på Pixa præcis som før.
//  - Svarer Pixa ikke (app slukket = 502 fra tunnelen, tunnel nede = 530/1033,
//    503/504, 52x, eller fejl), henter den samme side fra den faste kopi på
//    Cloudflare Pages (projektet "bugherrer-arkiv") og viser den i stedet.
//  - Kontakt: Worker-variablen KUN_KOPI = "1" viser kopien uden at spørge Pixa
//    (kan bruges når appen er slukket for altid). Alt andet = Pixa først.
//  - Andet end GET/HEAD (fx gamle formularer) får et kort JSON-svar: lukket.
//
// Ruten bugherrer.dk/* skal stå på "Fail open": rammer vi gratis-grænsen
// (100.000/døgn for hele kontoen, delt med zeekr-nede), springes Worker'en over.

const NEDE_STATUS = new Set([502, 503, 504, 520, 521, 522, 523, 524, 525, 526, 527, 530]);
const STANDARD_KOPI = 'https://bugherrer-arkiv.pages.dev';
const GARAGE = 'https://zeekr-garage.dk';

export default {
  async fetch(request, env) {
    const kunKopi = String(env.KUN_KOPI || '').trim() === '1';
    if (!kunKopi) {
      try {
        const svar = await fetch(request);
        if (!NEDE_STATUS.has(svar.status)) return svar;
      } catch (_e) {
        // Pixa svarer ikke - videre til kopien.
      }
    }
    return kopiSvar(request, env);
  },
};

async function kopiSvar(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(
      JSON.stringify({
        error: 'Bugherrer er lukket og er nu et arkiv. Meld og stem videre på zeekr-garage.dk.',
        lukket: true,
      }),
      { status: 403, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } },
    );
  }

  const base = String(env.KOPI_URL || STANDARD_KOPI).trim().replace(/\/+$/, '');
  const url = new URL(request.url);
  // Søgestrenge (?type=oenske, ?_rsc=...) bruges kun af sidens egen kode i browseren.
  const kopiUrl = base + url.pathname;

  let k;
  try {
    k = await fetch(kopiUrl, { method: request.method, redirect: 'manual' });
  } catch (_e) {
    return reserve();
  }
  if (k.status >= 500) return reserve();

  const h = new Headers(k.headers);
  // Pages-omdirigeringer (fx /faq/ -> /faq) skal blive på bugherrer.dk.
  const loc = h.get('location');
  if (loc) {
    try {
      const l = new URL(loc, kopiUrl);
      if (l.origin === new URL(base).origin || l.hostname.endsWith('.pages.dev')) h.set('location', l.pathname + l.search);
    } catch (_e) {}
  }
  h.set('x-bugherrer', 'kopi');
  return new Response(request.method === 'HEAD' ? null : k.body, { status: k.status, headers: h });
}

// Både Pixa og kopien svarer ikke - en enkel side med vej til garagen.
function reserve() {
  const html = `<!doctype html><html lang="da"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bugherrer</title></head>
<body style="font-family:system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 1rem;color:#222">
<h1>Bugherrer er lukket</h1><p>Bugherrer er lukket og flyttet til Zeekr Garage. Meld og stem videre der.</p>
<p><a href="${GARAGE}/feedback">Videre til Zeekr Garage</a></p></body></html>`;
  return new Response(html, {
    status: 503,
    headers: { 'content-type': 'text/html; charset=utf-8', 'retry-after': '60', 'cache-control': 'no-store' },
  });
}
