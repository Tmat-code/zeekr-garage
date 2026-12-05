import type { ReactNode } from 'react';
import Link from 'next/link';
import { getAktivitet } from '@/lib/queries-admin';
import BarGraf, { type Soejle } from '@/components/admin/BarGraf';
import { hentVOrdbog } from '@/lib/i18n/vaerksted/server';
import type { VOrdbog } from '@/lib/i18n/vaerksted';
import { getSlettede, getAntalSlettedeKonti } from '@/lib/forladt';
import { brugereUdenSlettede, type Periode, type Slettede } from '@/lib/forladt-kerne';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const v = await hentVOrdbog();
  return { title: v.metaTitel(v.nav.aktivitet) };
}

function Tile({ tal, label }: { tal: number; label: string }) {
  return (
    <div className="rounded-xl border border-grafit-200 bg-white px-4 py-4 text-center">
      <div className="text-2xl font-semibold tabular-nums text-grafit-900">{tal}</div>
      <div className="mt-0.5 text-xs font-medium text-grafit-500">{label}</div>
    </div>
  );
}

// P47a: kort dato-label "d/m" (læses ens på da/sv/en-GB) med fast afstand:
// hver 7. dag ved op til 21 dage, ellers hver 10. (30 dage -> 4 labels + "i dag").
// En label tæt på "i dag" udelades, så de to ikke rammer hinanden.
function tilSoejler(serie: { dato: string; antal: number }[], iDag: string): Soejle[] {
  const n = serie.length;
  const trin = n > 21 ? 10 : 7;
  return serie.map((d, i) => {
    let label: string | undefined;
    if (i === n - 1) label = iDag;
    else if (i % trin === 0 && n - 1 - i >= trin / 2) {
      label = `${Number(d.dato.slice(8, 10))}/${Number(d.dato.slice(5, 7))}`;
    }
    return { antal: d.antal, label };
  });
}

// P89: "4/12" (d/m) som de andre dato-labels på siden.
const dm = (dato: string) => `${Number(dato.slice(8, 10))}/${Number(dato.slice(5, 7))}`;

function Celle({ n }: { n: number }) {
  return (
    <td
      className={`px-1 py-1.5 sm:px-2 text-right tabular-nums ${
        n > 0 ? 'font-semibold text-grafit-900' : 'text-grafit-300'
      }`}
    >
      {n}
    </td>
  );
}

