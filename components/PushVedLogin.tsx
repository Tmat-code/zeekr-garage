'use client';

import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useOrdbog, useSprog } from '@/lib/i18n/klient';
import { denneEnhed, genoptagPush } from '@/lib/push-genoptag';
import { bjaelkeSkjultFra, skjulBjaelke } from '@/lib/push-oensket';
import { skalViseBjaelke } from '@/lib/push-enhed';
import LogUdForm from '@/components/LogUdForm';

// P93e: kører på alle sider for en indlogget bruger.
// (1) Push starter selv igen efter log ind på samme enhed (samme konto) -
//     se lib/push-genoptag.ts.
// (2) Bjælken "Du får beskeder fra garagen et andet sted ... Her er du logget
//     ind som <navn>" på en telefon/tablet, når brugeren har push på en anden
//     telefon/tablet, men ikke i denne browser (Torben 6-12: på iPhone er
//     ikonet og Safari hver sit login; på Android har en anden browser end
//     Chrome sit eget login). "Log ud her" logger kun denne browser ud.
//     "Ikke nu" skjuler den i 30 dage i denne browser.
export default function PushVedLogin({ userId, vapidNoegle }: { userId: string; vapidNoegle: string | null }) {
  const t = useOrdbog().push;
  const sprog = useSprog();
  const [navn, setNavn] = useState<string | null>(null);

  useEffect(() => {
    let aktiv = true;
    (async () => {
      try {
        const res = vapidNoegle ? await genoptagPush(userId, vapidNoegle, sprog) : 'intet';
        const enhed = denneEnhed();
        if (enhed.type === 'computer' || (enhed.ios && enhed.fraHjem)) return;
        const sb = supabaseBrowser();
        let egetEndpoint: string | null = null;
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration('/');
          const sub = await reg?.pushManager?.getSubscription();
          egetEndpoint = sub?.endpoint ?? null;
        }
        const { data: rk } = await sb.from('push_abonnementer').select('endpoint, enhed');
        const raekker = (rk ?? []) as { endpoint: string; enhed: string | null }[];
        const egenTilmeldt = res === 'til' || raekker.some((r) => r.endpoint === egetEndpoint);
        const andreKoder = raekker.filter((r) => r.endpoint !== egetEndpoint).map((r) => r.enhed ?? '');
        if (!skalViseBjaelke({ enhed, egenTilmeldt, andreKoder, skjultFra: bjaelkeSkjultFra(), nu: Date.now() })) return;
        const { data: p } = await sb.from('profiles').select('display_name').eq('id', userId).maybeSingle();
        if (aktiv) setNavn((p as { display_name?: string } | null)?.display_name?.trim() || '-');
      } catch {
        /* best-effort - ingen bjælke */
      }
    })();
    return () => {
      aktiv = false;
    };
    // Én gang pr. side-indlæsning (layoutet genbruges ved klient-navigation).
  }, [userId]);

  if (!navn) return null;

  const [foer, efter] = t.bjaelkeTekst.split('{navn}');
  return (
    <div className="border-b border-kobber-200 bg-kobber-50" role="region" aria-label={t.bjaelkeAria}>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
        <p className="min-w-0 flex-1 basis-64 text-sm leading-snug text-grafit-800">
          {foer}
          <strong className="font-semibold">{navn}</strong>
          {efter}
        </p>
        <div className="flex flex-none items-center gap-2">
          <LogUdForm>
            <button
              type="submit"
              className="min-h-[40px] rounded-lg bg-kobber-600 px-3.5 text-sm font-semibold text-white hover:bg-kobber-700"
            >
              {t.bjaelkeLogUd}
            </button>
          </LogUdForm>
          <button
            type="button"
            onClick={() => {
              skjulBjaelke();
              setNavn(null);
            }}
            className="min-h-[40px] rounded-lg border border-grafit-200 bg-white px-3.5 text-sm font-semibold text-grafit-700 hover:bg-grafit-50"
          >
            {t.bjaelkeIkkeNu}
          </button>
        </div>
      </div>
    </div>
  );
}
