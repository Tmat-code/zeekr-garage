import { unstable_cache } from 'next/cache';
import { supabaseOffentlig } from '@/lib/supabase/offentlig';
import { MELDING_CACHE_SEKUNDER, MELDING_CACHE_TAG } from '@/lib/melding-cache-tag';
import { getComments, getIssueDetalje, getIssues, getVariantFordeling } from '@/lib/queries';
import { medTitelOversaettelserKomplet } from '@/lib/titel-oversaet';
import type { IssueRow, Kommentar } from '@/lib/types';

// P53: cachede udgaver af meldinger-opslagene (samme greb som P49's
// lib/forum-cache.ts). Siderne er stadig dynamiske (sprog-cookie, login), men
// selve DB-opslagene er ens for alle og caches:
//  - getMeldingerCachet(): alle synlige meldinger + titel-oversættelser
//    (forside, /feedback, /meld-dublet-tjekket)
//  - getMeldingCachet(id): én melding + kommentarer + variant-fordeling
//    (+ originalen, hvis meldingen er en sammenlagt P43-dublet)
// Opslagene kører med den cookie-løse anon-klient (RLS select-for-alle på
// issues, issue_models, issue_images, confirmations, comments, models,
// variants, profiles), så ingen brugers session kan sive ind i cachen. Alt pr.
// bruger (mine "mig med", mine biler, login, moderator) hentes stadig live.
//
// Gemmes IKKE: et fejlet opslag (netværk/5xx), en melding der ikke findes
// (så tilfældige id'er ikke fylder cachen), og et svar hvor ikke alle titler
// er oversat endnu (så en ny melding får sin oversatte titel, så snart
// baggrunds-oversættelsen er færdig - uden at vente på TTL'en).

class IkkeCachebar extends Error {
  constructor(public resultat: unknown) {
    super('p53: svaret gemmes ikke i cachen');
  }
}

function cachet<A extends unknown[], R>(
  navn: string,
  fn: (...args: A) => Promise<{ r: R; gem: boolean }>,
): (...args: A) => Promise<R> {
  const c = unstable_cache(
    async (...args: A): Promise<R> => {
      const { r, gem } = await fn(...args);
      if (!gem) throw new IkkeCachebar(r);
      return r;
    },
    ['p53', navn],
    { tags: [MELDING_CACHE_TAG], revalidate: MELDING_CACHE_SEKUNDER },
  );
  return async (...args: A) => {
    try {
      return await c(...args);
    } catch (e) {
      if (e instanceof IkkeCachebar) return e.resultat as R;
      throw e;
    }
  };
}

export const getMeldingerCachet = cachet('meldinger', async () => {
  const { sb, fejlet } = supabaseOffentlig();
  const raa = await getIssues(sb);
  const { issues, komplet } = await medTitelOversaettelserKomplet(raa);
  return { r: issues, gem: !fejlet() && komplet };
});

export type MeldingData = {
  issue: IssueRow | null;
  original: IssueRow | null; // kun for en sammenlagt dublet
  kommentarer: Kommentar[];
  fordeling: { navn: string | null; antal: number }[];
};

export const getMeldingCachet = cachet('melding', async (id: string) => {
  const { sb, fejlet } = supabaseOffentlig();
  const [raa, kommentarer, fordeling] = await Promise.all([
    getIssueDetalje(id, sb),
    getComments(id, sb),
    getVariantFordeling(id, sb),
  ]);
  if (!raa) {
    const tom: MeldingData = { issue: null, original: null, kommentarer: [], fordeling: [] };
    return { r: tom, gem: false };
  }
  const raaOriginal = raa.sammenlagtI ? await getIssueDetalje(raa.sammenlagtI, sb) : null;
  const { issues, komplet } = await medTitelOversaettelserKomplet(
    raaOriginal ? [raa, raaOriginal] : [raa],
  );
  const data: MeldingData = {
    issue: issues[0],
    original: raaOriginal ? issues[1] : null,
    kommentarer,
    fordeling,
  };
  return { r: data, gem: !fejlet() && komplet };
});
