import { unstable_cache } from 'next/cache';
import { supabaseService } from '@/lib/supabase/service';
import { beregnVaekst, type Vaekst, type VaekstKonto } from '@/lib/vaekst-kerne';

// P76: tal til "Garagen vokser" på forsiden. Ingen migration: serveren læser
// konto-listen fra GoTrue med service-nøglen (kun bekræftelses-dato + mail
// bruges, og kun til at tælle - intet navn eller mail forlader serveren).
// Caches i 10 min, så forsiden ikke spørger GoTrue ved hver visning.

const SIDE = 1000;
const MAKS_SIDER = 20; // værn: højst 20.000 konti

// P89 bruger den også (tæller slettede konti til "Brugere i alt" i Værkstedet).
export async function hentKonti(): Promise<VaekstKonto[]> {
  const sb = supabaseService();
  const alle: VaekstKonto[] = [];
  for (let side = 1; side <= MAKS_SIDER; side++) {
    const { data, error } = await sb.auth.admin.listUsers({ page: side, perPage: SIDE });
    if (error) throw new Error(`p76: listUsers fejlede: ${error.message}`);
    const brugere = data?.users ?? [];
    for (const u of brugere) alle.push({ email: u.email, email_confirmed_at: u.email_confirmed_at });
    if (brugere.length < SIDE) break;
  }
  return alle;
}

const cachet = unstable_cache(
  async (): Promise<Vaekst> => beregnVaekst(await hentKonti()),
  ['p76-vaekst'],
  { revalidate: 600, tags: ['p76-vaekst'] },
);

// null = kunne ikke hentes (så vises boksen bare ikke - forsiden må aldrig vælte).
export async function getVaekstCachet(): Promise<Vaekst | null> {
  try {
    return await cachet();
  } catch (e) {
    console.error(e);
    return null;
  }
}
