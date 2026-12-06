'use client';

import type { ReactNode } from 'react';

// P96b: én linje i Min garages indstillingsliste. Hele linjen er en knap
// (min. 60 px høj): titel til venstre, det valgte nu til højre, pil der drejer.
// Tryk folder indholdet ud på stedet (aria-expanded + aria-controls).
// P96c (Torben 6-12): kobber pil + tydelig kobber-baggrund ved mus/tastatur,
// så det er tydeligt at linjen kan trykkes.
export default function IndstillingsRaekke({
  id,
  titel,
  vaerdi,
  aaben,
  onSkift,
  streg = false,
  children,
}: {
  id: string;
  titel: string;
  vaerdi: string;
  aaben: boolean;
  onSkift: () => void;
  streg?: boolean;
  children: ReactNode;
}) {
  const panelId = `indstilling-${id}`;
  return (
    <div className={streg ? 'border-t border-grafit-100' : ''}>
      <button
        type="button"
        aria-expanded={aaben}
        aria-controls={panelId}
        onClick={onSkift}
        className={`group flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 text-left text-[15px] text-grafit-900 transition-colors hover:bg-kobber-100/70 focus-visible:bg-kobber-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-kobber-500 ${aaben ? 'bg-kobber-50/60' : ''}`}
      >
        <span className="shrink-0 font-semibold">{titel}</span>
        <span className="ml-auto min-w-0 truncate text-sm text-grafit-600">{vaerdi}</span>
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`flex-none text-kobber-600 transition-transform group-hover:text-kobber-700 ${aaben ? 'rotate-90' : ''}`}
        >
          <path d="M9 6l6 6-6 6" />
        </svg>
      </button>
      {aaben && (
        <div id={panelId} className="px-4 pb-5 pt-1">
          {children}
        </div>
      )}
    </div>
  );
}
