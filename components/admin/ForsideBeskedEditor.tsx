'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { PlanlagtBesked } from '@/lib/queries';
import {
  gemPlanlagtBesked,
  sletPlanlagtBesked,
  stopPlanlagtBesked,
  type ForsideSvar,
} from '@/app/admin/admin-actions';
import OversaettelsesFelter from '@/components/admin/OversaettelsesFelter';
import { OVERSAETTELSE_MAKS_BESKED, type Oversaettelser } from '@/lib/i18n/indhold';
import { isoTilDkInput, visDkTid } from '@/lib/dk-tid';

// P62: planlagte forside-beskeder. Flere beskeder med start + valgfri slut.
// Kun én vises ad gangen: den der kører nu og startede senest. Admin-flade =
// dansk UI (som den gamle editor).

type Udkast = {
  id: string | null;
  message: string;
  ov: Oversaettelser<'message'>;
  starter: string; // datetime-local, dansk tid
  slutter: string; // '' = ingen slut
};

function nytUdkast(): Udkast {
  // Start forudfyldt med nu (rundet ned til hele minutter).
  return { id: null, message: '', ov: {}, starter: isoTilDkInput(new Date().toISOString()), slutter: '' };
}

function koerer(b: PlanlagtBesked, nu: number) {
  return new Date(b.starter).getTime() <= nu && (!b.slutter || new Date(b.slutter).getTime() > nu);
}

function periodeTekst(b: PlanlagtBesked) {
  return b.slutter
    ? `${visDkTid(b.starter)} - ${visDkTid(b.slutter)}`
    : `Fra ${visDkTid(b.starter)} - ingen slut`;
}

