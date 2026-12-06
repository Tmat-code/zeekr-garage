// P95: hvilke tråde må stå i forsidens "Nyeste i forummet". Ren logik (ingen
// DB), så den kan testes (`scripts/p95-test.mjs`). Ingen migration -
// is_pinned/created_at findes allerede på forum_threads.
//
// Regler (Torben 6-12, bygger på P66e):
//  - Community-regler (`regler`) står aldrig med.
//  - Fastgjorte tråde holdes ude (så velkomst-trådene ikke står der for altid) -
//    UNDTAGEN en fastgjort tråd i "Nyt fra admin": den står med de første 7 dage
//    efter den blev oprettet, sorteret som de andre (seneste aktivitet), og
//    falder derefter ud af sig selv.
//  - Fjernede tråde er allerede ude i forespørgslen.

export const FORSIDE_UDELAD_KATEGORIER = ['regler'];
export const FORSIDE_ADMIN_KATEGORI = 'nyt-fra-admin';
export const FORSIDE_ADMIN_DAGE = 7;
const DAG_MS = 24 * 60 * 60 * 1000;

// Tidligste oprettelse en fastgjort admin-tråd må have for at stå med nu.
export function adminGraense(nu: Date = new Date()): Date {
  return new Date(nu.getTime() - FORSIDE_ADMIN_DAGE * DAG_MS);
}

export function medPaaForsiden(
  t: { is_pinned: boolean; created_at: string; kategoriSlug: string | null | undefined },
  nu: Date = new Date(),
): boolean {
  if (!t.kategoriSlug || FORSIDE_UDELAD_KATEGORIER.includes(t.kategoriSlug)) return false;
  if (!t.is_pinned) return true;
  if (t.kategoriSlug !== FORSIDE_ADMIN_KATEGORI) return false;
  return new Date(t.created_at).getTime() >= adminGraense(nu).getTime();
}
