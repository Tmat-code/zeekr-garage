'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { relativTid } from '@/lib/i18n/format';
import { useOrdbog, useSprog } from '@/lib/i18n/klient';
import type { Kommentar } from '@/lib/types';
import Avatar from '@/components/forum/Avatar';
import {
  tilfoejKommentar,
  retKommentar,
  sletKommentar,
  markerLoesning,
} from '@/app/melding/actions';
import { startSamtaleMedBruger } from '@/app/beskeder/actions';

function KommentarKort({
  k,
  issueId,
  megId,
  erModerator,
  koer,
  pending,
}: {
  k: Kommentar;
  issueId: string;
  megId: string | null;
  erModerator: boolean;
  koer: (fn: () => Promise<void>) => void;
  pending: boolean;
}) {
  const router = useRouter();
  const t = useOrdbog();
  const sprog = useSprog();
  const k_ = t.kommentarer;
  const [redigerer, setRedigerer] = useState(false);
  // P47b: inline to-trins i stedet for native confirm().
  const [bekraefterSlet, setBekraefterSlet] = useState(false);
  const [tekst, setTekst] = useState(k.body);
  const minEgen = !!megId && k.author_id === megId;
  const kanRette = minEgen || erModerator;
  // Skriv privat til en anden ejer direkte fra deres kommentar (ikke egne, kun indlogget).
  const kanSkrive = !!megId && !!k.author_id && k.author_id !== megId;

  return (
    <div
      id={`kommentar-${k.id}`}
      className={`scroll-mt-24 rounded-xl border p-4 ${
        k.is_solution ? 'border-l-4 border-l-kobber-500 border-grafit-200 bg-grafit-50' : 'border-grafit-200 bg-flade'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Avatar url={k.author_avatar} navn={k.author_navn} px={28} />
          <span className="font-medium text-grafit-900">{k.author_navn || k_.ejer}</span>
        </div>
        <span className="text-xs text-grafit-400">{relativTid(k.created_at, sprog)}</span>
      </div>

      {k.is_solution && (
        <span className="mt-1 inline-block text-xs font-semibold text-kobber-700">
          {k_.markeretLoesning}
        </span>
      )}

      {redigerer ? (
        <div className="mt-2 space-y-2">
          <textarea
            className="input min-h-[80px]"
            value={tekst}
            onChange={(e) => setTekst(e.target.value)}
          />
          <div className="flex gap-2">
            <button
              className="btn-primary !py-1.5 text-sm"
              disabled={pending}
              onClick={() =>
                koer(async () => {
                  await retKommentar(k.id, issueId, tekst);
                  setRedigerer(false);
                })
              }
            >
              {k_.gem}
            </button>
            <button
              className="btn-ghost !py-1.5 text-sm"
              onClick={() => {
                setTekst(k.body);
                setRedigerer(false);
              }}
            >
              {t.faellesFejl.annuller}
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-1.5 whitespace-pre-line text-grafit-800">{k.body}</p>
      )}

      {!redigerer && (erModerator || kanRette || kanSkrive) && (
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
          {kanSkrive && (
            <button
              className="text-grafit-500 hover:text-kobber-700"
              disabled={pending}
              onClick={() =>
                koer(async () => {
                  const convId = await startSamtaleMedBruger(k.author_id!);
                  router.push(`/beskeder/${convId}`);
                })
              }
            >
              {k_.skrivPrivat}
            </button>
          )}
          {erModerator && (
            <button
              className="font-medium text-kobber-700"
              disabled={pending}
              onClick={() => koer(() => markerLoesning(k.id, issueId, !k.is_solution))}
            >
              {k.is_solution ? k_.fjernLoesning : k_.markerLoesning}
            </button>
          )}
          {kanRette && (
            <>
              <button
                className="text-grafit-500 hover:text-kobber-700"
                onClick={() => setRedigerer(true)}
              >
                {k_.ret}
              </button>
              {bekraefterSlet ? (
                <span className="flex flex-wrap items-center gap-1">
                  <span className="mr-1 text-xs text-grafit-500">{k_.bekraeftSlet}</span>
                  <button
                    className="rounded-lg bg-kobber-600 px-2.5 py-1 text-sm font-semibold text-white hover:bg-kobber-700 disabled:opacity-60"
                    disabled={pending}
                    onClick={() => koer(() => sletKommentar(k.id, issueId))}
                  >
                    {k_.jaSlet}
                  </button>
                  <button
                    className="btn-ghost !px-2 !py-1 text-sm"
                    disabled={pending}
                    onClick={() => setBekraefterSlet(false)}
                  >
                    {t.faellesFejl.annuller}
                  </button>
                </span>
              ) : (
                <button
                  className="text-grafit-500 hover:text-kobber-700"
                  disabled={pending}
                  onClick={() => setBekraefterSlet(true)}
                >
                  {k_.slet}
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function Kommentarer({
  issueId,
  kommentarer,
  megId,
  erModerator,
  isLoggedIn,
  naeste,
}: {
  issueId: string;
  kommentarer: Kommentar[];
  megId: string | null;
  erModerator: boolean;
  isLoggedIn: boolean;
  naeste: string;
}) {
  const t = useOrdbog();
  const k_ = t.kommentarer;
  const [ny, setNy] = useState('');
  const [fejl, setFejl] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function koer(fn: () => Promise<void>) {
    setFejl(null);
    start(async () => {
      try {
        await fn();
      } catch (e: any) {
        setFejl(e?.message ?? t.faellesFejl.nogetGikGalt);
      }
    });
  }

  function send() {
    setFejl(null);
    start(async () => {
      try {
        await tilfoejKommentar(issueId, ny);
        setNy('');
      } catch (e: any) {
        setFejl(e?.message ?? k_.kunneIkkeSende);
      }
    });
  }

  return (
    <section className="mt-6">
      <h2 className="text-lg font-semibold text-grafit-900">
        {k_.titel(kommentarer.length)}
      </h2>
      <p className="mt-0.5 text-sm text-grafit-500">{k_.intro}</p>

      <div className="mt-4 space-y-3">
        {kommentarer.length === 0 ? (
          <p className="text-sm text-grafit-500">{k_.ingen}</p>
        ) : (
          kommentarer.map((k) => (
            <KommentarKort
              key={k.id}
              k={k}
              issueId={issueId}
              megId={megId}
              erModerator={erModerator}
              koer={koer}
              pending={pending}
            />
          ))
        )}
      </div>

      {/* Skrivefelt */}
      <div className="mt-4">
        {isLoggedIn ? (
          <div className="space-y-2">
            <textarea
              className="input min-h-[90px]"
              value={ny}
              onChange={(e) => setNy(e.target.value)}
              placeholder={k_.ph}
            />
            <div className="flex items-center gap-3">
              <button
                className="btn-primary !py-2 text-sm"
                disabled={pending || !ny.trim()}
                onClick={send}
              >
                {k_.send}
              </button>
              {fejl && <span className="text-sm text-kobber-700">{fejl}</span>}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-grafit-200 bg-grafit-50 px-4 py-3 text-sm text-grafit-600">
            <Link
              href={`/login?naeste=${encodeURIComponent(naeste)}`}
              className="font-medium text-kobber-700 hover:underline"
            >
              {t.faellesFejl.logInd}
            </Link>
            {k_.forAtKommentere}
          </div>
        )}
      </div>
    </section>
  );
}
