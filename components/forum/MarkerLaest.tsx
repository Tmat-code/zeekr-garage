'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useOrdbog } from '@/lib/i18n/klient';

// P102: "Markér alt som læst" (hele forummet) eller "Markér som læst" (ét rum,
// evt. kun ét emne). Diskret kobber tekstknap; tallene forsvinder efter
// router.refresh(). Kvitteringen står kort ved knappen.
export default function MarkerLaest({
  hvad,
  kategoriId,
  emne,
}: {
  hvad: 'alt' | 'rum';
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
      hvad === 'alt'
        ? await sb.rpc('p102_markeer_alt')
        : await sb.rpc('p102_markeer_rum', { p_kategori: kategoriId, p_emne: emne ?? null });
    setTravl(false);
    if (error) return;
    setFaerdig(true);
    router.refresh();
  }

  if (faerdig) {
    return (
      <span role="status" className="text-sm text-grafit-500">
        {f.markeretKvittering}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={klik}
      disabled={travl}
      className="min-h-[44px] text-sm font-semibold text-kobber-700 underline decoration-kobber-300 underline-offset-4 hover:text-kobber-800 disabled:opacity-60"
    >
      {hvad === 'alt' ? f.markerAlt : f.markerRum}
    </button>
  );
}