export default function ForsideBeskedEditor({
  beskeder,
  klar,
}: {
  beskeder: PlanlagtBesked[];
  klar: boolean;
}) {
  const router = useRouter();
  const [udkast, setUdkast] = useState<Udkast | null>(null);
  const [pending, start] = useTransition();
  const [fejl, setFejl] = useState<string | null>(null);
  const [kvit, setKvit] = useState<string | null>(null);
  const [bekraefter, setBekraefter] = useState<string | null>(null); // id der skal slettes

  // Grupperne følger uret: genberegn hvert halve minut, så en besked selv
  // flytter fra "Kommende" til "Vises nu" uden genindlæsning.
  const [nu, setNu] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNu(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const aktive = beskeder
    .filter((b) => koerer(b, nu))
    .sort((a, b) => +new Date(b.starter) - +new Date(a.starter));
  const kommende = beskeder
    .filter((b) => new Date(b.starter).getTime() > nu)
    .sort((a, b) => +new Date(a.starter) - +new Date(b.starter));
  const udloebne = beskeder
    .filter((b) => b.slutter && new Date(b.slutter).getTime() <= nu)
    .sort((a, b) => +new Date(b.slutter!) - +new Date(a.slutter!));

  function koer(handling: () => Promise<ForsideSvar>, besked: string, efter?: () => void) {
    setFejl(null);
    setKvit(null);
    start(async () => {
      const r = await handling();
      if (!r.ok) {
        setFejl(r.fejl);
        return;
      }
      efter?.();
      setKvit(besked);
      router.refresh();
    });
  }

  function gem() {
    if (!udkast) return;
    const u = udkast;
    koer(
      () =>
        gemPlanlagtBesked({
          id: u.id,
          message: u.message,
          oversaettelser: u.ov,
          starter: u.starter,
          slutter: u.slutter || null,
        }),
      'Gemt.',
      () => setUdkast(null),
    );
  }

  function Raekke({ b, rolle }: { b: PlanlagtBesked; rolle: 'vises' | 'skjult' | 'kommende' | 'udloebet' }) {
    const chip =
      rolle === 'vises'
        ? { tekst: '● Vises på forsiden nu', klasse: 'bg-kobber-600 text-white' }
        : rolle === 'skjult'
          ? { tekst: 'Kører, men en nyere vises', klasse: 'bg-grafit-100 text-grafit-600' }
          : rolle === 'kommende'
            ? { tekst: 'Kommende', klasse: 'bg-kobber-100 text-kobber-800' }
            : { tekst: 'Udløbet', klasse: 'bg-grafit-100 text-grafit-500' };
    return (
      <li className="rounded-xl border border-grafit-200 bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`chip ${chip.klasse}`}>{chip.tekst}</span>
          <span className="text-xs text-grafit-500">{periodeTekst(b)}</span>
        </div>
        <p className="mt-2 whitespace-pre-line text-sm text-grafit-800 line-clamp-3">{b.message}</p>
        {bekraefter === b.id ? (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-grafit-700">Slet beskeden for altid?</span>
            <button
              className="btn-primary !py-1.5 text-sm"
              disabled={pending}
              onClick={() =>
                koer(() => sletPlanlagtBesked(b.id), 'Slettet.', () => setBekraefter(null))
              }
            >
              Ja, slet
            </button>
            <button className="btn-ghost !py-1.5 text-sm" onClick={() => setBekraefter(null)}>
              Annullér
            </button>
          </div>
        ) : (
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              className="btn-secondary !py-1.5 text-sm"
              disabled={pending}
              onClick={() => {
                setFejl(null);
                setKvit(null);
                setUdkast({
                  id: b.id,
                  message: b.message,
                  ov: b.oversaettelser,
                  starter: isoTilDkInput(b.starter),
                  slutter: b.slutter ? isoTilDkInput(b.slutter) : '',
                });
              }}
            >
              Ret
            </button>
            {(rolle === 'vises' || rolle === 'skjult') && (
              <button
                className="btn-ghost !py-1.5 text-sm"
                disabled={pending}
                onClick={() => koer(() => stopPlanlagtBesked(b.id), 'Stoppet.')}
              >
                Stop nu
              </button>
            )}
            <button
              className="btn-ghost !py-1.5 text-sm"
              disabled={pending}
              onClick={() => setBekraefter(b.id)}
            >
              Slet
            </button>
          </div>
        )}
      </li>
    );
  }

  return (
    <section className="rounded-2xl border-2 border-kobber-200 bg-white p-5 sm:p-6">
      <div className="mb-1 flex items-center gap-2">
        <span aria-hidden>📣</span>
        <h2 className="text-lg font-semibold text-grafit-900">Forside-beskeder</h2>
      </div>
      <p className="mb-3 text-sm text-grafit-500">
        Læg beskeder ind på forhånd med start og slut (dansk tid) - forsiden skifter selv. Der
        vises kun én ad gangen: den der startede senest. En besked uden slut kører, til du stopper
        den, og kommer frem igen, når en nyere slutter.
      </p>

      {!klar && (
        <p className="mb-3 rounded-lg bg-kobber-50 p-3 text-sm text-kobber-800">
          Afventer migrationen P62 - planlagte beskeder kan først gemmes, når den er kørt.
        </p>
      )}

      {udkast ? (
        <div className="space-y-3 rounded-xl border border-kobber-200 bg-kobber-50/40 p-4">
          <h3 className="text-sm font-semibold text-grafit-800">
            {udkast.id ? 'Ret besked' : 'Ny besked'}
          </h3>
          <textarea
            className="input min-h-[90px]"
            value={udkast.message}
            maxLength={OVERSAETTELSE_MAKS_BESKED}
            onChange={(e) => setUdkast({ ...udkast, message: e.target.value })}
            placeholder="Fx: Al feedback samles nu her på zeekr-garage.dk - tak for alle meldinger!"
          />
          <OversaettelsesFelter
            felter={[
              {
                felt: 'message',
                label: 'Besked',
                dansk: udkast.message,
                flerlinjet: true,
                maks: OVERSAETTELSE_MAKS_BESKED,
              },
            ]}
            vaerdi={udkast.ov}
            onChange={(v) => setUdkast({ ...udkast, ov: v })}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm text-grafit-700">
              Start
              <input
                type="datetime-local"
                className="input mt-1"
                value={udkast.starter}
                onChange={(e) => setUdkast({ ...udkast, starter: e.target.value })}
              />
            </label>
            <label className="block text-sm text-grafit-700">
              Slut <span className="text-grafit-400">(valgfri)</span>
              <input
                type="datetime-local"
                className="input mt-1"
                value={udkast.slutter}
                min={udkast.starter || undefined}
                onChange={(e) => setUdkast({ ...udkast, slutter: e.target.value })}
              />
              {udkast.slutter && (
                <button
                  type="button"
                  className="mt-1 text-xs text-kobber-700 underline"
                  onClick={() => setUdkast({ ...udkast, slutter: '' })}
                >
                  Fjern slut (kører til den stoppes)
                </button>
              )}
            </label>
          </div>
          <p className="text-xs text-grafit-500">Tiderne er dansk tid.</p>
          <div className="flex flex-wrap gap-2">
            <button
              className="btn-primary !py-2 text-sm"
              disabled={pending || !klar || !udkast.message.trim() || !udkast.starter}
              onClick={gem}
            >
              {udkast.id ? 'Gem ændringer' : 'Gem besked'}
            </button>
            <button className="btn-ghost !py-2 text-sm" disabled={pending} onClick={() => setUdkast(null)}>
              Annullér
            </button>
          </div>
        </div>
      ) : (
        <button
          className="btn-primary !py-2 text-sm"
          disabled={!klar}
          onClick={() => {
            setFejl(null);
            setKvit(null);
            setUdkast(nytUdkast());
          }}
        >
          + Ny besked
        </button>
      )}

      {kvit && !fejl && <p className="mt-2 text-xs text-grafit-600">{kvit}</p>}
      {fejl && <p className="mt-2 text-xs text-kobber-700">{fejl}</p>}

      <div className="mt-5 space-y-5">
        <div>
          <h3 className="mb-2 text-sm font-semibold text-grafit-800">Vises nu</h3>
          {aktive.length ? (
            <ul className="space-y-2">
              {aktive.map((b, i) => (
                <Raekke key={b.id} b={b} rolle={i === 0 ? 'vises' : 'skjult'} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-grafit-500">Ingen - forsiden viser ingen besked lige nu.</p>
          )}
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-grafit-800">Kommende</h3>
          {kommende.length ? (
            <ul className="space-y-2">
              {kommende.map((b) => (
                <Raekke key={b.id} b={b} rolle="kommende" />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-grafit-500">Ingen planlagte.</p>
          )}
        </div>

        <details>
          <summary className="cursor-pointer text-sm font-semibold text-grafit-800">
            Udløbne ({udloebne.length})
          </summary>
          {udloebne.length ? (
            <ul className="mt-2 space-y-2">
              {udloebne.map((b) => (
                <Raekke key={b.id} b={b} rolle="udloebet" />
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-grafit-500">Ingen.</p>
          )}
        </details>
      </div>
    </section>
  );
}
