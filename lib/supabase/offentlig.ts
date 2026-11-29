import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// P49: cookie-løs anon-klient til de DELTE, cachede forum-opslag.
//
// Bruges KUN inde i unstable_cache (lib/forum-cache.ts) og KUN til tabeller,
// hvor RLS giver anon og authenticated præcis samme svar (select using (true):
// forum_categories, forum_threads, forum_posts, forum_post_images,
// forum_link_previews, forum_rules, profiles, cars, confirmations, models,
// variants, software_updates). Så er det cachede svar det samme, uanset hvem
// der spørger, og ingen brugers session kan sive ind i et delt cache-svar.
// Alt der afhænger af hvem man er (rolle, notifikationer, egne biler), hentes
// stadig live med supabaseServer().
//
// `fejlet()` fortæller, om et kald undervejs fejlede på en måde, der IKKE må
// caches (netværk, 5xx, 401/403/408/429). Forum-funktionerne sluger deres fejl
// og giver tomme lister; uden dette flag ville et kortvarigt DB-hik blive
// gemt som "ingen tråde" i op til et minut.
const SUPABASE_URL =
  process.env.SUPABASE_INTERNAL_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

const IKKE_CACHEBAR_STATUS = new Set([401, 403, 408, 429]);

export function supabaseOffentlig(): { sb: SupabaseClient; fejlet: () => boolean } {
  let fejl = false;
  const overvaagetFetch: typeof fetch = async (input, init) => {
    try {
      const res = await fetch(input, init);
      if (res.status >= 500 || IKKE_CACHEBAR_STATUS.has(res.status)) fejl = true;
      return res;
    } catch (e) {
      fejl = true;
      throw e;
    }
  };
  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: overvaagetFetch },
  });
  return { sb, fejlet: () => fejl };
}
