import { notFound } from 'next/navigation';
import TilbageRaekke from '@/components/TilbageRaekke';
import DelKnap from '@/components/DelKnap';
import Link from 'next/link';
import { getMyConfirmedCounts, getMyCars } from '@/lib/queries';
import { getMeldingCachet } from '@/lib/melding-cache';
import { adminKontekst, rolleErModerator } from '@/lib/admin';
import { TYPE_META, kategoriLabelPaa } from '@/lib/config';
import { hentOrdbog, hentSprog } from '@/lib/i18n/server';
import { DATO_LOCALE } from '@/lib/i18n/format';
import type { UiSprog } from '@/lib/i18n/sprog';
import { titelPaaSprog } from '@/lib/titel-oversaet-kerne';
import OversatTitel from '@/components/OversatTitel';
import { StatusTag, SeverityTag, PlatformSignal } from '@/components/Tags';
import ConfirmButton from '@/components/ConfirmButton';
import Kommentarer from '@/components/Kommentarer';
import MedieMosaik from '@/components/MedieMosaik';
import OtaSvarBoks from '@/components/OtaSvarBoks';
import NotifSlaaFra from '@/components/NotifSlaaFra';
import MeldingLaestPing from '@/components/MeldingLaestPing';
import { hentOtaSvarKontekst } from '@/lib/ota-svar';
import type { Metadata } from 'next';
import { metaBeskrivelse, sideMeta } from '@/lib/seo';

export const dynamic = 'force-dynamic';

function dato(iso: string, sprog: UiSprog): string {
  return new Date(iso).toLocaleDateString(DATO_LOCALE[sprog], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Copenhagen',
  });
}

// P46: titel (på læserens sprog, som h1) + beskrivelse (originalteksten) +
// canonical. En sammenlagt P43-dublet er kun en henvisning -> noindex, follow
// (Google følger linket til originalen, som er den der skal indekseres).
export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  // P53: samme cachede opslag som siden selv (meldinger-cachen).
  const [{ issue }, t, sprog] = await Promise.all([getMeldingCachet(params.id), hentOrdbog(), hentSprog()]);
  if (!issue) return { title: t.ikkeFundet.metaTitel, robots: { index: false, follow: true } };
  const titel = titelPaaSprog(issue, sprog) ?? issue.title;
  if (issue.sammenlagtI) return { title: titel, robots: { index: false, follow: true } };
  return sideMeta({
    titel,
    beskrivelse: metaBeskrivelse(issue.description),
    sti: `/melding/${issue.id}`,
    ogLocale: t.meta.ogLocale,
    type: 'article',
  });
}

