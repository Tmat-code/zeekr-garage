'use client';

import { useState } from 'react';
import { useOrdbog } from '@/lib/i18n/klient';
import { forladGaragen, type ForladFejl } from '@/app/garage/actions';
import { glemOensket } from '@/lib/push-oensket';

// P54: "Forlad garagen" nederst i Min garage. To trin: (1) knappen åbner en
// boks der siger hvad der slettes og hvad der bliver liggende, (2) brugeren
// skriver ordet (SLET/RADERA/DELETE) og bekræfter. Lykkes det, sendes man til
// kvitteringssiden med en fuld genindlæsning, så header/klokke er logget ud.
// P96b: stille = en diskret tekstlinje nederst i Min garage ("Vil du ikke være
// med længere ... Forlad garagen"). Knappen åbner den SAMME to-trins-boks.
export default function ForladGaragen({ stille = false }: { stille?: boolean }) {
  const t = useOrdbog();
  const f = t.garage.forlad;
  const [aaben, setAaben] = useState(false);
  const [ord, setOrd] = useState('');
  const [busy, setBusy] = useState(false);
  const [fejl, setFejl] = useState<ForladFejl | null>(null);

  const ordPasser = ord.trim().toUpperCase() === f.ord;

  function luk() {
    setAaben(false);
    setOrd('');
    setFejl(null);
  }

  async function bekraeft() {
    if (!ordPasser || busy) return;
    setBusy(true);
    setFejl(null);
    try {
      const svar = await forladGaragen();
      if (svar.ok) {
        // P93e: kontoen er væk - glem "push ønsket" og afmeld browseren.
        glemOensket();
        try {
          const reg = await navigator.serviceWorker?.getRegistration('/');
          const sub = await reg?.pushManager?.getSubscription();
          await sub?.unsubscribe();
        } catch {
          /* best-effort */
        }
        window.location.assign('/farvel');
        return;
      }
      setFejl(svar.fejl);
    } catch {
      setFejl('ukendt');
    }
    setBusy(false);
  }

  return (
    <div className={stille ? 'mt-3 border-t border-grafit-200 pt-1.5' : 'kort mt-10 p-6'}>
      {stille ? (
        <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-grafit-500">
          {f.intro}{' '}
          {!aaben && (
            <button
              type="button"
              className="min-h-[44px] text-kobber-700 underline underline-offset-2 hover:text-kobber-800"
              onClick={() => setAaben(true)}
            >
              {f.knap}
            </button>
          )}
        </p>
      ) : (
        <>
          <h2 className="text-lg font-semibold text-grafit-900">{f.titel}</h2>
          <p className="mt-1 text-sm text-grafit-600">{f.intro}</p>
        </>
      )}

      {!aaben ? (
        !stille && (
          <button type="button" className="btn-ghost mt-4" onClick={() => setAaben(true)}>
            {f.knap}
          </button>
        )
      ) : (
        <div className="mt-4 space-y-4 rounded-xl border border-kobber-200 bg-kobber-50 p-5">
          <p className="font-semibold text-grafit-900">{f.spoergsmaal}</p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm font-semibold text-grafit-800">{f.sletOverskrift}</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-grafit-700">
                {f.slettes.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-grafit-800">{f.bliverOverskrift}</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-grafit-700">
                {f.bliver.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="forlad-ord">
              {f.skrivOrd(f.ord)}
            </label>
            <input
              id="forlad-ord"
              className="input max-w-xs"
              value={ord}
              onChange={(e) => setOrd(e.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
            />
          </div>

          {fejl && <p className="text-sm font-semibold text-kobber-700">{f.fejl[fejl]}</p>}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn-primary"
              disabled={!ordPasser || busy}
              onClick={bekraeft}
            >
              {busy ? f.arbejder : f.ja}
            </button>
            <button type="button" className="btn-ghost" disabled={busy} onClick={luk}>
              {f.annuller}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