function PeriodeTabel({
  titel,
  kolonne,
  raekker,
  label,
  t,
}: {
  titel: string;
  kolonne: string;
  raekker: Periode[];
  label: (p: Periode) => ReactNode;
  t: VOrdbog['aktivitet']['slettede'];
}) {
  return (
    <div>
      <h4 className="mb-2 text-sm font-semibold text-grafit-900">{titel}</h4>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-grafit-200 text-xs text-grafit-500">
            <th className="px-1 py-1.5 sm:px-2 text-left font-medium">{kolonne}</th>
            <th className="px-1 py-1.5 sm:px-2 text-right font-medium">{t.kolSelv}</th>
            <th className="px-1 py-1.5 sm:px-2 text-right font-medium">{t.kolStab}</th>
            <th className="px-1 py-1.5 sm:px-2 text-right font-medium">{t.kolUbekraeftet}</th>
          </tr>
        </thead>
        <tbody>
          {raekker.map((p) => (
            <tr key={p.noegle} className="border-b border-grafit-100 last:border-0">
              <td className="px-1 py-1.5 sm:px-2 text-grafit-700">{label(p)}</td>
              <Celle n={p.selv} />
              <Celle n={p.stab} />
              <Celle n={p.ubekraeftet} />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SlettedeBoks({ s, t }: { s: Slettede | null; t: VOrdbog['aktivitet']['slettede'] }) {
  if (!s) {
    return (
      <section className="rounded-2xl border-2 border-kobber-200 bg-white p-5">
        <h3 className="mb-1 font-semibold text-grafit-900">{t.titel}</h3>
        <p className="text-sm text-grafit-500">{t.fejl}</p>
      </section>
    );
  }
  const linjer = [
    { art: 'selv' as const, label: t.selv, note: null },
    { art: 'stab' as const, label: t.stab, note: null },
    { art: 'ubekraeftet' as const, label: t.ubekraeftet, note: t.ubekraeftetNote },
  ];
  const maanedNavn = new Intl.DateTimeFormat(t.locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return (
    <section className="rounded-2xl border-2 border-kobber-200 bg-white p-5">
      <h3 className="mb-1 font-semibold text-grafit-900">{t.titel}</h3>
      <p className="mb-3 text-xs text-grafit-400">{t.intro}</p>

      <div className="grid gap-3 sm:grid-cols-3">
        {linjer.map((l) => (
          <div key={l.art} className="rounded-xl border border-grafit-200 px-4 py-3">
            <div className="text-sm font-medium text-grafit-700">{l.label}</div>
            <div className="mt-1">
              <span className="text-2xl font-semibold tabular-nums text-grafit-900">
                {s.iAlt[l.art]}
              </span>{' '}
              <span className="text-xs text-grafit-500">{t.iAlt}</span>
            </div>
            <div className="text-xs text-grafit-500">{t.sidste30(s.sidste30[l.art])}</div>
            {l.note && <div className="mt-1 text-xs text-grafit-400">{l.note}</div>}
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <PeriodeTabel
          titel={t.prUge}
          kolonne={t.uge}
          raekker={s.uger}
          t={t}
          label={(p) => (
            <>
              {t.ugeNr(p.nr)}{' '}
              <span className="text-xs text-grafit-400">
                {dm(p.fra)}-{dm(p.til)}
              </span>
            </>
          )}
        />
        <PeriodeTabel
          titel={t.prMaaned}
          kolonne={t.maaned}
          raekker={s.maaneder}
          t={t}
          label={(p) => maanedNavn.format(new Date(Date.UTC(p.aar, p.nr - 1, 15)))}
        />
      </div>
    </section>
  );
}

export default async function AktivitetSide() {
  const [a, v, slettede, antalSlettede] = await Promise.all([
    getAktivitet(),
    hentVOrdbog(),
    getSlettede(),
    getAntalSlettedeKonti(),
  ]);
  const t = v.aktivitet;
  // P89: "Brugere i alt" uden konti der har forladt garagen eller er anonymiseret
  // (deres tomme profil bliver liggende). Kan slettede ikke tælles, vises det rå tal.
  const brugereIAlt =
    antalSlettede === null ? a.brugereIAlt : brugereUdenSlettede(a.brugereIAlt, antalSlettede);
  const aktiveSoejler = tilSoejler(a.aktive30dage, t.iDag);
  const nyeSoejler = tilSoejler(a.nye30dage, t.iDag);
  const timeTekst = (h: number) => String(h).padStart(2, '0');

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-grafit-900">📈 {t.titel}</h2>
        <Link href="/admin" className="btn-ghost !py-1.5 text-sm">
          {v.ramme.tilbage}
        </Link>
      </div>
      <p className="-mt-3 text-sm text-grafit-500">{t.intro}</p>

      <div className="grid grid-cols-3 gap-3">
        <Tile tal={a.aktiveIAlt} label={t.aktive30} />
        <Tile tal={a.nyeIAlt} label={t.nye30} />
        <Tile tal={brugereIAlt} label={t.brugereIAlt} />
      </div>

      <SlettedeBoks s={slettede} t={t.slettede} />

      <section className="rounded-2xl border-2 border-kobber-200 bg-white p-5">
        <h3 className="mb-1 font-semibold text-grafit-900">{t.aktivePrDag}</h3>
        <p className="mb-3 text-xs text-grafit-400">{t.aktiveForklaring}</p>
        <BarGraf soejler={aktiveSoejler} visVaerdi />
        {!a.harData && <p className="mt-2 text-xs text-grafit-400">{t.ingenData}</p>}
      </section>

      <section className="rounded-2xl border-2 border-kobber-200 bg-white p-5">
        <h3 className="mb-1 font-semibold text-grafit-900">{t.nyePrDag}</h3>
        <p className="mb-3 text-xs text-grafit-400">{t.nyeForklaring}</p>
        <BarGraf soejler={nyeSoejler} visVaerdi />
      </section>

      {a.roligstTime !== null && (
        <div className="rounded-xl border border-kobber-200 bg-kobber-50 px-4 py-3 text-sm text-grafit-700">
          {t.deploy(
            timeTekst(a.roligstTime),
            a.travlestTime !== null ? timeTekst(a.travlestTime) : null,
          )}
        </div>
      )}

      <p className="text-xs text-grafit-400">{t.serverNote}</p>
    </div>
  );
}
