import { notFound, redirect } from 'next/navigation';
import TilbageRaekke from '@/components/TilbageRaekke';
import Link from 'next/link';
import type { Metadata } from 'next';
import type { getKategori } from '@/lib/forum';
import {
  getKategoriCachet,
  getModelEjerTalCachet,
  getNyesteOsPrModelCachet,
  getTraadeCachet,
} from '@/lib/forum-cache';
import { metaBeskrivelse, sideMeta } from '@/lib/seo';
import type { ForumTraadRow, ModelEjerTal } from '@/lib/types';
import { FORUM_EMNE_SLUGS, erForumEmne, type ForumEmneSlug } from '@/lib/config';
import { adminKontekst, rolleErModerator } from '@/lib/admin';
import { relativTid } from '@/lib/i18n/format';
import ModelBadge from '@/components/forum/ModelBadge';
import { TraadListe, TraadRaekke } from '@/components/forum/TraadRaekke';
import TraadSoegeForm from '@/components/forum/TraadSoegeForm';
import { hentOrdbog, hentSprog } from '@/lib/i18n/server';
import { zeekrManual } from '@/lib/zeekr-manual';
import { hentUlaest } from '@/lib/forum-ulaest-server';
import { emneAf, prEmne, prTraad, type TraadNyt, type UlaestTraad } from '@/lib/forum-ulaest';
import MarkerLaest from '@/components/forum/MarkerLaest';
import NytChip from '@/components/forum/NytChip';

// P102: hvad TraadRaekke skal have for en tråd (undefined = logget ud).
function nytFor(ulaest: UlaestTraad[] | null, map: Record<string, TraadNyt>, id: string) {
  if (!ulaest) return undefined;
  return map[id] ?? ({ laest: true } as const);
}

// P102: "3 tråde med nyt · Markér som læst" over rummets/emnets liste.
function RumLinje({ n, kategoriId, emne, tekst }: { n: number; kategoriId: string; emne?: string | null; tekst: (n: number) => string }) {
  if (n <= 0) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 px-1 text-sm text-grafit-500">
      <span>{tekst(n)}</span>
      <MarkerLaest hvad="rum" kategoriId={kategoriId} emne={emne} />
    </div>
  );
}

export const dynamic = 'force-dynamic';

// P46: titel + beskrivelse (kategoriens, på læserens sprog) + canonical.
type SoegParams = { emne?: string | string[] };

// P50: ?emne=<slug> -> gyldigt emne-slug (kun i modelfora), ellers null.
function laesEmne(sp: SoegParams | undefined): string | null {
  const v = sp?.emne;
  return (Array.isArray(v) ? v[0] : v) ?? null;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: { kategori: string };
  searchParams?: SoegParams;
}): Promise<Metadata> {
  const [kat, o] = await Promise.all([getKategoriCachet(params.kategori, await hentSprog()), hentOrdbog()]);
  if (!kat) return { title: o.forum.metaTitel, robots: { index: false, follow: true } };
  // P50: emnesiden har egen titel + beskrivelse + canonical (inkl. emnet).
  const emne = laesEmne(searchParams);
  if (kat.modelId && erForumEmne(emne)) {
    const navn = o.forum.emne[emne];
    return sideMeta({
      titel: o.forum.emneMetaTitel(navn, kat.name),
      beskrivelse: o.forum.emneMetaBeskrivelse(navn, kat.name),
      sti: `/forum/${kat.slug}?emne=${emne}`,
      ogLocale: o.meta.ogLocale,
    });
  }
  return sideMeta({
    titel: kat.name,
    beskrivelse: metaBeskrivelse(kat.description) ?? o.forum.metaBeskrivelse,
    sti: `/forum/${kat.slug}`,
    ogLocale: o.meta.ogLocale,
  });
}

