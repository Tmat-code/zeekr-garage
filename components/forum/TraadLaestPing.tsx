'use client';

import { useEffect } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';

// Kører når en indlogget bruger åbner en tråd:
//  - P73: er man trådens forfatter, må næste svar give en ny mail ("højst én
//    mail pr. tråd, indtil du har læst den").
//  - P73b: klokkens svar-notifikationer for DENNE tråd markeres som læst, så
//    klokken ikke lyser, når man er kommet ind via mailen eller et link (før blev
//    de kun læst ved klik i klokken). Klokken opfriskes via samme event som
//    /notifikationer bruger.
// Best-effort: fejler et kald, sker der intet værre end i dag.
const NOTIF_EVENT = 'notifikationer:aendret';

export default function TraadLaestPing({
  threadId,
  userId,
  erForfatter,
}: {
  threadId: string;
  userId: string;
  erForfatter: boolean;
}) {
  useEffect(() => {
    const sb = supabaseBrowser();
    if (erForfatter) {
      sb.rpc('p73_traad_laest', { t: threadId }).then(
        () => undefined,
        () => undefined,
      );
    }
    sb.from('notifications')
      .update({ er_laest: true })
      .eq('modtager_id', userId)
      .eq('type', 'forum_svar')
      .eq('reference', threadId)
      .eq('er_laest', false)
      .select('id')
      .then(
        ({ data }) => {
          if (data && data.length > 0) window.dispatchEvent(new CustomEvent(NOTIF_EVENT));
        },
        () => undefined,
      );
  }, [threadId, userId, erForfatter]);
  return null;
}
