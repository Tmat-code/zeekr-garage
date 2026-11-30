'use server';

import { hentBruger } from '@/lib/supabase/server';
import { revaliderMeldingCache } from '@/lib/melding-cache-tag';

// P53: kaldes af "Mig med"-knappen (ConfirmButton), der skriver stemmen direkte
// til Supabase fra browseren. Tømmer meldinger-cachen, så det nye tal ses
// straks af alle (også anonyme). Kræver login, så en anonym ikke kan tømme
// cachen igen og igen. Fejler stille - TTL'en (60 s) er sikkerhedsnettet.
export async function efterStemme(): Promise<void> {
  try {
    if (!(await hentBruger())) return;
    revaliderMeldingCache();
  } catch {
    // best-effort
  }
}
