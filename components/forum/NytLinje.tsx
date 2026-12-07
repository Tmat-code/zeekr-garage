'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useOrdbog } from '@/lib/i18n/klient';

// P102: linjen over et rum/emne eller under søgefeltet på /forum:
//   forum: "Nyt siden sidst: 4 tråde · Markér alt som læst"
//   rum:   "3 tråde med nyt ............ Markér som læst"
// Monteres altid for indloggede (også ved 0), så kvitteringen "Alt er markeret
// som læst" kan blive stående, efter router.refresh() har fjernet tallene.
export default function NytLinje({
  variant,
  n,
  kategoriId,
  emne,
}: {
  variant: 'forum' | 'rum';
  n: number;
  kategoriId?: string;
  emne?: string | null;
}) {
  const f = useOrdbog().forum;
  const router = useRouter();
  const [travl, setTravl] = useState(false);
  const [faerdig, setFaerdig] = useState(false);

  async function klik() {
    if (travl) return;
    setTravl(true);
    const sb = supabaseBrowser();
    const { error } =
      variant === 'forum'
        ? await sb.rpc('p102_markeer_alt')
        : await sb.rpc('p102_markeer_rum', { p_kategori: kategoriId, p_emne: emne ?? null });
    setTravl(false);
    if (error) return;
    setFaerdig(true);
    router.refresh();
  }

  if (faerdig && n === 0) {
    return (
      <p role="status" className="mt-3 px-1 text-sm text-grafit-500">
        {f.markeretKvittering}
      </p>
    );
  }
  if (n <= 0) return null;

  const knap = (
    <button
      type="button"
      onClick={klik}
      disabled={travl}
      className="min-h-[44px] text-sm font-semibold text-kobber-700 underline decoration-kobber-300 underline-offset-4 hover:text-kobber-800 disabled:opacity-60"
    >
      {variant === 'forum' ? f.markerAlt : f.markerRum}
    </button>
  );

  if (variant === 'forum') {
    return (
      <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-0 px-1 text-sm text-grafit-500">
        <span>
          {f.nytSidenSidst} <span className="font-semibold text-kobber-700">{f.nytTraade(n)}</span>
        </span>
        <span aria-hidden="true">·</span>
        {knap}
      </div>
    );
  }
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 px-1 text-sm text-grafit-500">
      <span>{f.nytIRummet(n)}</span>
      {knap}
    </div>
  );
}
