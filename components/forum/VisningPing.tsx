'use client';

import { useEffect, useRef } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';

// Tæller en visning - kun fra rigtige browsere (ikke SSR/crawlere, som ikke kører JS).
// Højst én visning pr. tråd, så længe fanen er åben (husket i JS-hukommelsen);
// forfatterens egne visninger springes over i DB (bump_thread_view).
// P55: før brugte vi sessionStorage (P47c). Den er fjernet, så siden ikke gemmer
// noget i browseren ud over de nødvendige cookies (se /privatliv). Konsekvens:
// en genindlæsning af siden (F5) tæller igen - at klikke rundt på siden gør ikke.
// Best-effort: fejler kaldet, sker der ingenting.
const talt = new Set<string>();

export default function VisningPing({ threadId }: { threadId: string }) {
  const sendt = useRef(false);
  useEffect(() => {
    if (sendt.current) return;
    sendt.current = true;
    if (talt.has(threadId)) return;
    talt.add(threadId);
    (async () => {
      try {
        const { error } = await supabaseBrowser().rpc('bump_thread_view', { t: threadId });
        if (error) talt.delete(threadId);
      } catch {
        talt.delete(threadId); // best-effort - en manglende visning gør ingenting
      }
    })();
  }, [threadId]);
  return null;
}
