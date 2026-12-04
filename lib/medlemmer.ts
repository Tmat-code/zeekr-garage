import { unstable_cache } from 'next/cache';
import { supabaseService } from '@/lib/supabase/service';
import { FORUM_CACHE_SEKUNDER, FORUM_CACHE_TAG } from '@/lib/forum-cache-tag';
import { taeller } from '@/lib/vaekst-kerne';

// P82: id'erne på garagens medlemmer (bekræftet, ikke slettet - samme regel som
// medlemstallet, P76). Ingen migration: serveren læser kontolisten fra GoTrue
// med service-nøglen; kun id'er bruges, intet navn eller mail forlader serveren.
// Caches som forum-opslagene (højst 60 sek.), så GoTrue ikke spørges ved hver visning.

const SIDE = 1000;
const MAKS_SIDER = 20; // værn: højst 20.000 konti

const cachet = unstable_cache(
  async (): Promise<string[]> => {
    const sb = supabaseService();
    const ider: string[] = [];
    for (let side = 1; side <= MAKS_SIDER; side++) {
      const { data, error } = await sb.auth.admin.listUsers({ page: side, perPage: SIDE });
      if (error) throw new Error(`p82: listUsers fejlede: ${error.message}`);
      const brugere = data?.users ?? [];
      for (const u of brugere) if (taeller(u)) ider.push(u.id);
      if (brugere.length < SIDE) break;
    }
    return ider;
  },
  ['p82-medlemmer'],
  { revalidate: FORUM_CACHE_SEKUNDER, tags: [FORUM_CACHE_TAG] },
);

// null = kunne ikke hentes (så tæller alle biler som før).
export async function hentMedlemsIder(): Promise<Set<string> | null> {
  try {
    return new Set(await cachet());
  } catch (e) {
    console.error(e);
    return null;
  }
}
