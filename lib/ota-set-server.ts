// 8-12: hvilke punkter på listerne efter OTA har den indloggede set? Server-only.
// Fejler kaldet (fx før migrationen er kørt), tælles alt som nyt - som før.
import { supabaseServer } from '@/lib/supabase/server';
import { otaListeNoegler, type OtaSvarLister } from '@/lib/ota-svar-lister';

export async function hentOtaSet(userId: string, l: OtaSvarLister): Promise<Set<string>> {
  const noegler = otaListeNoegler(l);
  if (noegler.length === 0) return new Set();
  try {
    const { data, error } = await supabaseServer()
      .from('vaerksted_ota_set')
      .select('noegle')
      .eq('user_id', userId)
      .in('noegle', noegler);
    if (error || !data) return new Set();
    return new Set(data.map((r: { noegle: string }) => r.noegle));
  } catch {
    return new Set();
  }
}
