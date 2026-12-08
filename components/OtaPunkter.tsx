'use client';

// 8-12: changelog-punkterne på en OTA-versions egen side. Samme regel som på
// /software (U1b): maskinoversat til læserens sprog, originalen et klik væk.
import { useState } from 'react';
import { useOrdbog, useSprog } from '@/lib/i18n/klient';

export default function OtaPunkter({
  punkter,
  note,
  oversat,
}: {
  punkter: string[];
  note: string | null;
  oversat: { punkter: string[]; note: string | null } | null;
}) {
  const t = useOrdbog();
  const sprog = useSprog();
  const [visOriginal, setVisOriginal] = useState(false);
  const brugOversat = !!oversat && !visOriginal;
  const p = brugOversat ? oversat!.punkter : punkter;
  const n = brugOversat ? oversat!.note : note;
  const lang = brugOversat ? sprog : 'da';
  return (
    <div>
      {p.length > 0 ? (
        <ul className="list-disc space-y-2 pl-5 text-grafit-700" lang={lang}>
          {p.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      ) : (
        <p className="text-grafit-500">{t.software.udenListe}</p>
      )}
      {n && (
        <p className="mt-4 text-sm italic text-grafit-500" lang={lang}>
          {n}
        </p>
      )}
      {oversat && (
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-grafit-400">
          {brugOversat && <span>{t.software.oversatFraDansk}</span>}
          <button
            type="button"
            onClick={() => setVisOriginal(!visOriginal)}
            className="font-medium text-kobber-700 hover:text-kobber-800 hover:underline"
          >
            {visOriginal ? t.software.visOversaettelse : t.software.visOriginal}
          </button>
        </div>
      )}
    </div>
  );
}
