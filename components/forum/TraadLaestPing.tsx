'use client';

import { useEffect } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';

// P73: trådens forfatter har åbnet tråden -> næste svar må give en ny mail
// ("højst én mail pr. tråd, indtil du har læst den"). Vises kun for
// forfatteren (siden afgør det). Best-effort: fejler kaldet, sker der intet
// værre, end at næste svar ikke giver mail.
export default function TraadLaestPing({ threadId }: { threadId: string }) {
  useEffect(() => {
    supabaseBrowser()
      .rpc('p73_traad_laest', { t: threadId })
      .then(
        () => undefined,
        () => undefined,
      );
  }, [threadId]);
  return null;
}
