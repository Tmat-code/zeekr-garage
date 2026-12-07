'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { saetMeddelelse } from '@/app/forum/actions';
import { forumFejlTekst, type ForumFejl, type MeddelelseOverlap } from '@/lib/forum-fejl';
import { useOrdbog } from '@/lib/i18n/klient';
import { dkIdag, plusDage, visDato } from '@/lib/meddelelse';
import MeddelelseFelt, { type MeddelelseVaerdi } from '@/components/forum/MeddelelseFelt';

// P98: på en tråd i "Nyt fra admin" (kun staben): slå meddelelsen til/fra
// eller ret perioden. Fjern fluebenet + Gem = linjen væk for alle.
export default function MeddelelseTraadBoks({
  threadId,
  kategoriSlug,
  traadSlug,
  start: startVaerdi,
  proeveTilladt,
}: {
  threadId: string;
  kategoriSlug: string;
  traadSlug: string;
  start: { fra: string; til: string; proeve: boolean } | null;
  proeveTilladt: boolean;
}) {
  const t = useOrdbog();
  const m = t.meddelelse;
  const router = useRouter();
  const idag = dkIdag();
  const [v, setV] = useState<MeddelelseVaerdi>(
    startVaerdi
      ? { til: true, fra: startVaerdi.fra, tilDato: startVaerdi.til, proeve: startVaerdi.proeve }
      : { til: false, fra: idag, tilDato: plusDage(idag, 7), proeve: false },
  );
  const [fejl, setFejl] = useState<ForumFejl | null>(null);
  const [overlap, setOverlap] = useState<MeddelelseOverlap | null>(null);
  const [gemt, setGemt] = useState(false);
  const [pending, start] = useTransition();

  function gem() {
    setFejl(null);
    setOverlap(null);
    setGemt(false);
    start(async () => {
      try {
        const r = await saetMeddelelse(
          threadId,
          kategoriSlug,
          traadSlug,
          v.til ? { fra: v.fra, til: v.tilDato, proeve: v.proeve } : null,
        );
        if (!r.ok) {
          setFejl(r.fejl);
          setOverlap(r.overlap ?? null);
          return;
        }
        setGemt(true);
        router.refresh();
      } catch (e) {
        console.error('[P98] gem meddelelse fejlede:', e);
        setFejl('nogetGikGalt');
      }
    });
  }

  return (
    <section className="mt-4" aria-label={m.boksTitel}>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-grafit-500">{m.kunStaben}</p>
      <MeddelelseFelt
        v={v}
        onChange={(n) => {
          setV(n);
          setGemt(false);
        }}
        proeveTilladt={proeveTilladt}
        disabled={pending}
        visTekst={false}
      />
      {startVaerdi && !v.til && <p className="mt-2 text-sm text-grafit-600">{m.fjernInfo}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" className="btn-primary" disabled={pending} onClick={gem}>
          {pending ? m.gemmer : m.gem}
        </button>
        {gemt && <span className="text-sm text-grafit-600">{m.gemt}</span>}
        {fejl && (
          <span role="alert" className="text-sm text-kobber-700">
            {overlap ? m.overlap(visDato(overlap.fra), visDato(overlap.til), overlap.titel) : forumFejlTekst(t, fejl)}
          </span>
        )}
      </div>
    </section>
  );
}
