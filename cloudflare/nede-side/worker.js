// P69 - Nede-side for zeekr-garage.dk (Cloudflare Worker, gratis plan).
//
// Hvad den gør:
//  - Sender alle forespørgsler videre til Pixa præcis som før (via tunnelen).
//  - Svarer Pixa ikke (tunnel nede = 530/1033, 502/503/504, 52x, eller fejl),
//    viser den en pæn nede-side på da/sv/en med status 503 + Retry-After.
//  - Kontakt: Worker-variablen VEDLIGEHOLD = "1" viser nede-siden for alle
//    uden at spørge Pixa (bruges før en flytning). Alt andet = slået fra.
//  - /api/...-kald får et kort JSON-svar i stedet for HTML.
//
// Ruten skal stå på "Fail open": rammer vi gratis-grænsen (100.000/døgn),
// springes Worker'en bare over, og siden kører videre som uden Worker.
// api.- og video.-subdomænerne har ingen rute og røres ikke.

const NEDE_STATUS = new Set([502, 503, 504, 520, 521, 522, 523, 524, 525, 526, 527, 530]);
const PROEV_IGEN_SEK = 60;

export default {
  async fetch(request, env) {
    const vedligehold = String(env.VEDLIGEHOLD || '').trim() === '1';
    if (vedligehold) return nedeSvar(request, 'vedligehold');

    try {
      const svar = await fetch(request);
      if (NEDE_STATUS.has(svar.status)) return nedeSvar(request, 'nede');
      return svar;
    } catch (_e) {
      return nedeSvar(request, 'nede');
    }
  },
};

function vaelgSprog(request) {
  const cookie = request.headers.get('Cookie') || '';
  const m = cookie.match(/(?:^|;\s*)zg_sprog=(da|sv|en)\b/);
  if (m) return m[1];
  const al = (request.headers.get('Accept-Language') || '').toLowerCase();
  for (const del of al.split(',')) {
    const kode = del.trim().slice(0, 2);
    if (kode === 'da' || kode === 'nb' || kode === 'no' || kode === 'nn') return 'da';
    if (kode === 'sv') return 'sv';
    if (kode === 'en') return 'en';
  }
  return 'da';
}

const TEKST = {
  da: {
    titel: 'Garagen holder lukket et øjeblik',
    nede: 'Zeekr Garage kan ikke nås lige nu. Vi arbejder på det, og dine data er i sikkerhed.',
    vedligehold: 'Vi laver vedligeholdelse på Zeekr Garage. Dine data er i sikkerhed, og vi er tilbage om lidt.',
    knap: 'Prøv igen',
    auto: 'Siden prøver selv igen hvert minut.',
    kontakt: 'Haster det? Skriv til',
    tagline: 'uofficielt ejer-community',
    api: 'Zeekr Garage er midlertidigt nede. Prøv igen om lidt.',
  },
  sv: {
    titel: 'Garaget är stängt en liten stund',
    nede: 'Zeekr Garage går inte att nå just nu. Vi jobbar på det, och dina data är säkra.',
    vedligehold: 'Vi gör underhåll på Zeekr Garage. Dina data är säkra, och vi är tillbaka snart.',
    knap: 'Försök igen',
    auto: 'Sidan försöker igen av sig själv varje minut.',
    kontakt: 'Brådskande? Skriv till',
    tagline: 'inofficiell ägargemenskap',
    api: 'Zeekr Garage är tillfälligt nere. Försök igen om en stund.',
  },
  en: {
    titel: 'The garage is closed for a moment',
    nede: 'Zeekr Garage can\'t be reached right now. We\'re on it, and your data is safe.',
    vedligehold: 'We\'re doing maintenance on Zeekr Garage. Your data is safe, and we\'ll be back shortly.',
    knap: 'Try again',
    auto: 'The page retries by itself every minute.',
    kontakt: 'Urgent? Write to',
    tagline: 'unofficial owner community',
    api: 'Zeekr Garage is temporarily down. Please try again shortly.',
  },
};

