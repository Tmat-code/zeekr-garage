'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { saetEmne } from '@/app/forum/actions';
import { forumFejlTekst, type ForumFejl } from '@/lib/forum-fejl';
import { FORUM_EMNE_SLUGS } from '@/lib/config';
import { useOrdbog } from '@/lib/i18n/klient';

// P50: skift en tråds emne i et modelforum. Bruges af moderatoren (inde i
// TraadModeration) og af trådens forfatter (under titlen). Der er ingen
// "intet emne"-mulighed - emnet kan kun skiftes, aldrig fjernes.
export default function EmneSkift({
  threadId,
  kategoriSlug,
  traadSlug,
  emne,
  kompakt = false,
}: {
  threadId: string;
  kategoriSlug: string;
  traadSlug: string;
  emne: string | null;
  kompakt?: boolean;
}) {
  const t = useOrdbog();
  const f = t.forum;
  const router = useRouter();
  const [valgt, setValgt] = useState(emne ?? 'andet');
  const [fejl, setFejl] = useState<ForumFejl | null>(null);
  const [pending, start] = useTransition();
  const aendret = valgt !== (emne ?? 'andet');

  function flyt() {
    setFejl(null);
    start(async () => {
      try {
        const r = await saetEmne(threadId, kategoriSlug, traadSlug, valgt);
        if (!r.ok) {
          setFejl(r.fejl);
          return;
        }
        router.refresh();
      } catch (e) {
        console.error('[forum] skift emne fejlede:', e);
        setFejl('nogetGikGalt');
      }
    });
  }

  return (
    <div className={`flex flex-wrap items-center gap-2 text-sm ${kompakt ? '' : 'mt-3'}`}>
      <label htmlFor={`emne-${threadId}`} className="font-medium text-grafit-500">
        {f.emneLabel}:
      </label>
      <select
        id={`emne-${threadId}`}
        className="input !w-auto !py-1.5 text-sm"
        value={valgt}
        disabled={pending}
        onChange={(e) => setValgt(e.target.value)}
      >
        {FORUM_EMNE_SLUGS.map((e) => (
          <option key={e} value={e}>
            {f.emne[e]}
          </option>
        ))}
      </select>
      {aendret && (
        <button className="btn-ghost !py-1.5 text-sm" disabled={pending} onClick={flyt}>
          {pending ? f.flytterEmne : f.flytEmne}
        </button>
      )}
      {fejl && (
        <span role="alert" className="text-kobber-700">
          {forumFejlTekst(t, fejl)}
        </span>
      )}
    </div>
  );
}
