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

// P98 (Torben 6-7/12): fastgjorte "Nyt fra admin"-tråde (de første 7 dage)
// står ØVERST i listen (nyeste først) - de kan ikke længere skubbes ud af nye
// tråde. Resten sorteres efter seneste aktivitet som før. Mobil viser 3: højst
// 2 admin-tråde, så der altid står mindst én almindelig tråd.
export const FORSIDE_MOBIL_ANTAL = 3;
export const FORSIDE_MOBIL_MAKS_ADMIN = 2;

export type ForsideRaekke = {
  is_pinned: boolean;
  created_at: string;
  last_post_at: string;
  kategoriSlug: string | null | undefined;
};

export function ordnForside<T extends ForsideRaekke>(
  raekker: T[],
  antal: number,
  nu: Date = new Date(),
): (T & { fastgjort: boolean; paaMobil: boolean })[] {
  const med = raekker.filter((r) => medPaaForsiden(r, nu));
  const admin = med
    .filter((r) => r.is_pinned)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const oevrige = med
    .filter((r) => !r.is_pinned)
    .sort((a, b) => b.last_post_at.localeCompare(a.last_post_at));
  const liste = [...admin, ...oevrige].slice(0, antal);
  const adminPaaMobil = Math.min(admin.length, FORSIDE_MOBIL_MAKS_ADMIN);
  let adminSet = 0;
  let mobilIalt = 0;
  return liste.map((r) => {
    let paaMobil = false;
    if (mobilIalt < FORSIDE_MOBIL_ANTAL) {
      if (r.is_pinned) {
        if (adminSet < adminPaaMobil) {
          adminSet += 1;
          paaMobil = true;
        }
      } else {
        paaMobil = true;
      }
    }
    if (paaMobil) mobilIalt += 1;
    return { ...r, fastgjort: r.is_pinned, paaMobil };
  });
}
