import { unstable_cache } from 'next/cache';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseOffentlig } from '@/lib/supabase/offentlig';
import { FORUM_CACHE_SEKUNDER, FORUM_CACHE_TAG } from '@/lib/forum-cache-tag';
import {
  getForumGrupper,
  getIndlaeg,
  getKategori,
  getKategoriListe,
  getModelEjerTal,
  getNyesteTraadeForside,
  getTraad,
  getTraadAabningsTekst,
  getTraade,
} from '@/lib/forum';
import { getForumRegler } from '@/lib/forum-regler';
import { getSoftwareHistorikPerModel } from '@/lib/ota';
import type { UiSprog } from '@/lib/i18n/sprog';

// P49: cachede udgaver af de dyre, OFFENTLIGE forum-opslag.
//
// Hvorfor ikke hele siden (ISR): alle forumsider læser sprog-cookie og login
// (hentSprog, adminKontekst) og er derfor dynamiske - samme URL ser forskellig
// ud pr. sprog og pr. bruger. I stedet caches selve DB-opslagene, som er ens
// for alle: nøglen er funktionsnavn + argumenter (sprog, slug, id ...), så
// hvert sprog har sin egen post. Alt pr. bruger (rolle, moderator-knapper,
// "mig med", notifikationer) hentes stadig live på hver visning.
//
// Friskhed: hver skrivning kalder revaliderForumCache() (lib/forum-cache-tag.ts),
// og Next henter så frisk ved næste visning. TTL'en er kun et sikkerhedsnet
// (Studio, visningstal). Admin-siderne (Værkstedet) bruger stadig de live
// funktioner i lib/forum.ts direkte.

class IkkeCachebar extends Error {
  constructor(public resultat: unknown) {
    super('p49: opslaget fejlede - gemmes ikke i cachen');
  }
}

function cachet<A extends unknown[], R>(
  navn: string,
  fn: (sb: SupabaseClient, ...args: A) => Promise<R>,
): (...args: A) => Promise<R> {
  const c = unstable_cache(
    async (...args: A): Promise<R> => {
      const { sb, fejlet } = supabaseOffentlig();
      const r = await fn(sb, ...args);
      // Et fejlet opslag (netværk/5xx) må ikke ligge i cachen som "tomt":
      // kast, så unstable_cache ikke gemmer det, og giv svaret videre udenfor.
      if (fejlet()) throw new IkkeCachebar(r);
      return r;
    },
    ['p49', navn],
    { tags: [FORUM_CACHE_TAG], revalidate: FORUM_CACHE_SEKUNDER },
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

export const getForumGrupperCachet = cachet('forum-grupper', (sb, sprog: UiSprog) =>
  getForumGrupper(sprog, sb),
);

export const getKategoriListeCachet = cachet('kategori-liste', (sb, sprog: UiSprog) =>
  getKategoriListe(sprog, sb),
);

export const getKategoriCachet = cachet('kategori', (sb, slug: string, sprog: UiSprog) =>
  getKategori(slug, sprog, sb),
);

// emne: null = alle kategoriens tråde (modelsidens gitter + generelle rum).
export const getTraadeCachet = cachet('traade', (sb, categoryId: string, emne: string | null) =>
  getTraade(categoryId, emne, sb),
);

export const getTraadCachet = cachet('traad', (sb, slug: string, sprog: UiSprog) =>
  getTraad(slug, sprog, sb),
);

export const getIndlaegCachet = cachet('indlaeg', (sb, threadId: string) => getIndlaeg(threadId, sb));

export const getTraadAabningsTekstCachet = cachet('aabningstekst', (sb, threadId: string) =>
  getTraadAabningsTekst(threadId, sb),
);

export const getModelEjerTalCachet = cachet('ejertal', (sb) => getModelEjerTal(sb));

export const getForumReglerCachet = cachet('regler', (sb, sprog: UiSprog) => getForumRegler(sprog, sb));

// Modelsidens "Nyeste OS"-note: kun model-slug -> nyeste version (lille svar).
// P66d: + OTA'ens id, så "Nyeste OS"-boksen i model-forummet åbner præcis den
// version på /software (som forsidens OTA-stribe). Ny cache-nøgle, da formen er ændret.
export const getNyesteOsPrModelCachet = cachet(
  'nyeste-os-v2',
  async (sb): Promise<Record<string, { version: string; id: string } | null>> => {
    const historik = await getSoftwareHistorikPerModel(sb);
    return Object.fromEntries(
      historik.map((m) => {
        const u = m.opdateringer[0];
        return [m.slug, u ? { version: u.version, id: u.id } : null];
      }),
    );
  },
);

// P66e: forsidens "Nyeste i forummet" (pr. sprog pga. rummets navn). Samme tag
// som resten af forummet, så et nyt svar/en ny tråd ses ved næste visning.
export const getNyesteTraadeForsideCachet = cachet('forside-nyeste', (sb, sprog: UiSprog) =>
  getNyesteTraadeForside(sprog, 5, sb),
);
