# P84 - bugherrer.dk som fast kopi

Bugherrer-appen på Pixa kan slukkes, uden at bugherrer.dk forsvinder.

- **Kopien:** Cloudflare Pages-projektet `bugherrer-arkiv` (https://bugherrer-arkiv.pages.dev), Direct Upload, gratis.
  Indholdet er zip'en fra bugherrer-admin -> "🗄️ Arkiv-kopi (zip)" (`/api/admin/arkiv`).
- **Worker:** `bugherrer-kopi` (koden: `worker.js`) på ruten `bugherrer.dk/*`, "Fail open".
  Pixa først; svarer Pixa ikke (502/503/504/52x/530 eller fejl), vises samme side fra kopien
  med headeren `x-bugherrer: kopi`. Variablen `KUN_KOPI=1` springer Pixa over.
  www.bugherrer.dk omdirigeres af Cloudflare til bugherrer.dk og virker også uden appen.
- **Slukning:** n8n-workflowet "Bugherrer - sluk app 15-1-2027 (P84)" (id `KcsrejUVeR8NkVh9`,
  `n8n-sluk-bugherrer.json` er en kopi uden credential-id). Kører 15-1 kl. 03.40 og stopper appen via
  Coolify-API (`POST /api/v1/applications/pxyx2cwchfcukslle76fzv4n/stop`, credential "Header Auth account"
  = Coolify-tokenet) KUN hvis `kopi.json` på Pages er taget efter 31-12-2026 og datoen er nået.

## Ny kopi (fx P84b i januar)
1. Log ind på bugherrer.dk/admin -> klik "🗄️ Arkiv-kopi (zip)".
2. Cloudflare -> Workers & Pages -> `bugherrer-arkiv` -> "Create deployment" -> træk zip'en ind -> Deploy.
3. Tjek https://bugherrer-arkiv.pages.dev/kopi.json (`taget` = i dag, `lukket` = true).

## Fortryd
- Appen tilbage: Coolify -> bugherrer -> Deploy (eller n8n-noden "Start bugherrer igen").
- Kopien helt væk: slet ruten `bugherrer.dk/*` under Worker'en `bugherrer-kopi` -> Domains.
- Slukningen aflyst: n8n -> workflowet -> Unpublish.
