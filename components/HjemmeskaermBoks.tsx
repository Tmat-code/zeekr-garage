'use client';

// P101: lille boks "Få garagen på hjemmeskærmen" - KUN på forsiden og i Min garage.
// Skjult fra ikonet og på computer; i Min garage kun på Android (på iPhone viser
// notifikations-kortet allerede trinene). Android/Chrome: én knap, der åbner
// Chromes egen installations-dialog. iPhone/Safari: trinene fra push-kortet +
// at ikonet har sit eget login. × huskes for altid på enheden.
// Tegnes først i browseren (ingen boks i server-HTML'en).

import { useEffect, useState } from 'react';
import { useOrdbog } from '@/lib/i18n/klient';
import { denneEnhed } from '@/lib/push-genoptag';
import { boksTilstand, type BoksSide, type BoksTilstand } from '@/lib/hjem-boks';
import { boksErLukket, brugtPrompt, erInstalleret, hentPrompt, lukBoks, lyt } from '@/lib/hjem-boks-lager';

// Så længe venter vi på Chromes tilbud, før vi viser trinene i stedet.
const VENT_MS = 1500;

export default function HjemmeskaermBoks({ side, className = '' }: { side: BoksSide; className?: string }) {
  const ord = useOrdbog();
  const t = ord.hjemBoks;
  const [tilstand, setTilstand] = useState<BoksTilstand | null>(null);

  useEffect(() => {
    const enhed = denneEnhed();
    let venter = true;
    const opdater = () =>
      setTilstand(
        boksTilstand(enhed, {
          side,
          lukket: boksErLukket(),
          installeret: erInstalleret(),
          harPrompt: !!hentPrompt(),
          venter,
        }),
      );
    opdater();
    const stop = lyt(opdater);
    const timer = setTimeout(() => {
      venter = false;
      opdater();
    }, VENT_MS);
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, [side]);

  if (!tilstand) return null;

  function luk() {
    lukBoks();
    setTilstand(null);
  }

  async function installer() {
    const p = hentPrompt();
    if (!p) return;
    try {
      await p.prompt();
      const valg = await p.userChoice;
      brugtPrompt();
      if (valg.outcome === 'accepted') setTilstand(null);
    } catch {
      brugtPrompt();
    }
  }

  const trin = [ord.push.iphoneTrin[0], ord.push.iphoneTrin[1], t.iphoneTrin3];

  return (
    <div className={className}>
      <section
        aria-label={t.titel}
        className="relative flex max-w-xl flex-col gap-2.5 rounded-xl border border-kobber-200 bg-white px-4 py-3.5 shadow-sm"
      >
        <button
          type="button"
          onClick={luk}
          aria-label={t.luk}
          className="absolute right-1 top-1 flex h-10 w-10 items-center justify-center rounded-lg text-grafit-500 hover:text-kobber-700"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
        <div className="flex items-center gap-2.5 pr-9">
          <img src="/icon-192.png" alt="" width={36} height={36} className="h-9 w-9 flex-none rounded-lg" />
          <p className="text-[15px] font-bold leading-snug text-grafit-800">{t.titel}</p>
        </div>
        <p className="text-sm leading-snug text-grafit-600">{t.tekst}</p>

        {tilstand === 'androidKnap' && (
          <button
            type="button"
            onClick={installer}
            className="min-h-[44px] rounded-lg bg-kobber-600 px-4 font-semibold text-white hover:bg-kobber-700"
          >
            {t.knap}
          </button>
        )}

        {tilstand === 'androidTrin' && (
          <p className="rounded-lg bg-kobber-50 px-3 py-2 text-sm leading-snug text-grafit-800">{t.androidTrin}</p>
        )}

        {tilstand === 'iphone' && (
          <>
            {/* Torben 7-12: Safari-linjen ("Nemmest i Safari", Torben 7-12 15.11 - Chrome på iPhone kan også) står FØR trinene - folk følger dem i rækkefølge. */}
            <p className="text-sm font-semibold leading-snug text-grafit-800">{t.iphoneIntro}</p>
            <ol className="flex flex-col gap-2">
              {trin.map((tekst, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full bg-kobber-600 text-xs font-bold text-white">
                    {i + 1}
                  </span>
                  <span className="text-sm leading-snug text-grafit-700">{tekst}</span>
                </li>
              ))}
            </ol>
            <p className="text-sm leading-snug text-grafit-800">{t.iphoneLogin}</p>
          </>
        )}
      </section>
    </div>
  );
}
