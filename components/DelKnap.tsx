'use client';

// P101 (forslag A): lille "Del"-knap lige under titlen på tråd, melding og event.
// Telefon/tablet: telefonens egen del-menu (navigator.share) - virker også fra
// hjemmeskærms-ikonet, hvor der ingen adresselinje er. Computer (eller ingen
// del-menu): kopiér linket + en diskret "Link kopieret".

import { useEffect, useRef, useState } from 'react';
import { useOrdbog } from '@/lib/i18n/klient';
import { denneEnhed } from '@/lib/push-genoptag';
import { delMaade } from '@/lib/hjem-boks';

async function kopier(tekst: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(tekst);
      return true;
    }
  } catch {
    /* prøv den gamle vej */
  }
  try {
    const felt = document.createElement('textarea');
    felt.value = tekst;
    felt.setAttribute('readonly', '');
    felt.style.position = 'fixed';
    felt.style.opacity = '0';
    document.body.appendChild(felt);
    felt.select();
    const ok = document.execCommand('copy');
    felt.remove();
    return ok;
  } catch {
    return false;
  }
}

export default function DelKnap({ titel, sti }: { titel: string; sti: string }) {
  const t = useOrdbog().del;
  const [besked, setBesked] = useState<'ok' | 'fejl' | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function vis(b: 'ok' | 'fejl') {
    setBesked(b);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setBesked(null), b === 'ok' ? 2500 : 5000);
  }

  async function del() {
    const url = new URL(sti, window.location.origin).toString();
    const kanDele = typeof navigator.share === 'function';
    if (delMaade(denneEnhed(), kanDele) === 'share') {
      try {
        await navigator.share({ title: titel, url });
        return;
      } catch (e) {
        // Lukket uden at dele = ingenting. Andre fejl -> kopiér i stedet.
        if (e instanceof DOMException && e.name === 'AbortError') return;
      }
    }
    vis((await kopier(url)) ? 'ok' : 'fejl');
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={del}
        aria-label={t.aria}
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-grafit-200 bg-white px-3 py-1.5 text-sm font-medium text-grafit-700 hover:border-kobber-300 hover:text-kobber-700"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-kobber-600">
          <path d="M12 3v12" />
          <path d="m7 8 5-5 5 5" />
          <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
        </svg>
        {t.knap}
      </button>
      <span role="status" aria-live="polite" className="text-sm text-grafit-600">
        {besked === 'ok' && (
          <span className="inline-flex items-center gap-1">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-kobber-600">
              <path d="M20 6 9 17l-5-5" />
            </svg>
            {t.kopieret}
          </span>
        )}
        {besked === 'fejl' && <span className="text-kobber-700">{t.kopiFejl}</span>}
      </span>
    </span>
  );
}
