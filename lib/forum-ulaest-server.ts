import { hentBruger, supabaseServer } from '@/lib/supabase/server';
import { fraRpc, type UlaestTraad } from '@/lib/forum-ulaest';

// P102: den indloggedes tråde med nyt (null = logget ud -> siden er som før).
// Ikke cachet - det er pr. person. Fejler kaldet (fx før migrationen), vises
// der bare ingen tal.
export async function hentUlaest(): Promise<UlaestTraad[] | null> {
  const user = await hentBruger();
  if (!user) return null;
  try {
    const { data, error } = await supabaseServer().rpc('p102_ulaest');
    if (error) return [];
    return fraRpc(data);
  } catch {
    return [];
  }
}
