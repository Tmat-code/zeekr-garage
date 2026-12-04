# Video-arbejder (P59)

Omkoder forum-videoer for Zeekr Garage. Kører på Pixa som egen ressource i Coolify.

1. Browseren uploader originalen direkte til den private R2-spand `zeekr-video-upload`.
2. Arbejderen tager ét job ad gangen (`video_tag_job`), henter originalen, omkoder
   til H.264 MP4 (720p, max 30 fps, max 60 s, AAC, ingen metadata/GPS), laver et
   stillbillede og lægger begge i den offentlige spand `zeekr-video`
   (https://video.zeekr-garage.dk). Originalen slettes.
3. Ca. hvert 10. min: `video_oprydning` (uploads der aldrig blev brugt) + tøm
   `video_sletninger` (fjernede videoer) i R2.

Ingen video går gennem tunnelen. Midlertidige filer ligger i `/arbejde` (volume
på disken), ikke i `/tmp` (= RAM på Pixa).

4. P61: én gang pr. nat (fra ca. kl. 04 dansk tid) rydder den forældreløse
   billed-filer (forum/meld/avatar/besked) med samme regler som knappen i
   Værkstedet. Over 50 filer = intet slettes. Status gemmes i den private
   storage-bucket `drift` (`billed-oprydning.json`) og vises i Værkstedet.
   Kode: `billed-oprydning.mjs`.

## Coolify

- Ny ressource fra repoet, base directory `/video-worker`, build pack Dockerfile.
- Ingen port, intet domæne (den kalder kun ud).
- Persistent storage: volume på `/arbejde`.
- Ressourcegrænser: **CPU 2**, hukommelse 1536 MB (målt: højst ca. 470 MB).
- Én instans (køen er bygget til ét job ad gangen).

## Miljøvariabler

| Navn | Værdi |
|---|---|
| `SUPABASE_URL` | samme som appens `SUPABASE_INTERNAL_URL` (eller `https://api.zeekr-garage.dk`) |
| `SUPABASE_SERVICE_ROLE_KEY` | samme som appens |
| `R2_ENDPOINT` | `https://a40ae6419b1851d08eaee5e1c82b2ece.eu.r2.cloudflarestorage.com` |
| `R2_ACCESS_KEY_ID` | R2-API-nøglen (Torben sætter den selv) |
| `R2_SECRET_ACCESS_KEY` | R2-API-nøglen (Torben sætter den selv) |

Valgfrie: `R2_UPLOAD_BUCKET` (`zeekr-video-upload`), `R2_PUBLIC_BUCKET`
(`zeekr-video`), `INTERVAL_SEK` (10), `OPRYDNING_MIN` (10),
`BILLED_OPRYD_TIME` (4), `BILLED_OPRYD_LOFT` (50),
`UBEKRAEFTET_DAGE` (7, mindst 2) og `UBEKRAEFTET_LOFT` (20) - P75b: ubekræftede
konti fjernes efter 7 dage; findes flere end loftet på én gang, slettes intet.
`PAAMINDELSE` (`fra`) - P79: én påmindelse (bekræft-mailen med nyt link) til
ubekræftede konti efter `PAAMINDELSE_TIMER` (48) timer, højst `PAAMINDELSE_LOFT`
(5) pr. kørsel. `fra` = intet sendes, `til` = alle, en komma-liste med mails =
kun dem (test).
Kun til test (skal IKKE stå til daglig): `BILLED_OPRYD_VED_START=1` (kør ved
hver start), `BILLED_OPRYD_MIN_ALDER_TIMER` (aldrig under 1).

Oprettet 1-12-2026 som `zeekr-video-worker`. Coolify lægger selv et sslip-domæne på - harmløst (arbejderen lytter ikke).

## Cloudflare-cache

Færdige filer sendes med `immutable` (1 år). En Cache Rule på zonen (`P59 videoer - max 2 timer i Cloudflare-cache`, Edge TTL 7200 s) sikrer, at en fjernet video forsvinder fra Cloudflares cache inden for ca. 2 timer. Hurtigere: Caching -> Configuration -> Custom Purge -> Hostname `video.zeekr-garage.dk`.

Loggen viser ved start `zscale (HDR): ja`. Står der NEJ, vil iPhone-videoer se
blege ud - så skal image'et have en ffmpeg med libzimg.
