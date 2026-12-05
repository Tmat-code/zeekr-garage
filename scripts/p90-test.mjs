// P90: test af linjen under ubekræftede konti (lib/ubekraeftet-kerne.ts).
// Kør: npx esbuild lib/ubekraeftet-kerne.ts --format=esm --outdir=/tmp/p90
//      node scripts/p90-test.mjs /tmp/p90
const dir = process.argv[2];
const { dageTilSletning, kortDato, SLET_EFTER_DAGE } = await import(`${dir}/ubekraeftet-kerne.js`);

let ok = 0, fejl = 0;
const t = (navn, fik, vent) => {
  if (JSON.stringify(fik) === JSON.stringify(vent)) ok++;
  else { fejl++; console.log(`FEJL ${navn}: fik ${JSON.stringify(fik)} ventede ${JSON.stringify(vent)}`); }
};

t('7 dage', SLET_EFTER_DAGE, 7);
// "nu" = 5-12-2026 kl. 12.00 dansk tid (11.00 UTC)
const NU = new Date('2026-12-05T11:00:00Z');
t('oprettet i dag -> 7', dageTilSletning('2026-12-05T09:00:00Z', NU), 7);
t('oprettet i går -> 6', dageTilSletning('2026-12-04T15:00:00Z', NU), 6);
t('oprettet 29-11 kl. 12 -> sletning 6-12 -> 1', dageTilSletning('2026-11-29T11:00:00Z', NU), 1);
t('oprettet 28-11 kl. 18 -> sletning 5-12 18.00 -> i dag (0)', dageTilSletning('2026-11-28T17:00:00Z', NU), 0);
t('fristen passeret -> 0', dageTilSletning('2026-11-20T10:00:00Z', NU), 0);
// dansk midnat: oprettet 28-11 23.30 dansk tid (22.30 UTC) -> frist 5-12 23.30 -> i dag
t('dansk midnat 1', dageTilSletning('2026-11-28T22:30:00Z', NU), 0);
// oprettet 29-11 00.30 dansk tid (28-11 23.30 UTC) -> frist 6-12 00.30 -> om 1 dag
t('dansk midnat 2', dageTilSletning('2026-11-28T23:30:00Z', NU), 1);
// sent på dagen: nu 5-12 23.50 dansk tid, frist 6-12 00.10 -> 1 (i morgen)
t('sent på dagen', dageTilSletning('2026-11-28T23:10:00Z', new Date('2026-12-05T22:50:00Z')), 1);
// sommertid -> vintertid (25-10-2026): oprettet 20-10 12.00 dansk (10.00 UTC), nu 26-10 12.00 dansk (11.00 UTC)
t('tidsskifte', dageTilSletning('2026-10-20T10:00:00Z', new Date('2026-10-26T11:00:00Z')), 1);
t('ugyldig dato -> 0', dageTilSletning('noget', NU), 0);

const P = '2026-12-04T15:25:00.123456+00:00';
t('da', kortDato(P, 'da-DK'), '4. dec.');
t('sv', kortDato(P, 'sv-SE'), '4 dec.');
t('en', kortDato(P, 'en-GB'), '4 Dec');
t('nb', kortDato(P, 'nb-NO'), '4. des.');
t('dansk tid over midnat', kortDato('2026-12-04T23:30:00Z', 'da-DK'), '5. dec.');

console.log(`${ok}/${ok + fejl}`);
if (fejl) process.exit(1);
