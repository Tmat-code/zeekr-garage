'use client';

import { useEffect, useRef } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';

// Tæller en visning - kun fra rigtige browsere (ikke SSR/crawlere, som ikke kører JS).
// Højst én visning pr. tråd pr. browser-session (sessionStorage, P47c); forfatterens
// egne visninger springes over i DB (bump_thread_view). Best-effort: fejler den,
// sker der ingenting.
const NOEGLE = 'zg:visning:';

function alleredeTalt(threadId: string): boolean {
  try {
    return window.sessionStorage.getItem(NOEGLE + threadId) === '1';
  } catch {
    return false; // sessionStorage utilgængelig (fx privat tilstand) -> tæl som før
  }
}

function markerTalt(threadId: string) {
  try {
    window.sessionStorage.setItem(NOEGLE + threadId, '1');
  } catch {
    /* ignorér - så tælles der bare igen ved næste indlæsning */
  }
}

export default function VisningPing({ threadId }: { threadId: string }) {
  const sendt = useRef(false);
  useEffect(() => {
    if (sendt.current) return;
    sendt.current = true;
    if (alleredeTalt(threadId)) return;
    (async () => {
      try {
        const { error } = await supabaseBrowser().rpc('bump_thread_view', { t: threadId });
        if (!error) markerTalt(threadId);
      } catch {
        /* best-effort - en manglende visning gør ingenting */
      }
    })();
  }, [threadId]);
  return null;
}
