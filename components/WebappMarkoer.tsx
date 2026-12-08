'use client';

// 8-12 (Torben): åbner en indlogget bruger garagen fra hjemmeskærms-ikonet
// (eller installerer den via Chromes knap), noteres det på kontoen
// (hjem_boks.har_webapp). Så viser boksen "Få garagen på hjemmeskærmen" sig
// aldrig mere for kontoen - heller ikke i Safari eller på andre enheder.
// Sendes kun én gang pr. konto pr. enhed. Tegner intet.

import { useEffect } from 'react';
import { denneEnhed } from '@/lib/push-genoptag';
import { erInstalleret, lyt, webappMeldt, webappMeldtFor } from '@/lib/hjem-boks-lager';
import { supabaseBrowser } from '@/lib/supabase/client';

function meld(userId: string) {
  if (webappMeldtFor() === userId) return;
  const nu = new Date().toISOString();
  supabaseBrowser()
    .from('hjem_boks')
    .upsert({ user_id: userId, har_webapp: nu, opdateret: nu }, { onConflict: 'user_id' })
    .then(
      ({ error }) => {
        if (error) console.error('[hjem-boks] kunne ikke melde webapp', error.message);
        else webappMeldt(userId);
      },
      () => undefined,
    );
}

export default function WebappMarkoer({ userId }: { userId: string }) {
  useEffect(() => {
    if (denneEnhed().fraHjem || erInstalleret()) {
      meld(userId);
      return;
    }
    return lyt(() => {
      if (erInstalleret()) meld(userId);
    });
  }, [userId]);
  return null;
}
