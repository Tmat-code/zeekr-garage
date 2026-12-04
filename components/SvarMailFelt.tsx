'use client';

import { useState, useTransition } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useOrdbog } from '@/lib/i18n/klient';

// P73: "Mail ved svar" i Min garage. Til som standard (ingen række = til).
// Gemmes med det samme, når fluebenet ændres.
export default function SvarMailFelt({ initialTil }: { initialTil: boolean }) {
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
