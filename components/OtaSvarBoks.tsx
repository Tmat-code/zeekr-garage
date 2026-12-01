'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useOrdbog } from '@/lib/i18n/klient';
import { tolkVersion } from '@/lib/ota-version';
import { fjernOtaSvar, svarOta, type OtaSvarFejl } from '@/app/melding/ota-svar-actions';
import type { OtaSvarKontekst } from '@/lib/ota-svar';

// P63: "Stadig der / Rettet for mig" efter en OTA. Holdes adskilt fra "mig med".
// Ejeren vælger sin version fra OTA-siden for modellen eller skriver den selv
// (fast regel, se lib/ota-version.ts). Ét svar pr. version, kan skiftes/fjernes.

const ANDEN = '__anden__';

export default function OtaSvarBoks({
  issueId,
  kontekst,
  isLoggedIn,
  naeste,
}: {
  issueId: string;
  kontekst: OtaSvarKontekst;
  isLoggedIn: boolean;
  naeste: string;
}) {
  const t = useOrdbog();
  const o = t.otaSvar;
  const router = useRouter();
  const [pending, start] = useTransition();
  const [fejl, setFejl] = useState<OtaSvarFejl | null>(null);

  const { aktiveModeller, mineModelIds, tal, mine, modelNavne } = kontekst;
  const mineModeller = aktiveModeller.filter((m) => mineModelIds.includes(m.modelId));
  const flereModeller = new Set(tal.map((r) => r.modelId)).size > 1 || aktiveModeller.length > 1;
  const modelNavn = (id: string) => (modelNavne[id] ?? '').replace('Zeekr ', '');

  const [modelId, setModelId] = useState(mineModeller[0]?.modelId ?? '');
  const model = mineModeller.find((m) => m.modelId === modelId) ?? mineModeller[0];

  // Standard: den version jeg senest har svaret på for modellen, ellers nyeste OTA.
  const startValg = useMemo(() => {
    if (!model) return '';
    const mitSenest = mine.find((s) => s.modelId === model.modelId);
    if (mitSenest && model.versioner.some((v) => v.noegle === mitSenest.noegle)) return mitSenest.noegle;
    return model.versioner[0]?.noegle ?? ANDEN;
  }, [model, mine]);
  const [valg, setValg] = useState(startValg);
  const [skrevet, setSkrevet] = useState('');

  // Versioner jeg har svaret på, som ikke står på OTA-siden, skal også kunne vælges.
  const valgListe = model
    ? [
        ...model.versioner,
        ...mine
          .filter((s) => s.modelId === model.modelId && !model.versioner.some((v) => v.noegle === s.noegle))
          .map((s) => ({ noegle: s.noegle, visning: s.visning })),
      ]
    : [];

  const tolket = valg === ANDEN ? tolkVersion(skrevet) : null;
  const valgtNoegle = valg === ANDEN ? tolket?.noegle ?? null : valg;
  const valgtVisning =
    valg === ANDEN ? tolket?.visning ?? null : valgListe.find((v) => v.noegle === valg)?.visning ?? null;
  const mitSvar = model && valgtNoegle
    ? mine.find((s) => s.modelId === model.modelId && s.noegle === valgtNoegle)
    : undefined;

  function svar(s: 'stadig' | 'rettet') {
    if (!model || !valgtNoegle || !valgtVisning) {
      setFejl('ugyldigVersion');
      return;
    }
    setFejl(null);
    start(async () => {
      const r = await svarOta(issueId, model.modelId, valg === ANDEN ? skrevet : valgtVisning, s);
      if (!r.ok) setFejl(r.fejl);
      else {
        if (valg === ANDEN) {
          setValg(valgtNoegle);
          setSkrevet('');
        }
        router.refresh();
      }
    });
  }

  function fjern() {
    if (!model || !mitSvar) return;
    setFejl(null);
    start(async () => {
      const r = await fjernOtaSvar(issueId, model.modelId, mitSvar.noegle);
      if (!r.ok) setFejl(r.fejl);
      else {
        // En selvskrevet version forsvinder fra listen, når svaret fjernes.
        if (!model.versioner.some((v) => v.noegle === mitSvar.noegle)) {
          setValg(model.versioner[0]?.noegle ?? ANDEN);
        }
        router.refresh();
      }
    });
  }


  const svarKnap = (s: 'stadig' | 'rettet') => {
    const aktiv = mitSvar?.svar === s;
    return (
      <button
        type="button"
        disabled={pending}
        aria-pressed={aktiv}
        onClick={() => svar(s)}
        className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-60 ${
          aktiv
            ? 'border-kobber-600 bg-kobber-600 text-white'
            : 'border-grafit-300 bg-white text-grafit-700 hover:border-kobber-500 hover:text-kobber-700'
        }`}
      >
        {s === 'stadig' ? o.stadig : o.rettet}
      </button>
    );
  };

  return (
    <div className="mt-4 rounded-2xl border border-grafit-200 bg-white p-5" id="ota-svar">
      <h2 className="font-semibold text-grafit-900">🔄 {o.titel}</h2>

      {aktiveModeller.length > 0 && model && (
        <div className={pending ? 'opacity-70' : ''}>
          <p className="mt-0.5 text-sm text-grafit-500">{o.intro}</p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {mineModeller.length > 1 && (
              <>
                <label className="text-sm text-grafit-600" htmlFor="ota-model">{o.model}</label>
                <select
                  id="ota-model"
                  className="input !w-auto !py-1 text-sm"
                  value={model.modelId}
                  onChange={(e) => {
                    setModelId(e.target.value);
                    const m = mineModeller.find((x) => x.modelId === e.target.value);
                    setValg(m?.versioner[0]?.noegle ?? ANDEN);
                  }}
                >
                  {mineModeller.map((m) => (
                    <option key={m.modelId} value={m.modelId}>{m.modelNavn}</option>
                  ))}
                </select>
              </>
            )}
            {valg !== ANDEN ? (
              <>
                <label className="text-sm text-grafit-600" htmlFor="ota-version">{o.minVersion}</label>
                <select
                  id="ota-version"
                  className="input !w-auto !py-1 font-mono text-sm"
                  value={valg}
                  onChange={(e) => {
                    setValg(e.target.value);
                    setFejl(null);
                  }}
                >
                  {valgListe.map((v) => (
                    <option key={v.noegle} value={v.noegle}>{v.visning}</option>
                  ))}
                  <option value={ANDEN}>{o.ikkeHer}</option>
                </select>
              </>
            ) : (
              <>
                <label className="text-sm text-grafit-600" htmlFor="ota-skriv">{o.skrivVersion}</label>
                <input
                  id="ota-skriv"
                  className="input !w-36 !py-1 font-mono text-sm"
                  value={skrevet}
                  maxLength={40}
                  placeholder={o.versionPh}
                  onChange={(e) => {
                    setSkrevet(e.target.value);
                    setFejl(null);
                  }}
                />
                <span className="text-sm text-grafit-500">
                  {tolket ? (
                    <>{o.gemmesSom(tolket.visning)}</>
                  ) : skrevet.trim() ? (
                    <span className="text-kobber-700">{o.formatHjaelp}</span>
                  ) : null}
                </span>
                {valgListe.length > 0 && (
                  <button
                    type="button"
                    className="text-sm text-kobber-700 underline hover:text-kobber-800"
                    onClick={() => {
                      setValg(valgListe[0].noegle);
                      setSkrevet('');
                      setFejl(null);
                    }}
                  >
                    {o.tilListen}
                  </button>
                )}
              </>
            )}
          </div>
          {valg === ANDEN && <p className="mt-1 text-xs text-grafit-400">{t.meld.softwareHjaelp}</p>}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {svarKnap('stadig')}
            {svarKnap('rettet')}
            {mitSvar && valgtVisning && (
              <span className="text-sm text-grafit-600">
                {o.ditSvar(mitSvar.svar === 'stadig' ? o.stadig : o.rettet, valgtVisning)}{' '}
                <button
                  type="button"
                  disabled={pending}
                  onClick={fjern}
                  className="text-kobber-700 underline hover:text-kobber-800"
                >
                  {o.fjern}
                </button>
              </span>
            )}
          </div>
          {fejl && <p className="mt-2 text-sm text-kobber-700">{o.fejl[fejl]}</p>}
        </div>
      )}

      {aktiveModeller.length > 0 && !model && (
        <p className="mt-1 text-sm text-grafit-500">
          {isLoggedIn ? (
            o.kunEjere(aktiveModeller.map((m) => m.modelNavn).join(', '))
          ) : (
            <>
              <Link href={`/login?naeste=${encodeURIComponent(naeste)}`} className="font-medium text-kobber-700 hover:text-kobber-800">
                {o.logInd}
              </Link>
              {o.forAtSvare}
            </>
          )}
        </p>
      )}

      {tal.length > 0 && (
        <ul className="mt-3 space-y-0.5 text-sm text-grafit-700">
          {tal.map((r) => (
            <li key={`${r.modelId}|${r.noegle}`}>
              {o.linje(
                flereModeller ? `${modelNavn(r.modelId)} ${r.visning}` : r.visning,
                r.stadig,
                r.rettet,
              )}{' '}
              {!r.lagtInd && <span className="text-xs text-grafit-400">{o.ikkeLagtInd}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
