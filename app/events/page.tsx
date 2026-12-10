import Link from 'next/link';
import { sideAlternates } from '@/lib/seo';
import { getEvents } from '@/lib/events';
import { adminKontekst, rolleErModerator } from '@/lib/admin';
import { datoTid } from '@/lib/i18n/format';
import type { EventRow } from '@/lib/types';
import { hentOrdbog, hentSprog } from '@/lib/i18n/server';
import type { Ordbog, UiSprog } from '@/lib/i18n';

export async function generateMetadata() {
  const t = (await hentOrdbog()).events;
  return { title: t.titel, description: t.metaBeskrivelse, alternates: sideAlternates('/events') };
}
export const dynamic = 'force-dynamic';

function EventKort({ e, t, sprog }: { e: EventRow; t: Ordbog['events']; sprog: UiSprog }) {
  return (
    <Link
      href={`/events/${e.slug}`}
      className="block rounded-2xl border border-grafit-200 bg-flade p-5 transition-shadow hover:shadow-md"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-semibold text-grafit-900">{e.title}</h3>
        {e.isCancelled && (
          <span className="chip bg-grafit-100 text-grafit-500">{t.aflyst}</span>
        )}
      </div>
      <p className="mt-1 text-sm text-kobber-700">📅 {datoTid(e.startsAt, sprog)}</p>
      {e.location && <p className="mt-0.5 text-sm text-grafit-500">📍 {e.location}</p>}
      <p className="mt-2 text-xs text-grafit-400">
        🚗 {t.tilmeldte(e.signupCount)}
      </p>
    </Link>
  );
}

export default async function EventsSide() {
  const [{ kommende, afholdte }, ctx, sprog] = await Promise.all([
    getEvents(),
    adminKontekst(),
    hentSprog(),
  ]);
  const t = (await hentOrdbog()).events;
  const erModerator = rolleErModerator(ctx.rolle);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <section className="rounded-2xl border border-grafit-200 bg-flade px-6 py-8 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight text-grafit-900 sm:text-3xl">
              {t.titel}
            </h1>
            <p className="mt-2 max-w-2xl text-grafit-600">{t.intro}</p>
          </div>
          {erModerator && (
            <Link href="/events/ny" className="btn-primary shrink-0">
              {t.opret}
            </Link>
          )}
        </div>
        <p className="mt-4 text-sm text-grafit-400">
          {t.holdetInfo}
        </p>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-lg font-bold tracking-tight text-grafit-900">
          {t.kommende}
        </h2>
        {kommende.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-grafit-300 bg-flade px-6 py-10 text-center text-grafit-500">
            {t.ingenKommende}
          </p>
        ) : (
          <div className="space-y-3">
            {kommende.map((e) => (
              <EventKort key={e.id} e={e} t={t} sprog={sprog} />
            ))}
          </div>
        )}
      </section>

      {afholdte.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 font-display text-lg font-bold tracking-tight text-grafit-500">
            {t.afholdte}
          </h2>
          <div className="space-y-3 opacity-80">
            {afholdte.map((e) => (
              <EventKort key={e.id} e={e} t={t} sprog={sprog} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
