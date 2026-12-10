'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useOrdbog } from '@/lib/i18n/klient';
import type { ForumVideo } from '@/lib/types';
import VideoVisning, { useVideoStatus } from '@/components/forum/VideoVisning';

// P60: billeder (og evt. én video) i et indlæg som en lav række - "kontaktark".
// Højst 3 ens firkanter står fremme (i en smal ramme, så det fylder lidt);
// resten ligger bag "+N" på den sidste. Ét billede alene vises i sin egen form
// (max 240 px højt). En video alene vises som i dag (afspiller i indlægget).
// Klik åbner fuldskærm, hvor man kan bladre gennem ALLE (pile, tastatur, swipe).

type Element = { type: 'billede'; url: string } | { type: 'video'; video: ForumVideo };

const MAKS_SYNLIGE = 3;

export default function MedieMosaik({
  billeder,
  video,
  visFejl = false,
  alt: altProp,
}: {
  billeder: string[];
  video?: ForumVideo | null;
  visFejl?: boolean;
  alt?: string;
}) {
  const tb = useOrdbog().billeder;
  const tv = useOrdbog().video;
  const alt = altProp ?? tb.standardAlt;
  const [aaben, setAaben] = useState<number | null>(null);

  // En fejlet video er ikke en flise (forfatter + stab ser en besked nedenunder).
  const brugVideo = video && video.status !== 'fejl' ? video : null;

  // Ingen billeder: videoen alene vises som i dag.
  if (billeder.length === 0) {
    return video ? <VideoVisning video={video} visFejl={visFejl} /> : null;
  }

  const elementer: Element[] = [
    ...(brugVideo ? [{ type: 'video' as const, video: brugVideo }] : []),
    ...billeder.map((url) => ({ type: 'billede' as const, url })),
  ];
  const k = elementer.length;
  const synlige = elementer.slice(0, MAKS_SYNLIGE);
  const rest = k - synlige.length;

  // Billed-nummer (til alt-tekst) tæller kun billeder.
  const billedNr = (i: number) => (brugVideo ? i : i + 1);

  return (
    <>
      {k === 1 && elementer[0].type === 'billede' ? (
        <button
          type="button"
          onClick={() => setAaben(0)}
          className="block overflow-hidden rounded-lg border border-grafit-200 transition hover:border-kobber-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-kobber-400"
          aria-label={tb.aabn(1, alt)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={elementer[0].url} alt={`${alt} 1`} loading="lazy" className="block max-h-60 max-w-full object-cover" />
        </button>
      ) : (
        <div
          className="grid max-w-md gap-1"
          style={{ gridTemplateColumns: `repeat(${synlige.length}, minmax(0, 1fr))` }}
        >
          {synlige.map((el, i) => {
            const plus = i === synlige.length - 1 && rest > 0 ? rest : 0;
            const label = plus
              ? tb.visFlere(rest)
              : el.type === 'video'
                ? tb.afspilVideo
                : tb.aabn(billedNr(i), alt);
            return (
              <button
                key={i}
                type="button"
                onClick={() => setAaben(i)}
                aria-label={label}
                className="relative aspect-square overflow-hidden rounded-lg border border-grafit-200 bg-grafit-100 transition hover:border-kobber-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-kobber-400"
              >
                {el.type === 'billede' ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={el.url} alt={`${alt} ${billedNr(i)}`} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <VideoFlise video={el.video} />
                )}
                {plus > 0 && (
                  <span className="absolute inset-0 flex items-center justify-center bg-grafit-900/60 font-display text-2xl font-bold text-white fast-palet">
                    +{plus}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {video && video.status === 'fejl' && visFejl && (
        <p className="mt-2 rounded-lg border border-kobber-200 bg-kobber-50 px-3 py-2 text-sm text-kobber-800">
          {tv.fejlet}
        </p>
      )}

      {aaben !== null && (
        <Fuldskaerm
          elementer={elementer}
          start={aaben}
          alt={alt}
          billedNr={billedNr}
          onLuk={() => setAaben(null)}
        />
      )}
    </>
  );
}

function PlayIkon() {
  return (
    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-kobber-500 shadow-lg">
      <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
        <path d="M6 4l10 6-10 6z" fill="#fff" />
      </svg>
    </span>
  );
}

// Video-flisen: stillbillede + kobber afspil-knap. Under behandling: spinner.
function VideoFlise({ video }: { video: ForumVideo }) {
  const v = useVideoStatus(video);
  const klar = v.status === 'klar' && !!v.url;
  return (
    <span className="absolute inset-0 block bg-grafit-800 fast-palet">
      {v.poster && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={v.poster}
          alt=""
          className={`absolute inset-0 h-full w-full object-cover ${klar ? '' : 'opacity-50'}`}
        />
      )}
      <span className="absolute inset-0 flex items-center justify-center">
        {klar ? (
          <PlayIkon />
        ) : (
          <span className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-kobber-300 border-t-transparent" />
        )}
      </span>
    </span>
  );
}

function Fuldskaerm({
  elementer,
  start,
  alt,
  billedNr,
  onLuk,
}: {
  elementer: Element[];
  start: number;
  alt: string;
  billedNr: (i: number) => number;
  onLuk: () => void;
}) {
  const tb = useOrdbog().billeder;
  const [i, setI] = useState(start);
  const k = elementer.length;
  const forrige = useCallback(() => setI((x) => (x - 1 + k) % k), [k]);
  const naeste = useCallback(() => setI((x) => (x + 1) % k), [k]);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onLuk();
      else if (e.key === 'ArrowLeft' && k > 1) forrige();
      else if (e.key === 'ArrowRight' && k > 1) naeste();
    };
    window.addEventListener('keydown', onKey);
    // Lås baggrunds-scroll mens overlayet er åbent.
    const forrigeOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = forrigeOverflow;
    };
  }, [onLuk, forrige, naeste, k]);

  const el = elementer[i];
  const pilKlasse =
    'absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-flade/90 text-xl font-semibold text-grafit-700 shadow-lg transition hover:bg-flade focus:outline-none focus-visible:ring-2 focus-visible:ring-kobber-400';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={el.type === 'billede' ? `${alt} ${billedNr(i)}` : tb.afspilVideo}
      onClick={onLuk}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null || k < 2) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (dx > 50) forrige();
        else if (dx < -50) naeste();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-grafit-900/85 p-4 fast-palet"
    >
      <button
        type="button"
        onClick={onLuk}
        aria-label={tb.luk}
        className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-flade/90 text-xl font-semibold text-grafit-700 shadow-lg transition hover:bg-flade focus:outline-none focus-visible:ring-2 focus-visible:ring-kobber-400"
      >
        ✕
      </button>

      {el.type === 'billede' ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={i}
          src={el.url}
          alt={`${alt} ${billedNr(i)}`}
          onClick={(e) => e.stopPropagation()}
          className="max-h-[85vh] max-w-full rounded-lg object-contain shadow-2xl"
        />
      ) : (
        <FuldskaermVideo key={i} video={el.video} />
      )}

      {k > 1 && (
        <>
          <button
            type="button"
            aria-label={tb.forrige}
            onClick={(e) => {
              e.stopPropagation();
              forrige();
            }}
            className={`${pilKlasse} left-3`}
          >
            ‹
          </button>
          <button
            type="button"
            aria-label={tb.naeste}
            onClick={(e) => {
              e.stopPropagation();
              naeste();
            }}
            className={`${pilKlasse} right-3`}
          >
            ›
          </button>
          <p className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-grafit-900/80 px-3 py-1 text-sm text-white fast-palet">
            {tb.nrAf(i + 1, k)}
          </p>
        </>
      )}
    </div>
  );
}

function FuldskaermVideo({ video }: { video: ForumVideo }) {
  const tv = useOrdbog().video;
  const v = useVideoStatus(video);
  if (v.status === 'klar' && v.url) {
    return (
      <video
        src={v.url}
        poster={v.poster ?? undefined}
        controls
        autoPlay
        playsInline
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] max-w-full rounded-lg bg-black shadow-2xl"
        aria-label={tv.videoIIndlaeg}
      />
    );
  }
  return (
    <p
      onClick={(e) => e.stopPropagation()}
      className="flex items-center gap-2 rounded-lg bg-grafit-900/90 px-4 py-3 text-center text-sm text-white fast-palet"
    >
      <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-kobber-300 border-t-transparent" />
      {tv.behandles}
    </p>
  );
}
