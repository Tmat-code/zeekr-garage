import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { cache } from 'react';
import type { User } from '@supabase/supabase-js';

// Server-side Supabase-klient (auth-bevidst, cookie-baseret session).
// Bruger den INTERNE URL hvis sat (hurtig, paa Pixas Docker-netvaerk) - ellers
// den offentlige. Samme instans => samme JWT, saa login validerer uanset hvilken.
const SUPABASE_URL =
  process.env.SUPABASE_INTERNAL_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export function supabaseServer() {
  const cookieStore = cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    // Skal matche browser-klientens storageKey (client.ts), ellers finder
    // serveren ikke session-cookien naar URL'erne er forskellige.
    auth: { storageKey: 'sb-zeekr-garage-auth' },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options?: any }[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Kaldt fra en Server Component (kan ikke saette cookies) - ignoreres.
          // Session-opdatering sker i middleware/route handlers.
        }
      },
    },
  });
}

// P49: den indloggede bruger - ÉT GoTrue-kald pr. request i stedet for ét pr.
// hjælper (layout, header, sprog, rolle, notifikations-tal og siden kaldte hver
// for sig sb.auth.getUser(), dvs. 4-6 kald pr. side for en indlogget bruger,
// hver med et opslag i auth-tabellerne). Stadig getUser() - altså valideret mod
// GoTrue, ikke bare en cookie der læses lokalt - så sikkerheden er den samme.
// React cache() husker kun inden for én render; i server-actions og route-
// handlere (uden render) kaldes getUser() som før hver gang.
export const hentBruger = cache(async (): Promise<User | null> => {
  try {
    const {
      data: { user },
    } = await supabaseServer().auth.getUser();
    return user ?? null;
  } catch {
    return null;
  }
});

// P49: den indloggede brugers egen profil-række (rolle, visningsnavn, sprog) -
// ét opslag pr. request, delt af adminKontekst() og hentSprog(). Mangler
// sprog-kolonnen (meget gammel DB), hentes uden. null = ikke indlogget/fejl.
export type MinProfil = { role: string | null; display_name: string | null; sprog: string | null };

export const hentMinProfil = cache(async (): Promise<MinProfil | null> => {
  const user = await hentBruger();
  if (!user) return null;
  try {
    const sb = supabaseServer();
    const hent = (cols: string) => sb.from('profiles').select(cols).eq('id', user.id).maybeSingle();
    let { data, error } = await hent('role, display_name, sprog'); // i18n-ok (kolonner)
    if (error && String(error.message ?? '').includes('sprog')) ({ data, error } = await hent('role, display_name')); // i18n-ok (kolonner)
    if (error || !data) return null;
    const r = data as any;
    return { role: r.role ?? null, display_name: r.display_name ?? null, sprog: r.sprog ?? null };
  } catch {
    return null;
  }
});
