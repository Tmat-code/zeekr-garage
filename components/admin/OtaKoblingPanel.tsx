'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { fjernKobling, koblFejl, soegFejlTilOta, type KoblingFund } from '@/app/admin/ota-actions';
import { fordelPaaLinjer } from '@/lib/ota-kobling-kerne';
import type { OtaKobling } from '@/lib/ota-kobling';

// P94b: "Koble til fejl" pr. note-linje i et OTA-opslag (lærredet "P94 - OTA-match",
// den nemme løsning). Torben vælger selv de meldte fejl, en linje handler om.
// Intet her ændrer status på en melding, og der sendes ingen klokke eller mail -
// meldingen får kun mærket "Zeekr siger, at ... retter denne fejl".

const STATUS: Record<string, string> = {
  ny: 'Ny',
  bekraeftet: 'Bekræftet',
  sendt_til_zeekr: 'Sendt til Zeekr',
  loest_i_ota: 'Løst i OTA',
  afklaret: 'Afklaret',
  afvist: 'Afvist',
};

function KobletFejl({
  k,
  pending,
  onFjern,
}: {
  k: OtaKobling;
  pending: boolean;
  onFjern: () => void;
}) {
  const aaben = ['ny', 'bekraeftet', 'sendt_til_zeekr'].includes(k.status);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-kobber-50 px-3 py-2">
      <span aria-hidden="true" className="text-kobber-700">✓</span>
      <span className="min-w-0 flex-1">
        <a href={`/melding/${k.issueId}`} target="_blank" className="font-semibold text-grafit-900 hover:text-kobber-700">
          {k.titel}
        </a>{' '}
        <span className="text-xs text-grafit-500">
          {k.migMed} mig med{!aaben && ` · ${STATUS[k.status] ?? k.status} - mærket vises ikke`}
        </span>
      </span>
      <button
        type="button"
        disabled={pending}
        onClick={onFjern}
        className="min-h-[2.75rem] px-2 text-sm text-kobber-700 underline hover:text-kobber-800 disabled:opacity-60"
      >
        Fjern
      </button>
    </div>
  );
}

