'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useOrdbog } from '@/lib/i18n/klient';

// P98: smal linje øverst på alle sider for indloggede: "Nyt fra admin: <titel>"
// med Læs og ✕. Forsvinder for personen, når tråden er åbnet (uanset vej ind)
// eller linjen er lukket - gemt i meddelelse_klaret. Ingen popup, intet sendes.
export default function MeddelelsesLinje({
  threadId,
  userId,
  titel,
  href,
}: {
  threadId: string;
  userId: string;
  titel: string;
  href: string;
}) {
  const m = useOrdbog().meddelelse;
  const sti = usePathname();
  const [vaek, setVaek] = useState(false);

  function klaret(hvordan: 'laest' | 'lukket') {
    setVaek(true);
    supabaseBrowser()
      .from('meddelelse_klaret')
      .upsert({ thread_id: threadId, user_id: userId, hvordan }, { onConflict: 'thread_id,user_id', ignoreDuplicates: true })
      .then(
        ({ error }) => {
          if (error) console.error('[P98] kunne ikke gemme', hvordan, error.message);
        },
        () => undefined,
      );
  }

  // Står man på tråden, er den åbnet -> læst (også hvis man kom ind fra forummet).
  useEffect(() => {
    if (!vaek && sti === href) klaret('laest');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sti, href]);

  if (vaek || sti === href) return null;

  return (
    <div className="border-b border-kobber-200 bg-kobber-50" role="region" aria-label={m.linjeAria}>
      <div className="mx-auto flex max-w-6xl items-center gap-2 py-2 pl-3.5 pr-2 sm:gap-3 sm:px-4">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 text-kobber-600"
          aria-hidden="true"
        >
          <path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.5 5.5a9 9 0 0 1 0 13" />
        </svg>
        <Link
          href={href}
          onClick={() => klaret('laest')}
          className="line-clamp-2 min-w-0 flex-1 text-[13px] leading-snug text-grafit-800 hover:text-grafit-950 sm:line-clamp-1 sm:text-sm"
        >
          <strong className="font-bold text-kobber-700">{m.etiket}</strong> {titel}
        </Link>
        <Link
          href={href}
          onClick={() => klaret('laest')}
          className="inline-flex min-h-[40px] shrink-0 items-center rounded-lg bg-kobber-600 px-3.5 text-sm font-semibold text-white hover:bg-kobber-700"
        >
          {m.laes}
        </Link>
        <button
          type="button"
          aria-label={m.luk}
          onClick={() => klaret('lukket')}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-grafit-200 bg-flade text-grafit-600 hover:bg-grafit-50 hover:text-grafit-900"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
