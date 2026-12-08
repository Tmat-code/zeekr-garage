// Hjemmeskærms-boksen (8-12): skal den skjules for den indloggede konto?
// Server-only. Fejler kaldet (fx før migrationen er kørt), vises boksen som
// før - kun browserens egen hukommelse gælder så.
import { supabaseServer } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/queries';
import { kontoSkjult } from '@/lib/hjem-boks';

export type HjemBoksKonto = { userId: string; skjul: boolean };

export async function hentHjemBoksKonto(): Promise<HjemBoksKonto | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  try {
    const { data, error } = await supabaseServer()
      .from('hjem_boks')
      .select('har_webapp, vis_ikke_igen, ikke_foer')
      .eq('user_id', user.id)
      .maybeSingle();
    if (error || !data) return { userId: user.id, skjul: false };
    const skjul = kontoSkjult(
      { harWebapp: !!data.har_webapp, visIkkeIgen: !!data.vis_ikke_igen, ikkeFoer: data.ikke_foer ?? null },
      Date.now(),
    );
    return { userId: user.id, skjul };
  } catch {
    return { userId: user.id, skjul: false };
  }
}
