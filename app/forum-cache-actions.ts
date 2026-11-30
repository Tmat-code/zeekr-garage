'use server';

import { hentBruger } from '@/lib/supabase/server';
import { revaliderForumCache } from '@/lib/forum-cache-tag';
import { revaliderMeldingCache } from '@/lib/melding-cache-tag';

// P49: kaldes af klient-komponenter, der skriver direkte til Supabase og
// dermed kan ændre noget på forumsiderne: visningsnavn, avatar og bil (garage-
// badget ved hvert indlæg + "N ejere" på modelfora). Kræver login, så en
// anonym ikke kan tømme cachen igen og igen. Fejler stille - TTL'en
// (60 s) er sikkerhedsnettet.
export async function efterProfilAendring(): Promise<void> {
  try {
    if (!(await hentBruger())) return;
    revaliderForumCache();
    revaliderMeldingCache(); // P53: navn/avatar i kommentarer; bil (stemmer bevares, P44)
  } catch {
    // best-effort
  }
}
