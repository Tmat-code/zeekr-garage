import { supabaseService } from '@/lib/supabase/service';
import { hentKonti } from '@/lib/vaekst';
import {
  beregnSlettede,
  erSlettetMail,
  P89_HANDLINGER,
  type LogRaekke,
  type Slettede,
} from '@/lib/forladt-kerne';

// P89: tal for slettede konti (Værkstedet -> Aktivitet). Ingen migration:
// moderation_log kan kun læses af superadmin (RLS), men tallene skal vises for
// hele staben - så serveren tæller med service-nøglen. Kun handling, konto-id og
// tidspunkt hentes; intet navn eller nogen mail forlader serveren.

const SIDE = 1000;
const MAKS_SIDER = 50; // værn: højst 50.000 rækker

async function hentLog(): Promise<LogRaekke[]> {
  const sb = supabaseService();
  const alle: LogRaekke[] = [];
  for (let side = 0; side < MAKS_SIDER; side++) {
    const { data, error } = await sb
      .from('moderation_log')
      .select('handling, maal_id, created_at')
      .in('handling', P89_HANDLINGER)
      .order('created_at', { ascending: true })
      .range(side * SIDE, side * SIDE + SIDE - 1);
    if (error) throw new Error(`p89: moderation_log fejlede: ${error.message}`);
    const r = (data ?? []) as LogRaekke[];
    alle.push(...r);
    if (r.length < SIDE) break;
  }
  return alle;
}

// null = kunne ikke hentes (så viser boksen en kort besked - siden vælter aldrig).
export async function getSlettede(): Promise<Slettede | null> {
  try {
    return beregnSlettede(await hentLog());
  } catch (e) {
    console.error(e);
    return null;
  }
}

// Antal konti med @slettet.invalid-mail (forladt garagen eller anonymiseret).
// null = kunne ikke hentes.
export async function getAntalSlettedeKonti(): Promise<number | null> {
  try {
    const konti = await hentKonti();
    return konti.filter((k) => erSlettetMail(k.email)).length;
  } catch (e) {
    console.error(e);
    return null;
  }
}
