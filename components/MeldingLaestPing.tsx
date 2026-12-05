'use client';

import { useEffect } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';

// P85: åbner en indlogget bruger en melding, markeres klokkens beskeder om
// DENNE melding som læst (samme mønster som TraadLaestPing / P73b), så klokken
// ikke lyser, når man er kommet ind ad en anden vej end klokken.
// Best-effort: fejler kaldet, sker der intet værre end at klokken lyser.
const NOTIF_EVENT = 'notifikationer:aendret';
const TYPER = ['melding_kommentar', 'melding_status', 'melding_loesning'];

export default function MeldingLaestPing({ issueId, userId }: { issueId: string; userId: string }) {
  useEffect(() => {
    supabaseBrowser()
      .from('notifications')
      .update({ er_laest: true })
      .eq('modtager_id', userId)
      .in('type', TYPER)
      .eq('reference', issueId)
      .eq('er_laest', false)
      .select('id')
      .then(
        ({ data }) => {
          if (data && data.length > 0) window.dispatchEvent(new CustomEvent(NOTIF_EVENT));
        },
        () => undefined,
      );
  }, [issueId, userId]);
  return null;
}
