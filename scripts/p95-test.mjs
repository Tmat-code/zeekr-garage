// P95: test af hvilke tråde der står i forsidens "Nyeste i forummet".
// Kør: npx esbuild lib/forside-forum.ts --format=esm --outdir=/tmp/p95
//      node scripts/p95-test.mjs /tmp/p95
const dir = process.argv[2];
const { medPaaForsiden, adminGraense } = await import(`${dir}/forside-forum.js`);

let ok = 0, fejl = 0;
const t = (navn, fik, vent) => {
  if (fik === vent) ok++; else { fejl++; console.log(`FEJL ${navn}: fik ${fik} ventede ${vent}`); }
};

const NU = new Date('2026-12-06T12:00:00Z');
const tr = (kategoriSlug, is_pinned, created_at) => ({ kategoriSlug, is_pinned, created_at });

t('almindelig tråd', medPaaForsiden(tr('guider', false, '2026-01-01T00:00:00Z'), NU), true);
t('almindelig tråd i Nyt fra admin, gammel', medPaaForsiden(tr('nyt-fra-admin', false, '2026-01-01T00:00:00Z'), NU), true);
t('regler aldrig', medPaaForsiden(tr('regler', false, '2026-12-06T11:00:00Z'), NU), false);
t('regler fastgjort aldrig', medPaaForsiden(tr('regler', true, '2026-12-06T11:00:00Z'), NU), false);
t('fastgjort admin, i dag', medPaaForsiden(tr('nyt-fra-admin', true, '2026-12-06T10:00:00Z'), NU), true);
t('fastgjort admin, 6 dage 23 t', medPaaForsiden(tr('nyt-fra-admin', true, '2026-11-29T13:00:00Z'), NU), true);
t('fastgjort admin, præcis 7 dage', medPaaForsiden(tr('nyt-fra-admin', true, '2026-11-29T12:00:00Z'), NU), true);
t('fastgjort admin, 7 dage + 1 min', medPaaForsiden(tr('nyt-fra-admin', true, '2026-11-29T11:59:00Z'), NU), false);
t('fastgjort admin, 30 dage', medPaaForsiden(tr('nyt-fra-admin', true, '2026-11-06T12:00:00Z'), NU), false);
t('fastgjort anden kategori, i dag', medPaaForsiden(tr('praesenter-dig', true, '2026-12-06T10:00:00Z'), NU), false);
t('fastgjort modelforum, i dag', medPaaForsiden(tr('zeekr-7gt', true, '2026-12-06T10:00:00Z'), NU), false);
t('ingen kategori', medPaaForsiden(tr(null, false, '2026-12-06T10:00:00Z'), NU), false);
t('grænse = nu - 7 dage', adminGraense(NU).toISOString(), '2026-11-29T12:00:00.000Z');

console.log(`p95: ${ok} ok, ${fejl} fejl`);
process.exit(fejl ? 1 : 0);
