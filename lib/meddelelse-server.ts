// P98: den meddelelse den indloggede skal se nu (eller null). Server-only.
// Fejler kaldet (fx før migrationen er kørt), vises der bare ingen linje.
import { supabaseServer } from '@/lib/supabase/server';
import { dkIdag } from '@/lib/meddelelse';

export type MinMeddelelse = { threadId: string; titel: string; href: string };

export async function hentMinMeddelelse(): Promise<MinMeddelelse | null> {
  try {
    const { data, error } = await supabaseServer().rpc('min_meddelelse', { p_idag: dkIdag() });
    if (error || !data || !Array.isArray(data) || data.length === 0) return null;
    const r = data[0] as { thread_id: string; titel: string; traad_slug: string; kategori_slug: string };
    return { threadId: r.thread_id, titel: r.titel, href: `/forum/${r.kategori_slug}/${r.traad_slug}` };
  } catch {
    return null;
  }
}
