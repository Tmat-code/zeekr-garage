'use client';

// 10-12: sol/måne i topmenuen - skifter mellem lys og mørk skærm.
import { useEffect, useState } from 'react';
import { aktivtTema, lytTema, saetValg, type Tema } from '@/lib/tema';
import { useOrdbog } from '@/lib/i18n/klient';

export default function TemaKnap({ className = '' }: { className?: string }) {
  const t = useOrdbog().tema;
  const [tema, setTema] = useState<Tema | null>(null);
  useEffect(() => {
    setTema(aktivtTema());
    return lytTema(() => setTema(aktivtTema()));
  }, []);
  const moerk = tema === 'moerk';
  const label = moerk ? t.tilLys : t.tilMoerk;
  return (
    <button
      type="button"
      onClick={() => saetValg(moerk ? 'lys' : 'moerk')}
      aria-label={label}
      title={label}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg text-grafit-600 hover:bg-grafit-100 hover:text-grafit-900 ${className}`}
    >
      {tema === null ? (
        <span className="h-5 w-5" />
      ) : moerk ? (
        // sol
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        // måne
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        </svg>
      )}
    </button>
  );
}
