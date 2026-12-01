// P61: læs status for den automatiske billed-oprydning (server, kun admin-siden).
// Video-arbejderen gemmer en lille json-fil i den PRIVATE bucket 'drift' efter
// hver natlig kørsel (video-worker/billed-oprydning.mjs). Bucketen har ingen
// policies, så den læses med service-rollen. Ingen migration.
import { supabaseService } from '@/lib/supabase/service';
import { beskrivAutoOprydning, type AutoOprydningStatus, type AutoOprydningVisning } from '@/lib/auto-oprydning-tekst';

export const DRIFT_BUCKET = 'drift';
export const STATUS_FIL = 'billed-oprydning.json';

export async function hentAutoOprydning(): Promise<AutoOprydningVisning> {
  try {
    const { data, error } = await supabaseService().storage.from(DRIFT_BUCKET).download(STATUS_FIL);
    if (error || !data) return beskrivAutoOprydning(null); // ikke kørt endnu (bucket/fil findes ikke)
    const s = JSON.parse(await data.text()) as AutoOprydningStatus;
    return beskrivAutoOprydning(s);
  } catch {
    return { tekst: 'Sidste automatiske oprydning: kunne ikke læse status.', advarsel: true };
  }
}
