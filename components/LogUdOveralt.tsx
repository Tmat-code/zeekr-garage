'use client';

import { useState } from 'react';
import { useOrdbog } from '@/lib/i18n/klient';
import { logUdOveralt } from '@/app/garage/actions';
import { afmeldDenneEnhed } from '@/lib/push-log-ud';

// P87: "Log ud overalt" i Min garage, over "Forlad garagen". Ét klik (intet
// går tabt - man logger bare ind igen). Lykkes det, sendes man til forsiden
// med en fuld genindlæsning, så header/klokke er logget ud.
// P96b: udenRamme = inde i "Log ud overalt"-linjen (linjen bærer titlen).
export default function LogUdOveralt({ udenRamme = false }: { udenRamme?: boolean }) {
  const t = useOrdbog();
  const l = t.garage.logUdOveralt;
  const [busy, setBusy] = useState(false);
  const [fejl, setFejl] = useState(false);

  async function klik() {
    if (busy) return;
    setBusy(true);
    setFejl(false);
    try {
      const svar = await logUdOveralt();
      if (svar.ok) {
        await afmeldDenneEnhed(); // P93c: også browserens egen tilmelding + prikken
        window.location.assign('/');
        return;
      }
    } catch {
      /* falder igennem til fejlbeskeden */
    }
    setFejl(true);
    setBusy(false);
  }

  return (
    <div className={udenRamme ? '' : 'kort mt-10 p-6'}>
      {!udenRamme && <h2 className="text-lg font-semibold text-grafit-900">{l.titel}</h2>}
      <p className={`${udenRamme ? '' : 'mt-1 '}text-sm text-grafit-600`}>{l.intro}</p>
      {fejl && <p className="mt-3 text-sm font-semibold text-kobber-700">{l.fejl}</p>}
      <button type="button" className="btn-ghost mt-4" disabled={busy} onClick={klik}>
        {busy ? l.arbejder : l.knap}
      </button>
    </div>
  );
}
