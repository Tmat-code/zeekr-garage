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

// 9-12 (Torben: "prik ved Forum, men kan ikke se hvilken tråd"): prikken i
// menuen skal følge SAMME regel som /forum - kun ulæst i rum, der vises på
// forummets liste. Ellers kunne en tråd i et skjult/arkiveret rum tænde
// prikken uden at kunne findes.
export async function harSynligForumNyt(): Promise<boolean> {
  const l = await hentUlaest();
  if (!l || l.length === 0) return false;
  try {
    const { getForumGrupperCachet } = await import('@/lib/forum-cache');
    const { hentSprog } = await import('@/lib/i18n/server');
    const grupper = await getForumGrupperCachet(await hentSprog());
    const synlige = new Set(grupper.flatMap((g) => g.kategorier.map((k) => k.id)));
    return l.some((u) => synlige.has(u.kategoriId));
  } catch {
    return false;
  }
}
