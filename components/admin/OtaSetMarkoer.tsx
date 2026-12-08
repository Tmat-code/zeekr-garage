'use client';

// 8-12 (Torben): åbner man Feedback-siden, er punkterne på listerne efter OTA
// set - gemmes pr. bruger (vaerksted_ota_set), og tallet på Feedback-fanen
// opdateres (router.refresh). Punkterne bliver stående i boksene. Tegner intet.

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';

export default function OtaSetMarkoer({ userId, noegler, nye }: { userId: string; noegler: string[]; nye: number }) {
  const router = useRouter();
  useEffect(() => {
    if (nye === 0 || noegler.length === 0) return;
    supabaseBrowser()
      .from('vaerksted_ota_set')
      .upsert(
        noegler.map((noegle) => ({ user_id: userId, noegle })),
        { onConflict: 'user_id,noegle', ignoreDuplicates: true },
      )
      .then(
        ({ error }) => {
          if (error) console.error('[ota-set] kunne ikke gemme', error.message);
          else router.refresh();
        },
        () => undefined,
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, noegler.join('\n'), nye]);
  return null;
}
