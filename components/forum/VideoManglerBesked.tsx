'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useOrdbog } from '@/lib/i18n/klient';

// P59b: vises øverst i en ny tråd, når opretTraad sendte ?video=mangler med
// (tråden kom ind, men videoen blev ikke koblet på). × lukker beskeden og fjerner
// ?video=mangler fra adressen, så den ikke kommer igen ved genindlæsning.
export default function VideoManglerBesked() {
  const t = useOrdbog().video;
  const router = useRouter();
  const sti = usePathname();
  const [vis, setVis] = useState(true);
  if (!vis) return null;
  return (
    <div
      role="status"
      className="mt-3 flex items-start gap-3 rounded-lg border border-kobber-300 bg-kobber-50 px-3 py-2.5 text-sm text-kobber-800"
    >
      <p className="flex-1">{t.manglerTraad}</p>
      <button
        type="button"
        aria-label={t.lukBesked}
        className="shrink-0 px-1 text-base leading-none text-kobber-700 hover:text-kobber-900"
        onClick={() => {
          setVis(false);
          router.replace(sti, { scroll: false });
        }}
      >
        ×
      </button>
    </div>
  );
}
