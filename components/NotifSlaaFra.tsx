'use client';

import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useOrdbog } from '@/lib/i18n/klient';

// P85: "Du får besked om denne melding/tråd · Slå fra" under titlen.
// Vises KUN for følgere (melding: melder, kommentator, "mig med"; tråd: har
// skrevet i tråden). Status hentes live (p85_notif_status) - `opfrisk` skifter,
// når siden har fået nye kommentarer/indlæg/stemmer (router.refresh), så linjen
// dukker op lige efter ens første kommentar eller "mig med".
// Best-effort: fejler opslaget, vises linjen bare ikke.

type Status = { foelger: boolean; slaaet_fra: boolean };

export default function NotifSlaaFra({
  hvad,
  id,
  opfrisk,
}: {
  hvad: 'melding' | 'traad';
  id: string;
  opfrisk: string;
}) {
  const t = useOrdbog().notif.slaaFra;
  const [status, setStatus] = useState<Status | null>(null);
  const [arbejder, setArbejder] = useState(false);
  const [fejl, setFejl] = useState(false);

  useEffect(() => {
    let aktiv = true;
    supabaseBrowser()
      .rpc('p85_notif_status', { p_hvad: hvad, p_id: id })
      .then(
        ({ data, error }) => {
          if (aktiv && !error && data) setStatus(data as Status);
        },
        () => undefined,
      );
    return () => {
      aktiv = false;
    };
  }, [hvad, id, opfrisk]);

  if (!status?.foelger) return null;

  async function skift() {
    if (!status) return;
    setArbejder(true);
    setFejl(false);
    try {
      const { data, error } = await supabaseBrowser().rpc('p85_saet_slaaet_fra', {
        p_hvad: hvad,
        p_id: id,
        p_fra: !status.slaaet_fra,
      });
      if (error || !data) setFejl(true);
      else setStatus(data as Status);
    } catch {
      setFejl(true);
    } finally {
      setArbejder(false);
    }
  }

  const fra = status.slaaet_fra;
  const tekst = hvad === 'melding' ? (fra ? t.meldingFra : t.meldingTil) : fra ? t.traadFra : t.traadTil;

  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl border border-grafit-200 bg-white px-3.5 py-2">
        <span className="flex items-center gap-2 text-sm text-grafit-700">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={fra ? 'text-grafit-400' : 'text-kobber-700'}
          >
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            {fra && <path d="M3 3l18 18" />}
          </svg>
          {tekst}
        </span>
        <button
          type="button"
          onClick={skift}
          disabled={arbejder}
          aria-pressed={fra}
          className="min-h-[36px] rounded-lg border border-grafit-200 bg-white px-3 text-sm font-semibold text-kobber-700 hover:bg-kobber-50 disabled:opacity-60"
        >
          {fra ? t.knapTil : t.knapFra}
        </button>
      </div>
      {fejl && (
        <p className="mt-1 text-xs text-kobber-800" role="alert">
          {t.fejl}
        </p>
      )}
    </div>
  );
}