export default async function KategoriSide({
  params,
  searchParams,
}: {
  params: { kategori: string };
  searchParams?: SoegParams;
}) {
  const sprog = await hentSprog();
  const kat = await getKategoriCachet(params.kategori, sprog);
  if (!kat) notFound();

  // P50: ?emne= kun i modelfora og kun med et kendt emne - ellers tilbage til
  // rummets egen side (generelle rum har ingen emner).
  const emneParam = laesEmne(searchParams);
  if (emneParam !== null && !(kat.modelId && erForumEmne(emneParam))) redirect(`/forum/${kat.slug}`);
  if (kat.modelId && erForumEmne(emneParam)) {
    return <EmneSide kat={kat} emne={emneParam} sprog={sprog} />;
  }

  const [traade, ctx, ejerTal, otaHistorik, t, ulaest] = await Promise.all([
    getTraadeCachet(kat.id, null),
    adminKontekst(),
    kat.modelId ? getModelEjerTalCachet() : Promise.resolve({} as Record<string, ModelEjerTal>),
    kat.modelId ? getNyesteOsPrModelCachet() : Promise.resolve({} as Record<string, { version: string; id: string } | null>),
    hentOrdbog(),
    hentUlaest(),
  ]);
  const rumUlaest = ulaest ? ulaest.filter((u) => u.kategoriId === kat.id) : null;
  const traadMap = prTraad(rumUlaest ?? []);
  const f = t.forum;
  // Ejer-graf (P6) - kun model-fora. Social proof selv med 0 traade.
  const et = kat.modelId ? ejerTal[kat.modelId] : undefined;
  // "Nyeste OS"-note (P27 follow-up) - kun model-fora. Model-fora deler slug med
  // deres model (admin_opret_model indsaetter begge med samme slug), saa OTA-
  // gruppen matches paa slug. Vises kun naar modellen har mindst eet OTA-opslag.
  const nyesteOs = kat.modelId ? otaHistorik[kat.slug] ?? null : null;
  // P68: Zeekrs officielle manual (nyeste årgang, læserens sprog). null for
  // modeller uden manual hos Zeekr (9X, 001 Sport Edition) -> ingen linje.
  const manual = kat.modelId ? zeekrManual(kat.slug, sprog) : null;
  const erModerator = rolleErModerator(ctx.rolle);
  const isLoggedIn = !!ctx.user;
  const kanOprette = isLoggedIn && (!kat.isLocked || erModerator);
  const nyUrl = `/forum/${kat.slug}/ny`;

  return (
    <>
    <TilbageRaekke href="/forum" navn={f.titel} />
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Link href="/forum" className="hidden text-sm text-grafit-500 hover:text-kobber-700 sm:inline">
        {f.tilbageForum}
      </Link>

      {/* Kategori-header */}
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          {kat.modelId ? (
            <ModelBadge slug={kat.slug} size="lg" />
          ) : (
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-grafit-100 text-2xl" aria-hidden="true">
              {kat.icon ?? '💬'}
            </span>
          )}
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight text-grafit-900">
              {kat.name}
            </h1>
            {kat.description && <p className="mt-0.5 text-sm text-grafit-500">{kat.description}</p>}
          </div>
        </div>

        {kanOprette ? (
          <Link href={nyUrl} className="btn-primary shrink-0">
            {f.nyTraad}
          </Link>
        ) : kat.isLocked ? (
          <span className="shrink-0 self-center text-sm text-grafit-400">{f.kunModeratorer}</span>
        ) : (
          <Link
            href={`/login?naeste=${encodeURIComponent(nyUrl)}`}
            className="btn-ghost shrink-0"
          >
            {f.logIndForAtSkrive}
          </Link>
        )}
      </div>

      {/* Ejer-graf (P6): social proof fra Min garage - vises kun på model-fora
          og kun når der faktisk er ejere/biler bag modellen. */}
      {/* P50: bekræftelser-chippen er fjernet - forum og feedback holdes adskilt i data. */}
      {et && (et.ejere > 0 || et.biler > 0) && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {et.ejere > 0 && (
            <span className="chip bg-kobber-100 text-kobber-800">
              {f.ejereIGaragen(et.ejere)}
            </span>
          )}
          {et.biler > 0 && (
            <span className="chip bg-grafit-100 text-grafit-700">
              {f.biler(et.biler)}
            </span>
          )}
        </div>
      )}

      {/* Nyeste OS (P27 follow-up): additivt indgangspunkt til OTA-historikken,
          dér hvor ejeren allerede står. Vises kun når modellen har mindst ét
          OTA-opslag. P66d (Torben 2-12, "1:1" med forsiden): linker til præcis
          den version - modellen valgt, kun den foldet ud + fremhævet + rullet til. */}
      {nyesteOs && (
        <Link
          href={`/software?model=${kat.slug}&ota=${nyesteOs.id}#ota-${nyesteOs.id}`}
          className="mt-4 flex items-center gap-2 rounded-xl border border-kobber-200 bg-kobber-50 px-4 py-2.5 text-sm text-kobber-900 transition-colors hover:border-kobber-300 hover:bg-kobber-100"
        >
          <span aria-hidden="true">📦</span>
          <span>
            {f.nyesteOs} <span className="font-semibold">{nyesteOs.version}</span>
          </span>
          <span className="ml-auto shrink-0 font-medium text-kobber-700">{f.seHistorik}</span>
        </Link>
      )}

      {/* P68: link til Zeekrs brugermanual - egen linje under Nyeste OS (Torben 2-12, forslag B). */}
      {manual && (
        <a
          href={manual.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-xl border border-grafit-200 bg-white px-4 py-2.5 text-sm text-grafit-700 transition-colors hover:border-kobber-300 hover:bg-kobber-50"
        >
          <span aria-hidden="true">📖</span>
          <span>
            {f.manual} <span className="font-semibold text-grafit-900">{manual.navn} {manual.aar}</span>{' '}
            <span className="text-grafit-500">{f.manualOfficiel}</span>
          </span>
          <span className="ml-auto shrink-0 font-medium text-kobber-700">{f.manualAabn}</span>
        </a>
      )}

      {/* Søg i dette forum (scopet til rummet; udvid til alle fora på resultatsiden) */}
      <div className="mt-5">
        <TraadSoegeForm scopeSlug={kat.slug} scopeNavn={kat.name} sprog={sprog} />
      </div>

      <RumLinje n={rumUlaest?.length ?? 0} kategoriId={kat.id} tekst={f.nytIRummet} />

      {kat.modelId ? (
        <ModelEmner
          traade={traade}
          kategoriSlug={kat.slug}
          sprog={sprog}
          f={f}
          nyePrEmne={rumUlaest ? prEmne(rumUlaest, kat.id) : null}
          nytFor={(id) => nytFor(rumUlaest, traadMap, id)}
        />
      ) : (
        /* Trådliste (generelle rum - uændret) */
        <div className="mt-6">
          {traade.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-grafit-300 bg-white px-6 py-12 text-center">
              <p className="text-grafit-500">{f.ingenTraade}</p>
              {kanOprette && (
                <Link href={nyUrl} className="mt-3 inline-block font-medium text-kobber-700 hover:underline">
                  {f.vaerFoersteTraad}
                </Link>
              )}
            </div>
          ) : (
            <TraadListe>
              {traade.map((tr) => (
                <TraadRaekke key={tr.id} tr={tr} kategoriSlug={kat.slug} sprog={sprog} f={f} nyt={nytFor(rumUlaest, traadMap, tr.id)} />
              ))}
            </TraadListe>
          )}
        </div>
      )}
    </div>
    </>
  );
}

