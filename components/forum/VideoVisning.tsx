'use client';

import { useEffect, useRef, useState } from 'react';
import { hentVideoStatus } from '@/app/forum/video-actions';
import { videoFingeraftryk } from '@/lib/video';
import type { ForumVideo } from '@/lib/types';
import { useOrdbog } from '@/lib/i18n/klient';

// P59: video i et forum-indlæg. Klar -> afspiller (henter intet før man trykker
// play, så siden ikke bliver tungere). Under behandling -> stillbillede (når det
// findes) + "Videoen behandles ...", og siden spørger selv hvert 8. sek. og
// skifter til afspilleren uden genindlæsning. Fejlet -> kun forfatteren og
// staben ser en besked; andre ser intet.

const INTERVAL_MS = 8000;
const MAKS_VENT_MS = 20 * 60 * 1000;

// P60: status-tjekket er trukket ud, så mosaikkens video-flise (MedieMosaik)
// også skifter fra "behandles" til klar uden genindlæsning.
export function useVideoStatus(video: ForumVideo): ForumVideo {
  const [v, setV] = useState<ForumVideo>(video);
  const startRef = useRef(Date.now());

  // Ny data fra serveren (fx efter router.refresh) vinder.
  useEffect(() => setV(video), [video]);

  const venter = v.status === 'venter' || v.status === 'behandles' || v.status === 'uploader';
  useEffect(() => {
    if (!venter) return;
    let stop = false;
    const timer = window.setInterval(async () => {
      if (stop) return;
      if (Date.now() - startRef.current > MAKS_VENT_MS) {
        window.clearInterval(timer);
        return;
      }
      if (document.visibilityState === 'hidden') return;
      try {
        const [ny] = await hentVideoStatus([v.id], [videoFingeraftryk(v)]);
        if (!stop && ny) setV(ny);
      } catch {
        /* prøv igen ved næste tik */
      }
    }, INTERVAL_MS);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, [venter, v]);

  return v;
}

export default function VideoVisning({ video, visFejl }: { video: ForumVideo; visFejl: boolean }) {
  const t = useOrdbog().video;
  const v = useVideoStatus(video);

  const staaende = !!v.bredde && !!v.hoejde && v.hoejde > v.bredde;
  const forhold = v.bredde && v.hoejde ? `${v.bredde} / ${v.hoejde}` : staaende ? '9 / 16' : '16 / 9';

  if (v.status === 'klar' && v.url) {
    return (
      <div className={`mt-2 overflow-hidden rounded-xl bg-grafit-900 ${staaende ? 'max-w-xs' : 'max-w-md'} fast-palet`}>
        <video
          className="block max-h-[70vh] w-full"
          style={{ aspectRatio: forhold }}
          src={v.url}
          poster={v.poster ?? undefined}
          controls
          playsInline
          preload="none"
          aria-label={t.videoIIndlaeg}
        />
      </div>
    );
  }

  if (v.status === 'fejl') {
    return visFejl ? (
      <p className="mt-2 rounded-lg border border-kobber-200 bg-kobber-50 px-3 py-2 text-sm text-kobber-800">
        {t.fejlet}
      </p>
    ) : null;
  }

  return (
    <div
      className={`relative mt-2 overflow-hidden rounded-xl bg-grafit-800 ${staaende ? 'max-w-xs' : 'max-w-md'} fast-palet`}
      style={{ aspectRatio: forhold }}
    >
      {v.poster && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={v.poster} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
      )}
      <div className="absolute inset-0 flex items-center justify-center p-4">
        <p className="flex items-center gap-2 rounded-lg bg-grafit-900/80 px-3 py-2 text-center text-sm text-white fast-palet">
          <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-kobber-300 border-t-transparent" />
          {t.behandles}
        </p>
      </div>
    </div>
  );
}