function nedeSvar(request, aarsag) {
  const sprog = vaelgSprog(request);
  const t = TEKST[sprog];
  const faelles = {
    'Retry-After': String(PROEV_IGEN_SEK),
    'Cache-Control': 'no-store',
    'X-Zeekr-Nede': aarsag,
  };
  const sti = new URL(request.url).pathname;
  if (sti.startsWith('/api/')) {
    return new Response(JSON.stringify({ fejl: 'nede', aarsag, besked: t.api }), {
      status: 503,
      headers: { ...faelles, 'Content-Type': 'application/json; charset=utf-8' },
    });
  }
  return new Response(nedeHtml(sprog, t, aarsag), {
    status: 503,
    headers: { ...faelles, 'Content-Type': 'text/html; charset=utf-8' },
  });
}

function nedeHtml(sprog, t, aarsag) {
  const brod = aarsag === 'vedligehold' ? t.vedligehold : t.nede;
  return `<!DOCTYPE html>
<html lang="${sprog}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="${PROEV_IGEN_SEK}">
<title>${t.titel} - Zeekr Garage</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: flex; flex-direction: column;
    background: #f7f8f8; color: #17191d;
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  header { border-bottom: 1px solid #d5d9dd; background: #fff; }
  .ramme { max-width: 72rem; margin: 0 auto; padding: 0.75rem 1rem; display: flex; align-items: baseline; gap: 0.5rem; }
  .logo { font-weight: 800; font-size: 1.125rem; letter-spacing: -0.02em; }
  .tag { font-size: 0.75rem; color: #848d98; }
  main { flex: 1; display: flex; align-items: center; justify-content: center; padding: 2rem 1rem; }
  .kort { width: 100%; max-width: 32rem; background: #fff; border: 1px solid #d5d9dd;
    border-radius: 0.75rem; box-shadow: 0 1px 2px rgba(0,0,0,.05); overflow: hidden; }
  .streg { height: 4px; background: linear-gradient(90deg, #a9522f, #c2683f, #e3a37e); }
  .indhold { padding: 2rem 1.75rem; text-align: center; }
  .ikon { width: 56px; height: 56px; margin: 0 auto 1.25rem; border-radius: 50%;
    background: #fcf5f0; display: flex; align-items: center; justify-content: center; }
  h1 { font-size: 1.5rem; line-height: 1.25; margin: 0 0 0.75rem; font-weight: 800; letter-spacing: -0.01em; }
  p { margin: 0 0 1rem; line-height: 1.55; color: #424851; }
  .knap { display: inline-block; margin-top: 0.5rem; background: #c2683f; color: #fff; border: 0;
    border-radius: 0.5rem; padding: 0.7rem 1.4rem; font-size: 1rem; font-weight: 600; cursor: pointer; text-decoration: none; }
  .knap:hover { background: #a9522f; }
  .knap:focus-visible { outline: 2px solid #c2683f; outline-offset: 2px; }
  .lille { font-size: 0.85rem; color: #656e7a; margin: 1.25rem 0 0; }
  .lille a { color: #8a4028; }
  footer { text-align: center; font-size: 0.75rem; color: #848d98; padding: 1rem; }
</style>
</head>
<body>
<header><div class="ramme"><span class="logo">Zeekr Garage</span><span class="tag">${t.tagline}</span></div></header>
<main>
  <div class="kort">
    <div class="streg"></div>
    <div class="indhold">
      <div class="ikon" aria-hidden="true">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#c2683f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
      </div>
      <h1>${t.titel}</h1>
      <p>${brod}</p>
      <a class="knap" href="" onclick="location.reload();return false;">${t.knap}</a>
      <p class="lille">${t.auto}<br>${t.kontakt} <a href="mailto:kontakt@zeekr-garage.dk">kontakt@zeekr-garage.dk</a></p>
    </div>
  </div>
</main>
<footer>Zeekr Garage</footer>
</body>
</html>`;
}
