'use client';

// 10-12: valget i Min garage - Følg enheden / Lys / Mørk.
import { useEffect, useState } from 'react';
import { hentValg, lytTema, saetValg, type TemaValg } from '@/lib/tema';
import { useOrdbog } from '@/lib/i18n/klient';

export default function TemaFelt() {
  const t = useOrdbog().tema;
  const [valg, setValg] = useState<TemaValg | null>(null);
  useEffect(() => {
    setValg(hentValg());
    return lytTema(() => setValg(hentValg()));
  }, []);
  const muligheder: { v: TemaValg; tekst: string }[] = [
    { v: 'auto', tekst: t.foelg },
    { v: 'lys', tekst: t.lys },
    { v: 'moerk', tekst: t.moerk },
  ];
  return (
    <div>
      <div className="label">{t.titel}</div>
      <div role="radiogroup" aria-label={t.titel} className="inline-flex flex-wrap gap-1 rounded-lg border border-grafit-200 bg-flade p-1">
        {muligheder.map((m) => (
          <button
            key={m.v}
            type="button"
            role="radio"
            aria-checked={valg === m.v}
            onClick={() => saetValg(m.v)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${
              valg === m.v ? 'bg-kobber-600 text-white' : 'text-grafit-600 hover:bg-grafit-100'
            }`}
          >
            {m.tekst}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-grafit-500">{t.hjaelp}</p>
    </div>
  );
}