type Ordbog = Awaited<ReturnType<typeof hentOrdbog>>;

// P50: modelsidens indhold - fastgjorte tråde øverst (så samletrådene ikke
// forsvinder ind i "Andet"), derunder gitteret med emnerne sorteret efter
// seneste aktivitet. Tomme emner står diskret samlet nederst som små links,
// så siden ikke ser død ud mens der er få tråde.
function ModelEmner({
  traade,
  kategoriSlug,
  sprog,
  f,
  nyePrEmne,
  nytFor: nytForTraad,
}: {
  traade: ForumTraadRow[];
  kategoriSlug: string;
  sprog: Awaited<ReturnType<typeof hentSprog>>;
  f: Ordbog['forum'];
  nyePrEmne: Record<string, number> | null;
  nytFor: (id: string) => ReturnType<typeof nytFor>;
}) {
  const fastgjorte = traade.filter((tr) => tr.isPinned);
  const stat = new Map<ForumEmneSlug, { antal: number; sidst: string | null }>();
  for (const tr of traade) {
    const e: ForumEmneSlug = erForumEmne(tr.emne) ? tr.emne : 'andet';
    const s = stat.get(e) ?? { antal: 0, sidst: null };
    s.antal += 1;
    if (!s.sidst || tr.lastPostAt > s.sidst) s.sidst = tr.lastPostAt;
    stat.set(e, s);
  }
  const aktive = FORUM_EMNE_SLUGS.filter((e) => stat.has(e)).sort((a, b) =>
    (stat.get(b)!.sidst ?? '').localeCompare(stat.get(a)!.sidst ?? ''),
  );
  const tomme = FORUM_EMNE_SLUGS.filter((e) => !stat.has(e));
  const emneUrl = (e: string) => `/forum/${kategoriSlug}?emne=${e}`;

  return (
    <>
      {fastgjorte.length > 0 && (
        <div className="mt-6">
          <TraadListe>
            {fastgjorte.map((tr) => (
              <TraadRaekke
                key={tr.id}
                tr={tr}
                kategoriSlug={kategoriSlug}
                sprog={sprog}
                f={f}
                emneLabel={erForumEmne(tr.emne) ? f.emne[tr.emne] : null}
                nyt={nytForTraad(tr.id)}
              />
            ))}
          </TraadListe>
        </div>
      )}

      <h2 className="mt-8 font-display text-sm font-semibold uppercase tracking-wider text-grafit-500">
        {f.emnerOverskrift}
      </h2>
      {aktive.length > 0 && (
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {aktive.map((e) => {
            const s = stat.get(e)!;
            return (
              <Link
                key={e}
                href={emneUrl(e)}
                className="group rounded-2xl border border-grafit-200 bg-white px-4 py-3.5 transition-colors hover:border-kobber-300 hover:bg-kobber-50"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-grafit-900 group-hover:text-kobber-800">{f.emne[e]}</span>
                  <NytChip n={nyePrEmne?.[e]} tekst={f.nyeAntal} />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-grafit-500">
                  <span className="font-medium tabular-nums text-grafit-700">{f.emneTraade(s.antal)}</span>
                  {s.sidst && <span>· {f.emneSeneste(relativTid(s.sidst, sprog))}</span>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
      {tomme.length > 0 && (
        <div className={`${aktive.length > 0 ? 'mt-4' : 'mt-3'} flex flex-wrap items-center gap-x-1.5 gap-y-2 text-sm`}>
          <span className="mr-1 text-grafit-400">{f.tommeEmner}</span>
          {tomme.map((e) => (
            <Link
              key={e}
              href={emneUrl(e)}
              className="rounded-full border border-grafit-200 bg-white px-2.5 py-1 text-xs text-grafit-600 transition-colors hover:border-kobber-300 hover:text-kobber-700"
            >
              {f.emne[e]}
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

// P50: emnesiden /forum/<model>?emne=<slug> - trådliste filtreret på emnet,
// samme rækkedesign og sortering som før (fastgjort først, så seneste aktivitet).
async function EmneSide({
  kat,
  emne,
  sprog,
}: {
  kat: NonNullable<Awaited<ReturnType<typeof getKategori>>>;
  emne: ForumEmneSlug;
  sprog: Awaited<ReturnType<typeof hentSprog>>;
}) {
  const [traade, ctx, t, ulaest] = await Promise.all([
    getTraadeCachet(kat.id, emne),
    adminKontekst(),
    hentOrdbog(),
    hentUlaest(),
  ]);
  const emneUlaest = ulaest ? ulaest.filter((u) => u.kategoriId === kat.id && emneAf(u.emne) === emne) : null;
  const traadMap = prTraad(emneUlaest ?? []);
  const f = t.forum;
  const erModerator = rolleErModerator(ctx.rolle);
  const kanOprette = !!ctx.user && (!kat.isLocked || erModerator);
  const nyUrl = `/forum/${kat.slug}/ny?emne=${emne}`;
  const navn = f.emne[emne];

  return (
    <>
    <TilbageRaekke href={`/forum/${kat.slug}`} navn={kat.name} />
    <div className="mx-auto max-w-4xl px-4 py-8">
      <nav className="flex flex-wrap items-center gap-1.5 text-sm text-grafit-500">
        <Link href="/forum" className="hover:text-kobber-700">
          {f.titel}
        </Link>
        <span aria-hidden="true">›</span>
        <Link href={`/forum/${kat.slug}`} className="hover:text-kobber-700">
          {kat.name}
        </Link>
        <span aria-hidden="true">›</span>
        <span className="text-grafit-700">{navn}</span>
      </nav>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <ModelBadge slug={kat.slug} size="lg" />
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight text-grafit-900">{navn}</h1>
            <p className="mt-0.5 text-sm text-grafit-500">{kat.name}</p>
          </div>
        </div>
        {kanOprette ? (
          <Link href={nyUrl} className="btn-primary shrink-0">
            {f.nyTraad}
          </Link>
        ) : kat.isLocked ? (
          <span className="shrink-0 self-center text-sm text-grafit-400">{f.kunModeratorer}</span>
        ) : (
          <Link href={`/login?naeste=${encodeURIComponent(nyUrl)}`} className="btn-ghost shrink-0">
            {f.logIndForAtSkrive}
          </Link>
        )}
      </div>

      {/* Broen til feedback: fejl hører hjemme på fejl-boardet (rapporten til Zeekr). */}
      <p className="mt-4 text-sm text-grafit-500">
        {f.emneFejlFoer}{' '}
        <Link href="/feedback" className="font-medium text-kobber-700 hover:underline">
          {f.emneFejlLink}
        </Link>
        {f.emneFejlEfter}
      </p>

      <RumLinje n={emneUlaest?.length ?? 0} kategoriId={kat.id} emne={emne} tekst={f.nytIRummet} />

      <div className="mt-5">
        {traade.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-grafit-300 bg-white px-6 py-12 text-center">
            <p className="text-grafit-500">{f.emneIngenTraade}</p>
            {kanOprette && (
              <Link href={nyUrl} className="mt-3 inline-block font-medium text-kobber-700 hover:underline">
                {f.vaerFoersteTraad}
              </Link>
            )}
          </div>
        ) : (
          <TraadListe>
            {traade.map((tr) => (
              <TraadRaekke key={tr.id} tr={tr} kategoriSlug={kat.slug} sprog={sprog} f={f} nyt={nytFor(emneUlaest, traadMap, tr.id)} />
            ))}
          </TraadListe>
        )}
      </div>
    </div>
    </>
  );
}
