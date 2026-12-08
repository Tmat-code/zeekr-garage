import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSoftwareHistorikPerModel } from '@/lib/ota';
import { oversaetOtaHistorik } from '@/lib/ota-oversaet';
import { findOtaSide, otaSti } from '@/lib/ota-side';
import { hentOrdbog, hentSprog } from '@/lib/i18n/server';
import { otaDato } from '@/lib/i18n/format';
import { metaBeskrivelse, sideMeta } from '@/lib/seo';
import OtaPunkter from '@/components/OtaPunkter';

// 8-12 (Torben): fast side pr. OTA-version - til Google ("Zeekr 7GT OS 3.0.4")
// og til at dele i FB-grupperne. Samme data som /software.
export const dynamic = 'force-dynamic';

type Params = { params: { model: string; version: string } };

async function hent(p: Params['params']) {
  const [raa, sprog] = await Promise.all([getSoftwareHistorikPerModel(), hentSprog()]);
  const modeller = await oversaetOtaHistorik(raa, sprog);
  return { modeller, sprog, side: findOtaSide(modeller, decodeURIComponent(p.model), decodeURIComponent(p.version)) };
}

export async function generateMetadata({ params }: Params) {
  const [{ side }, t] = await Promise.all([hent(params), hentOrdbog()]);
  if (!side) return { title: t.software.titel, robots: { index: false } };
  const { model, update, kanoniskModelSlug } = side;
  const punkter = update.oversat?.punkter ?? update.punkter;
  return sideMeta({
    titel: t.software.versionMetaTitel(model.name, update.version),
    beskrivelse: metaBeskrivelse(`${t.software.versionMetaBeskrivelse(model.name, update.version)} ${punkter.slice(0, 3).join('. ')}`),
    // En version, der gælder flere modeller, har én kanonisk side.
    sti: otaSti(kanoniskModelSlug, update.version),
    ogLocale: t.meta.ogLocale,
    type: 'article',
  });
}

function kort(navn: string) {
  return navn.replace(/^Zeekr\s+/i, '');
}

export default async function OtaVersionSide({ params }: Params) {
  const [{ side, sprog }, t] = await Promise.all([hent(params), hentOrdbog()]);
  if (!side) notFound();
  const { model, update, nyere, aeldre, erNyeste } = side;
  const sw = t.software;
  const andre = update.modeller.filter((m) => m.slug !== model.slug);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
      <nav className="text-sm text-grafit-500">
        <Link href="/software" className="hover:text-kobber-700 hover:underline">
          {sw.titel}
        </Link>
        <span className="mx-1.5 text-grafit-300">/</span>
        <Link href={`/software?model=${model.slug}`} className="hover:text-kobber-700 hover:underline">
          {model.name}
        </Link>
      </nav>

      <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-grafit-900 sm:text-4xl">
        {model.name} {update.version}
      </h1>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-grafit-500">
        <span>{otaDato(update.releasedAt, update.datoPraecision, sprog)}</span>
        {erNyeste && (
          <span className="rounded-full bg-kobber-100 px-2 py-0.5 text-xs font-medium text-kobber-800">
            {sw.nyesteMaerke}
          </span>
        )}
        {andre.length > 0 && (
          <span>
            {sw.gaelderOgsaa}{' '}
            {andre.map((m, i) => (
              <span key={m.slug}>
                {i > 0 && ', '}
                <Link href={otaSti(m.slug, update.version)} className="text-kobber-700 hover:underline">
                  {kort(m.name)}
                </Link>
              </span>
            ))}
          </span>
        )}
      </div>

      <section className="mt-8 rounded-xl border border-grafit-200 bg-white p-5 sm:p-6">
        <h2 className="mb-4 font-display text-lg font-bold text-grafit-900">{sw.hvadErNyt}</h2>
        <OtaPunkter punkter={update.punkter} note={update.note} oversat={update.oversat ?? null} />
      </section>

      {erNyeste && (
        <div className="mt-5 rounded-xl border border-kobber-200 bg-kobber-50/50 p-4 text-sm">
          <span className="text-grafit-700">{sw.fejlRettetSpoerg}</span>{' '}
          <Link href={`/feedback?model=${model.slug}&type=fejl`} className="font-medium text-kobber-700 hover:text-kobber-800 hover:underline">
            {sw.fejlRettetLink} <span aria-hidden="true">→</span>
          </Link>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-2 text-sm sm:flex-row sm:flex-wrap sm:gap-x-6">
        <Link href={`/forum/${model.slug}`} className="font-medium text-kobber-700 hover:text-kobber-800 hover:underline">
          {sw.diskuter(kort(model.name))} <span aria-hidden="true">→</span>
        </Link>
        <Link href={`/software?model=${model.slug}`} className="font-medium text-kobber-700 hover:text-kobber-800 hover:underline">
          {sw.alleVersioner(model.name)} <span aria-hidden="true">→</span>
        </Link>
      </div>

      {(nyere || aeldre) && (
        <div className="mt-8 grid gap-3 border-t border-grafit-200 pt-6 sm:grid-cols-2">
          {aeldre ? (
            <Link href={otaSti(model.slug, aeldre.version)} className="rounded-xl border border-grafit-200 p-4 hover:border-kobber-300">
              <div className="text-xs text-grafit-400">← {sw.aeldreVersion}</div>
              <div className="mt-0.5 font-semibold text-grafit-900">{aeldre.version}</div>
            </Link>
          ) : (
            <span />
          )}
          {nyere && (
            <Link href={otaSti(model.slug, nyere.version)} className="rounded-xl border border-grafit-200 p-4 text-right hover:border-kobber-300">
              <div className="text-xs text-grafit-400">{sw.nyereVersion} →</div>
              <div className="mt-0.5 font-semibold text-grafit-900">{nyere.version}</div>
            </Link>
          )}
        </div>
      )}
    </main>
  );
}