function Soegning({
  updateId,
  linjeNr,
  modelTekst,
  onLuk,
}: {
  updateId: string;
  linjeNr: number;
  modelTekst: string;
  onLuk: () => void;
}) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [fund, setFund] = useState<KoblingFund[] | null>(null);
  const [fejl, setFejl] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const tur = useRef(0);

  useEffect(() => {
    const min = ++tur.current;
    const t = setTimeout(async () => {
      const r = await soegFejlTilOta(updateId, q);
      if (min !== tur.current) return; // et nyere søg er på vej
      if ('fejl' in r) {
        setFejl(r.fejl);
        setFund([]);
      } else {
        setFejl(null);
        setFund(r.fund);
      }
    }, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [q, updateId]);

  const vaelg = (issueId: string) => {
    setFejl(null);
    start(async () => {
      const r = await koblFejl(updateId, issueId, linjeNr);
      if (r && 'fejl' in r) setFejl(r.fejl);
      else {
        router.refresh();
        onLuk();
      }
    });
  };

  const vist = (fund ?? []).filter((f) => f.kobletLinje !== linjeNr);

  return (
    <div className={`space-y-2 border-t border-grafit-100 pt-3 ${pending ? 'opacity-60' : ''}`}>
      <label className="block text-xs font-medium text-grafit-600">
        Søg i åbne fejl på {modelTekst}
        <input
          className="input mt-1 !text-base"
          value={q}
          autoFocus
          maxLength={80}
          onChange={(e) => setQ(e.target.value)}
          placeholder="fx sele, acc, sæde"
        />
      </label>
      {fund === null ? (
        <p className="text-xs text-grafit-400">Henter ...</p>
      ) : vist.length === 0 ? (
        <p className="text-sm text-grafit-500">{q ? 'Ingen åbne fejl matcher.' : 'Ingen åbne fejl at koble.'}</p>
      ) : (
        <ul className="divide-y divide-grafit-100">
          {vist.map((f) => (
            <li key={f.issueId} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1.5">
              <span className="min-w-0 flex-1">
                <a href={`/melding/${f.issueId}`} target="_blank" className="font-medium text-grafit-900 hover:text-kobber-700">
                  {f.titel}
                </a>{' '}
                <span className="text-xs text-grafit-500">
                  {f.migMed} mig med · {f.modeller} · {STATUS[f.status] ?? f.status}
                  {f.kobletLinje !== null && ` · koblet til linje ${f.kobletLinje} nu`}
                </span>
              </span>
              <button
                type="button"
                disabled={pending}
                onClick={() => vaelg(f.issueId)}
                className="min-h-[2.75rem] rounded-lg bg-kobber-600 px-3 text-sm font-semibold text-white hover:bg-kobber-700 disabled:opacity-60"
              >
                {f.kobletLinje !== null ? 'Flyt hertil' : 'Vælg'}
              </button>
            </li>
          ))}
        </ul>
      )}
      {fejl && <p className="text-sm text-kobber-700">{fejl}</p>}
      <button type="button" onClick={onLuk} className="min-h-[2.75rem] text-sm text-grafit-500 underline">
        Luk - ingen af dem
      </button>
    </div>
  );
}

export default function OtaKoblingPanel({
  updateId,
  version,
  punkter,
  modelTekst,
  koblinger,
  redigerer = false,
}: {
  updateId: string;
  version: string;
  punkter: string[];
  modelTekst: string;
  koblinger: OtaKobling[];
  redigerer?: boolean;
}) {
  const router = useRouter();
  const [aabenLinje, setAabenLinje] = useState<number | null>(null);
  const [pending, start] = useTransition();
  const [fejl, setFejl] = useState<string | null>(null);
  const { pr, aendrede } = fordelPaaLinjer(punkter, koblinger);
  const nKoblet = pr.filter((l) => l.length > 0).length;

  const fjern = (k: OtaKobling) => {
    setFejl(null);
    start(async () => {
      const r = await fjernKobling(k.id, k.issueId);
      if (r && 'fejl' in r) setFejl(r.fejl);
      else router.refresh();
    });
  };

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-grafit-200 bg-grafit-50 p-3 sm:p-4" id={`kobling-${updateId}`}>
      <div>
        <h3 className="font-semibold text-grafit-900">Hvilke meldte fejl siger noten til {version} er rettet?</h3>
        <p className="mt-0.5 text-sm text-grafit-600">
          Handler en linje om en fejl, der er meldt ind, så tryk "Koble til fejl" og vælg den. Resten springer du
          bare over. Intet her ændrer status på en melding, og der sendes ingen klokke eller mail - fejlen får kun
          mærket "Zeekr siger, at {version} retter denne fejl - er den rettet hos dig?", og ejerne svarer med
          "Stadig der / Rettet for mig".
        </p>
        {redigerer && (
          <p className="mt-1 text-xs text-grafit-500">Linjerne her er den gemte note. Retter du noten, så gem først.</p>
        )}
        <p className="mt-1 text-sm text-grafit-500">
          {nKoblet} af {punkter.length} {punkter.length === 1 ? 'linje' : 'linjer'} koblet til en fejl
        </p>
      </div>

      {punkter.length === 0 && (
        <p className="text-sm text-grafit-500">Opslaget har ingen note-linjer, så der er intet at koble.</p>
      )}

      <div className="space-y-2">
        {punkter.map((linje, i) => {
          const nr = i + 1;
          return (
            <div
              key={nr}
              className={`space-y-2 rounded-xl border bg-white px-3 py-3 sm:px-4 ${pr[i].length ? 'border-kobber-300' : 'border-grafit-200'}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div className="min-w-0 flex-1 basis-72 text-sm text-grafit-800">
                  <span className="text-xs text-grafit-500">Linje {nr}</span>
                  <br />
                  {linje}
                </div>
                {aabenLinje !== nr && (
                  <button
                    type="button"
                    onClick={() => setAabenLinje(nr)}
                    className="min-h-[2.75rem] rounded-lg border border-kobber-500 bg-white px-3 text-sm font-semibold text-kobber-700 hover:bg-kobber-50"
                  >
                    Koble til fejl
                  </button>
                )}
              </div>
              {pr[i].map((k) => (
                <KobletFejl key={k.id} k={k} pending={pending} onFjern={() => fjern(k)} />
              ))}
              {aabenLinje === nr && (
                <Soegning
                  updateId={updateId}
                  linjeNr={nr}
                  modelTekst={modelTekst}
                  onLuk={() => setAabenLinje(null)}
                />
              )}
            </div>
          );
        })}
      </div>

      {aendrede.length > 0 && (
        <div className="space-y-2 rounded-xl border border-dashed border-grafit-300 bg-white px-3 py-3 sm:px-4">
          <p className="text-sm text-grafit-700">
            Koblet til en linje, der ikke står i noten længere. Mærket viser den gamle linje - fjern koblingen, eller
            kobl fejlen til en af linjerne ovenfor.
          </p>
          {aendrede.map((k) => (
            <div key={k.id} className="space-y-1">
              <p className="text-xs text-grafit-500">
                Linje {k.linjeNr} (før): "{k.linjeTekst}"
              </p>
              <KobletFejl k={k} pending={pending} onFjern={() => fjern(k)} />
            </div>
          ))}
        </div>
      )}
      {fejl && <p className="text-sm text-kobber-700">{fejl}</p>}
    </div>
  );
}
