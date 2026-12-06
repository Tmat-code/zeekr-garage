'use client';

import { useState, useTransition } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useOrdbog } from '@/lib/i18n/klient';
import Kontakt from '@/components/Kontakt';

// P73: "Mail ved svar" i Min garage. Til som standard (ingen række = til).
// Gemmes med det samme, når fluebenet ændres.
// P96b: iListe = kontakt (role="switch") direkte i Min garages indstillingsliste.
// Samme gem som før (ved klik), kun anden opsætning.
export default function SvarMailFelt({ initialTil, iListe = false }: { initialTil: boolean; iListe?: boolean }) {
  const ts = useOrdbog().push;
  const t = useOrdbog().svarMail;
  const [til, setTil] = useState(initialTil);
  const [venter, startTransition] = useTransition();
  const [status, setStatus] = useState<'gemt' | 'fejl' | null>(null);

  function skift(ny: boolean) {
    const foer = til;
    setTil(ny);
    setStatus(null);
    startTransition(async () => {
      const { data, error } = await supabaseBrowser().rpc('p73_saet_svar_mail', { p_til: ny });
      if (error || data !== true) {
        setTil(foer);
        setStatus('fejl');
      } else setStatus('gemt');
    });
  }

  if (iListe)
    return (
      <div>
        <div className="flex min-h-[44px] items-center gap-2.5">
          <div className="min-w-0 flex-1">
            <span id="svar-mail-titel" className="block text-[15px] font-semibold text-grafit-900">
              {t.feltTitel}
            </span>
            <span id="svar-mail-tekst" className="mt-0.5 block text-[13px] leading-snug text-grafit-600">
              {t.feltLabel}
            </span>
          </div>
          <span className={`flex-none text-[13px] font-semibold ${til ? 'text-kobber-700' : 'text-grafit-500'}`}>
            {til ? ts.slaaetTil : ts.slaaetFra}
          </span>
          <Kontakt
            til={til}
            disabled={venter}
            labelledBy="svar-mail-titel"
            describedBy="svar-mail-tekst"
            onClick={() => skift(!til)}
          />
        </div>
        <p className="mt-1.5 pr-2 text-xs leading-snug text-grafit-500">{t.feltHjaelp}</p>
        {status === 'gemt' && <p className="mt-1.5 text-sm text-grafit-700">✓ {t.gemt}</p>}
        {status === 'fejl' && <p className="mt-1.5 text-sm text-kobber-700">{t.fejl}</p>}
      </div>
    );

  return (
    <div className="kort mt-6 space-y-3 p-6">
      <h2 className="label">{t.feltTitel}</h2>
      <label className="flex cursor-pointer items-start gap-3 text-grafit-800">
        <input
          type="checkbox"
          className="mt-1 h-4 w-4 accent-kobber-700"
          checked={til}
          disabled={venter}
          onChange={(e) => skift(e.target.checked)}
        />
        <span>{t.feltLabel}</span>
      </label>
      <p className="text-xs text-grafit-500">{t.feltHjaelp}</p>
      {status === 'gemt' && <p className="text-sm text-grafit-700">✓ {t.gemt}</p>}
      {status === 'fejl' && <p className="text-sm text-kobber-700">{t.fejl}</p>}
    </div>
  );
}
