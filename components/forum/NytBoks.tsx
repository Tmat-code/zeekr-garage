'use client';

// 9-12 (Torben): "der skal være sammenhæng mellem prikken og det man ser".
// Står der en prik ved Forum, viser /forum ØVERST de ulæste tråde som links
// (rum · emne, "Ny tråd" / "2 nye svar"), så man ikke skal lede. Erstatter
// den lille "Nyt siden sidst"-linje under søgefeltet. Markér alt som læst
// ligger her også.
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useOrdbog } from '@/lib/i18n/klient';

export type NytBoksTraad = {
  id: string;
  titel: string;
  href: string;
  sted: string; // "Zeekr 7X · Hjul, dæk & TPMS"
  ny: boolean;
  nyeSvar: number;
};

const MAKS = 5;

export default function NytBoks({ traade }: { traade: NytBoksTraad[] }) {
  const f = useOrdbog().forum;
  const router = useRouter();
  const [travl, setTravl] = useState(false);
  const [faerdig, setFaerdig] = useState(false);

  async function markerAlt() {
    if (travl) return;
    setTravl(true);
    const { error } = await supabaseBrowser().rpc('p102_markeer_alt');
    setTravl(false);
    if (error) return;
    setFaerdig(true);
    router.refresh();
  }

  if (faerdig && traade.length === 0) {
    return (
      <p role="status" className="mb-4 px-1 text-sm text-grafit-500">
        {f.markeretKvittering}
      </p>
    );
  }
  if (traade.length === 0) return null;

  const vis = traade.slice(0, MAKS);
  const flere = traade.length - vis.length;

  return (
    <section className="mb-5 rounded-2xl border border-kobber-200 bg-flade px-5 py-4 sm:px-6" aria-labelledby="nyt-siden-sidst">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="nyt-siden-sidst" className="flex items-center gap-2 font-display text-base font-bold text-grafit-900">
          <span className="inline-block h-2 w-2 rounded-full bg-kobber-600" aria-hidden />
          {f.nytSidenSidst.replace(/:$/, '')}
          <span className="font-sans text-sm font-semibold text-kobber-700">{f.nytTraade(traade.length)}</span>
        </h2>
        <button
          type="button"
          onClick={markerAlt}
          disabled={travl}
          className="min-h-[44px] text-sm font-semibold text-kobber-700 underline decoration-kobber-300 underline-offset-4 hover:text-kobber-800 disabled:opacity-60"
        >
          {f.markerAlt}
        </button>
      </div>
      <ul className="mt-1 divide-y divide-grafit-100">
        {vis.map((t) => (
          <li key={t.id}>
            <Link href={t.href} className="group flex items-start justify-between gap-3 py-2.5">
              <span className="min-w-0">
                <span className="block truncate font-semibold text-grafit-900 group-hover:text-kobber-700">{t.titel}</span>
                <span className="block truncate text-xs text-grafit-500">{t.sted}</span>
              </span>
              <span className="shrink-0 rounded-full bg-kobber-50 px-2 py-0.5 text-xs font-medium text-kobber-800">
                {t.ny ? f.nyTraadMaerke : f.nyeSvarMaerke(t.nyeSvar)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {flere > 0 && <p className="mt-1 text-xs text-grafit-500">{f.nyFlere(flere)}</p>}
    </section>
  );
}
