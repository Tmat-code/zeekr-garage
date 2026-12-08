import type { MetadataRoute } from 'next';
import { SITE_ORIGIN, supabaseAnonym } from '@/lib/seo';
import { UI_SPROG } from '@/lib/i18n/sprog';
import { bygSitemap, type RaaEvent, type RaaKategori, type RaaOta, type RaaMelding, type RaaTraad } from '@/lib/sitemap-kerne';

// P46: sitemap.xml. Hentes pr. request (Google henter den sjældent), så nye
// meldinger/tråde er med med det samme og bygget aldrig rører databasen.
export const dynamic = 'force-dynamic';

const SIDE = 1000; // PostgREST max-rows
const LOFT = 45000; // under sitemap-grænsen på 50.000 URL'er

// Henter alle rækker side for side. Fejl -> det der er hentet indtil da (en
// sitemap uden meldinger er bedre end en 500).
async function alle<T>(hent: (fra: number, til: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<{ rows: T[]; fejl: boolean }> {
  const rows: T[] = [];
  for (let fra = 0; fra < LOFT; fra += SIDE) {
    const { data, error } = await hent(fra, fra + SIDE - 1);
    if (error) return { rows, fejl: true };
    const del = (data ?? []) as T[];
    rows.push(...del);
    if (del.length < SIDE) break;
  }
  return { rows, fejl: false };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const sb = supabaseAnonym();
  if (!sb) return bygSitemap(SITE_ORIGIN, { meldinger: [], kategorier: [], traade: [], events: [] });

  const [meldinger, kategorier, traade, events, otaRaa] = await Promise.all([
    // P43: sammenlagte dubletter er skjult overalt - også her.
    alle<RaaMelding>((fra, til) =>
      sb
        .from('issues')
        .select('id, updated_at, created_at, sammenlagt_i')
        .is('sammenlagt_i', null)
        .order('created_at', { ascending: false })
        .range(fra, til),
    ),
    alle<RaaKategori>((fra, til) =>
      sb
        .from('forum_categories')
        .select('slug, created_at')
        .order('group_order', { ascending: true })
        .order('display_order', { ascending: true })
        .range(fra, til),
    ),
    alle<RaaTraad>((fra, til) =>
      sb
        .from('forum_threads')
        .select('slug, last_post_at, updated_at, is_removed, emne, kategori:forum_categories ( slug )')
        .eq('is_removed', false)
        .order('last_post_at', { ascending: false })
        .range(fra, til),
    ),
    alle<RaaEvent>((fra, til) =>
      sb.from('events').select('slug, updated_at').order('starts_at', { ascending: true }).range(fra, til),
    ),
    // 8-12: en side pr. OTA-version pr. (ikke-arkiveret) model.
    alle<{ version: string; released_at: string | null; created_at: string | null; software_update_models: { model: { slug: string; archived: boolean } | null }[] | null }>((fra, til) =>
      sb
        .from('software_updates')
        .select('version, released_at, created_at, software_update_models ( model:models ( slug, archived ) )')
        .order('released_at', { ascending: false })
        .range(fra, til),
    ),
  ]);
  const ota: RaaOta[] = otaRaa.rows.flatMap((r) =>
    (r.software_update_models ?? [])
      .filter((sm) => sm.model && !sm.model.archived)
      .map((sm) => ({ version: r.version, modelSlug: sm.model!.slug, released_at: r.released_at ?? r.created_at })),
  );

  for (const [navn, r] of Object.entries({ meldinger, kategorier, traade, events, ota: otaRaa })) {
    if (r.fejl) console.error(`[sitemap] kunne ikke hente ${navn} (delvis sitemap)`);
  }

  return bygSitemap(
    SITE_ORIGIN,
    {
      meldinger: meldinger.rows,
      kategorier: kategorier.rows,
      traade: traade.rows,
      events: events.rows,
      ota,
    },
    UI_SPROG, // 8-12: sprog-udgaver (hreflang)
  );
}
