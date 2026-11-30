import { cache } from 'react';
import { supabaseServer, hentBruger, medBekraeftetBruger } from '@/lib/supabase/server';
import type { Notifikation } from '@/lib/types';
import { NOTIF_KOLONNER } from '@/lib/notif-tekst';

// Antal ulaeste notifikationer for den indloggede bruger (til badge ved SSR,
// saa klokken ikke blinker tom foer klienten har hentet). 0 hvis ikke logget ind.
// P52: cache() pr. request, så root-layoutet kan starte opslaget tidligt
// ("preload") og Header genbruger det samme svar.
export const getUlaestAntal = cache(async (): Promise<number> => {
  const sb = supabaseServer();
  // P52: tallet hentes samtidig med getUser() (ikke bagefter); bruges kun,
  // når GoTrue bekræfter brugeren. RLS ("kun egne") gælder som før.
  const res = await medBekraeftetBruger(async (id) => {
    const { count } = await sb
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('modtager_id', id)
      .eq('er_laest', false);
    return count ?? 0;
  });
  return res?.data ?? 0;
});

// De nyeste notifikationer for den indloggede bruger (til dropdown-listen).
// RLS sikrer "kun egne" - filteret her er bare for tydelighed/indeks.
export async function getNotifikationer(limit = 15): Promise<Notifikation[]> {
  const sb = supabaseServer();
  const user = await hentBruger(); // P49: ét GoTrue-kald pr. request
  if (!user) return [];

  const { data } = await sb
    .from('notifications')
    .select(NOTIF_KOLONNER)
    .eq('modtager_id', user.id)
    .order('created_at', { ascending: false })
    .limit(limit);

  return (data ?? []).map((r: any) => ({
    id: r.id,
    type: r.type,
    tekst: r.tekst,
    params: r.params ?? null,
    href: r.href,
    erLaest: r.er_laest ?? false,
    createdAt: r.created_at,
  }));
}

// Første side til /notifikationer-siden (SSR, ingen tom-blink). Henter én side
// (laeste + ulaeste, nyeste foerst) + det praecise total til "viser X af Y" +
// ulaest-tallet til at vise/skjule "Markér alle læst". Klienten pagineres
// videre via range + exact count (samme afkortnings-vej som P16/P20/P24).
export type NotifikationSide = {
  items: Notifikation[];
  total: number;
  ulaest: number;
};

export async function getNotifikationerSide(limit = 20): Promise<NotifikationSide> {
  const sb = supabaseServer();
  const user = await hentBruger(); // P49: ét GoTrue-kald pr. request
  if (!user) return { items: [], total: 0, ulaest: 0 };

  const [{ data, count }, { count: ulaest }] = await Promise.all([
    sb
      .from('notifications')
      .select(NOTIF_KOLONNER, { count: 'exact' })
      .eq('modtager_id', user.id)
      .order('created_at', { ascending: false })
      .range(0, limit - 1),
    sb
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('modtager_id', user.id)
      .eq('er_laest', false),
  ]);

  return {
    items: (data ?? []).map((r: any) => ({
      id: r.id,
      type: r.type,
      tekst: r.tekst,
      params: r.params ?? null,
      href: r.href,
      erLaest: r.er_laest ?? false,
      createdAt: r.created_at,
    })),
    total: count ?? 0,
    ulaest: ulaest ?? 0,
  };
}
