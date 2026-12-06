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
// P93e: linjen siger, at valget gælder både klokken og telefonen ("og på
// telefonen" kun når brugeren har push slået til et sted), og at direkte svar
// i en tråd altid kommer. Et tryk der fejler (fx udløbet login efter appen
// har ligget i baggrunden) prøves én gang til med et frisk login, og efter et
// tryk hentes status fra databasen igen, så det man ser, er det der er gemt.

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
  const [telefon, setTelefon] = useState(false);

  useEffect(() => {
    let aktiv = true;
    supabaseBrowser()
      .from('push_abonnementer')
      .select('id', { count: 'exact', head: true })
      .then(
        ({ count }) => {
          if (aktiv) setTelefon((count ?? 0) > 0);
        },
        () => undefined,
      );
    return () => {
      aktiv = false;
    };
  }, []);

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
    const sb = supabaseBrowser();
    const oenske = !status.slaaet_fra;
    const proev = () => sb.rpc('p85_saet_slaaet_fra', { p_hvad: hvad, p_id: id, p_fra: oenske });
    try {
      let { data, error } = await proev();
      if (error || !data) {
        await sb.auth.refreshSession().catch(() => undefined);
        ({ data, error } = await proev());
      }
      if (error || !data) {
        setFejl(true);
        return;
      }
      // Læs igen fra databasen - det man ser, skal være det der er gemt.
      const { data: ny } = await sb.rpc('p85_notif_status', { p_hvad: hvad, p_id: id });
      const st = ((ny as Status | null) ?? (data as Status));
      setStatus(st);
      if (st.slaaet_fra !== oenske) setFejl(true);
    } catch {
      setFejl(true);
    } finally {
      setArbejder(false);
    }
  }

  const fra = status.slaaet_fra;
  const tekst =
    hvad === 'melding'
      ? fra
        ? t.meldingFra
        : telefon
          ? t.meldingTilTelefon
          : t.meldingTil
      : fra
        ? t.traadFra
        : telefon
          ? t.traadTilTelefon
          : t.traadTil;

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
        <p className="mt-1.5 rounded-lg border border-kobber-200 bg-kobber-50 px-3 py-1.5 text-sm text-kobber-800" role="alert">
          {t.fejl}
        </p>
      )}
    </div>
  );
}
