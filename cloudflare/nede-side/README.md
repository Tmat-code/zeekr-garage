# P69 - Nede-side (Cloudflare Worker `zeekr-nede`)

Worker'en ligger i Cloudflare under Workers & Pages -> `zeekr-nede`. Denne mappe er kun en kopi af koden.

- **Ruter:** `zeekr-garage.dk/*` og `www.zeekr-garage.dk/*`, begge på "Fail open". `api.` og `video.` har ingen rute.
- **Normalt:** alt sendes videre til Pixa uændret.
- **Pixa svarer ikke** (502/503/504/52x/530 eller fejl): nede-side på da/sv/en, status 503 + `Retry-After: 60`. `/api/...` får JSON.
- **Kontakt:** variablen `VEDLIGEHOLD` (`1` = nede-side for alle, `0` = slået fra).
- **Gratis:** Workers Free = 100.000 forespørgsler/døgn. Over grænsen springes Worker'en over (Fail open).

## Slå vedligeholdelse til/fra
Cloudflare -> Workers & Pages -> `zeekr-nede` -> Settings -> Variables and secrets -> blyanten ved `VEDLIGEHOLD` -> `1` (til) eller `0` (fra) -> Deploy/Gem. Virker efter få sekunder.

## Ret koden
Ret `worker.js` her, og indsæt den i Cloudflare (`zeekr-nede` -> Edit code -> Deploy). Variablen bevares.

## Slå hele Worker'en fra
Cloudflare -> zeekr-garage.dk -> Workers Routes -> slet de to ruter. Så kører siden som før P69.
