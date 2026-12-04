'use client';

// U6: fælles "kør en handling"-hook til Værkstedets moderator-flader. Gemmer
// fejlen som en NØGLE (ikke tekst), så den slås op ved render og skifter med,
// når moderatoren skifter sprog midt i det hele.
//
// - Værksted-actions returnerer { ok:false, fejl:<nøgle> } -> den nøgle vises.
// - P71: forum-actions returnerer { ok:false, fejl:<forum-nøgle> } -> teksten
//   slås op i site-ordbogen (lib/forum-fejl.ts) på moderatorens sprog.
// - Kaster handlingen (netværksfejl o.l.) vises
//   den generiske 'nogetGikGalt' på moderatorens sprog: i en produktions-build
//   når en kastet fejltekst ikke nødvendigvis over server->klient-grænsen, og
//   en rå/engelsk Next-fejl skal aldrig stå i UI'et.

import { useState, useTransition } from 'react';
import { useVOrdbog } from '@/lib/i18n/vaerksted/klient';
import { useOrdbog } from '@/lib/i18n/klient';
import type { VFejl, VSvar } from '@/lib/vaerksted-fejl';
import { forumFejlTekst, type ForumFejl, type ForumSvar } from '@/lib/forum-fejl';

type KoerFejl = { slags: 'v'; noegle: VFejl } | { slags: 'forum'; noegle: ForumFejl };

export function useVKoer() {
  const v = useVOrdbog();
  const t = useOrdbog();
  const [pending, start] = useTransition();
  const [fejl, setFejl] = useState<KoerFejl | null>(null);

  // kilde: 'forum' når handlingen er en forum-action (app/forum/actions.ts).
  function koer(
    fn: () => Promise<VSvar<unknown> | ForumSvar<unknown> | void>,
    efter?: () => void,
    kilde: 'v' | 'forum' = 'v',
  ) {
    setFejl(null);
    start(async () => {
      try {
        const r = await fn();
        if (r && r.ok === false) {
          setFejl(
            kilde === 'forum'
              ? { slags: 'forum', noegle: r.fejl as ForumFejl }
              : { slags: 'v', noegle: r.fejl as VFejl },
          );
          return;
        }
        efter?.();
      } catch (e) {
        console.error('[vaerksted] handling fejlede:', e);
        setFejl({ slags: 'v', noegle: 'nogetGikGalt' });
      }
    });
  }

  return {
    pending,
    koer,
    fejl: !fejl ? null : fejl.slags === 'forum' ? forumFejlTekst(t, fejl.noegle) : v.fejl[fejl.noegle],
    nulstilFejl: () => setFejl(null),
  };
}

// Til "hent/vis flere": en hentning der fejler, gemmer enten serverens nøgle
// eller 'kontekst' (komponenten viser så sin egen tekst, fx "Kunne ikke hente
// tråde."). Begge slås op ved render.
export type HentFejl = VFejl | 'kontekst' | null;