export default async function MeldingSide({ params }: { params: { id: string } }) {
  // P53: meldingen + kommentarer + variant-fordeling (+ titel-oversættelser)
  // fra meldinger-cachen; mine "mig med", mine biler og rolle hentes live.
  const [data, myCounts, ctx, userCars, t, sprog] = await Promise.all([
    getMeldingCachet(params.id),
    getMyConfirmedCounts(),
    adminKontekst(),
    getMyCars(),
    hentOrdbog(),
    hentSprog(),
  ]);

  const { issue, kommentarer, fordeling } = data;
  if (!issue) notFound();
  const md = t.melding;

  // P43: dubletten er lagt sammen med en anden melding - vis kun en henvisning
  // (stemmer/kommentarer/billeder ligger nu på originalen). Gamle links og
  // notifikationer lander dermed et sted, der giver mening.
  if (issue.sammenlagtI) {
    const dublet = issue;
    const original = data.original;
    return (
      <>
      <TilbageRaekke href="/feedback" navn={t.nav.feedback} />
      <div className="mx-auto max-w-3xl px-4 py-8">
        <Link href="/feedback" className="hidden text-sm text-grafit-500 hover:text-kobber-700 sm:inline">
          {md.tilbage}
        </Link>
        <div className="mt-3">
          <OversatTitel
            tag="h1"
            titel={dublet.title}
            sprog={dublet.sprog}
            titler={dublet.titler}
            className="text-2xl font-semibold tracking-tight text-grafit-400"
          />
        </div>
        <div className="mt-5 rounded-2xl border-2 border-kobber-200 bg-kobber-50 p-5">
          <h2 className="text-sm font-semibold text-grafit-900">🔗 {md.sammenlagtTitel}</h2>
          <p className="mt-1 text-sm text-grafit-700">{md.sammenlagtTekst}</p>
          <Link
            href={`/melding/${issue.sammenlagtI}`}
            className="mt-3 inline-flex items-center gap-1 font-medium text-kobber-700 hover:text-kobber-800"
          >
            {original ? (titelPaaSprog(original, sprog) ?? original.title) : md.sammenlagtOriginal} →
          </Link>
        </div>
      </div>
      </>
    );
  }

  const kat = kategoriLabelPaa(issue.category, t.config.kategori);

  const erModerator = rolleErModerator(ctx.rolle);
  const isLoggedIn = !!ctx.user;
  const naeste = `/melding/${issue.id}`;
  // P63: "Stadig der / Rettet for mig" - hentes live, ikke fra cachen.
  const otaSvar = await hentOtaSvarKontekst(issue, userCars, isLoggedIn, sprog);

  return (
    <>
    <TilbageRaekke href="/feedback" navn={t.nav.feedback} />
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/" className="hidden text-sm text-grafit-500 hover:text-kobber-700 sm:inline">
        {md.tilbage}
      </Link>

      {/* Badges */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
        <span className={`chip ${TYPE_META[issue.type].chip}`}>{t.config.type[issue.type].badge}</span>
        {kat && (
          <span className="chip border border-kobber-200 bg-kobber-50 text-kobber-700">{kat}</span>
        )}
        {(issue.status === 'sendt_til_zeekr' ||
          issue.status === 'loest_i_ota' ||
          issue.status === 'afklaret' ||
          issue.status === 'bekraeftet') && <StatusTag status={issue.status} />}
        {issue.models.map((m) => (
          <span key={m.slug} className="chip bg-grafit-100 text-grafit-700">
            {m.name.replace('Zeekr ', '')}
          </span>
        ))}
        <PlatformSignal platforms={issue.models.map((m) => m.platform)} />
        {issue.software_version && (
          <span className="chip bg-grafit-100 font-mono text-grafit-600">
            {issue.software_version}
          </span>
        )}
        {issue.type === 'fejl' && <SeverityTag severity={issue.severity} />}
      </div>

      <div className="mt-3">
        <OversatTitel
          tag="h1"
          titel={issue.title}
          sprog={issue.sprog}
          titler={issue.titler}
          className="text-2xl font-semibold tracking-tight text-grafit-900"
        />
      </div>
      <p className="mt-1 text-sm text-grafit-500">{md.meldt(dato(issue.created_at, sprog), issue.confirmations)}</p>
      {/* P101 (forslag A): del-knap under titlen. */}
      <div className="mt-3">
        <DelKnap titel={issue.title} sti={`/melding/${issue.id}`} />
      </div>

      {/* P85: klokke-besked om meldingen - "Slå fra" for følgere + læst ved åbning. */}
      {ctx.user && (
        <>
          <MeldingLaestPing issueId={issue.id} userId={ctx.user.id} />
          <NotifSlaaFra
            hvad="melding"
            id={issue.id}
            opfrisk={`${kommentarer.length}-${myCounts[issue.id] ?? 0}`}
          />
        </>
      )}

      {/* Beskrivelse */}
      <div className="mt-5 rounded-2xl border border-grafit-200 bg-white p-5">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-grafit-400">
          {issue.type === 'fejl' ? md.saadanOpleves : md.oensket}
        </h2>
        <p className="mt-2 whitespace-pre-line text-grafit-800" lang={issue.sprog}>
          {issue.description}
        </p>

        {issue.billeder.length > 0 && (
          <div className="mt-4">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-grafit-400">
              {issue.type === 'fejl' ? md.fotoBevis : md.billeder}
            </h3>
            <MedieMosaik
              billeder={issue.billeder}
              alt={issue.type === 'fejl' ? md.fotoBevis : md.billede}
            />
          </div>
        )}
      </div>

      {/* Stem */}
      <div className="mt-4 flex items-center gap-4 rounded-2xl border border-grafit-200 bg-white p-5">
        <ConfirmButton
          issueId={issue.id}
          issueModelIds={issue.models.map((m) => m.id)}
          userCars={userCars}
          initialCount={issue.confirmations}
          initialMine={myCounts[issue.id] ?? 0}
          isLoggedIn={isLoggedIn}
          naeste={naeste}
        />
        <div>
          <p className="font-semibold text-grafit-900">{md.oplever}</p>
          <p className="text-sm text-grafit-500">{md.oplevTekst}</p>
        </div>
      </div>

      {fordeling.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {fordeling.map((f) => (
            <span key={f.navn ?? ''} className="chip bg-grafit-100 text-grafit-700">
              {f.navn ?? md.udenVariant}: <span className="tabular-nums font-semibold">{f.antal}</span>
            </span>
          ))}
        </div>
      )}

      {otaSvar && (
        <OtaSvarBoks issueId={issue.id} kontekst={otaSvar} isLoggedIn={isLoggedIn} naeste={naeste} />
      )}

      {/* Byggemøde */}
      <Kommentarer
        issueId={issue.id}
        kommentarer={kommentarer}
        megId={ctx.user?.id ?? null}
        erModerator={erModerator}
        isLoggedIn={isLoggedIn}
        naeste={naeste}
      />
    </div>
    </>
  );
}
