import { notFound } from 'next/navigation';
import TilbageRaekke from '@/components/TilbageRaekke';
import DelKnap from '@/components/DelKnap';
import Link from 'next/link';
import type { Metadata } from 'next';
import { fjernFed } from '@/lib/forum-format';
import { getTraadCachet, getIndlaegCachet, getTraadAabningsTekstCachet } from '@/lib/forum-cache';
import { metaBeskrivelse, sideMeta, SITE_ORIGIN } from '@/lib/seo';
import { jsonLdTekst, traadJsonLd } from '@/lib/strukturdata';
import { hentOrdbog, hentSprog } from '@/lib/i18n/server';
import { DATO_LOCALE } from '@/lib/i18n/format';
import type { UiSprog } from '@/lib/i18n';
import { adminKontekst, rolleErModerator } from '@/lib/admin';
import { modelBadge } from '@/lib/model-badge';
import ForumTraad from '@/components/forum/ForumTraad';
import NotifSlaaFra from '@/components/NotifSlaaFra';
import TraadModeration from '@/components/forum/TraadModeration';
import MeddelelseTraadBoks from '@/components/forum/MeddelelseTraadBoks';
import { MEDDELELSE_KATEGORI } from '@/lib/meddelelse';
import { supabaseServer } from '@/lib/supabase/server';
import { rolleErSuperadmin } from '@/lib/admin';
import VisningPing from '@/components/forum/VisningPing';
import TraadLaestPing from '@/components/forum/TraadLaestPing';
import EmneSkift from '@/components/forum/EmneSkift';
import VideoManglerBesked from '@/components/forum/VideoManglerBesked';
import { erForumEmne } from '@/lib/config';
import { videoSlaaetTil } from '@/lib/video-server';

export const dynamic = 'force-dynamic';

function dato(iso: string, sprog: UiSprog): string {
  return new Date(iso).toLocaleDateString(DATO_LOCALE[sprog], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Copenhagen', // P47j: serveren kører UTC - ellers forrige dag mellem 00 og 01 dansk tid
  });
}

// P46: titel + beskrivelse (åbnings-indlægget) + canonical. Canonical bygges
// på trådens RIGTIGE kategori (siden 404'er alligevel ved forkert kategori).
export async function generateMetadata({
  params,
}: {
  params: { kategori: string; traad: string };
}): Promise<Metadata> {
  const [traad, o] = await Promise.all([getTraadCachet(params.traad, 'da'), hentOrdbog()]);
  if (!traad || traad.kategori.slug !== params.kategori) {
    return { title: o.forum.traadMetaFallback, robots: { index: false, follow: true } };
  }
  return sideMeta({
    titel: traad.title,
    beskrivelse: metaBeskrivelse(fjernFed((await getTraadAabningsTekstCachet(traad.id)) ?? '')),
    sti: `/forum/${traad.kategori.slug}/${traad.slug}`,
    ogLocale: o.meta.ogLocale,
    type: 'article',
  });
}

export default async function TraadSide({
  params,
  searchParams,
}: {
  params: { kategori: string; traad: string };
  searchParams?: { video?: string };
}) {
  // U7: kategorinavnet i brødkrummen på læserens sprog.
  const minSprog = await hentSprog();
  const traad = await getTraadCachet(params.traad, minSprog);
  // Tråden skal høre til den kategori URL'en peger på.
  if (!traad || traad.kategori.slug !== params.kategori) notFound();

  const [indlaeg, ctx] = await Promise.all([getIndlaegCachet(traad.id), adminKontekst()]);
  const erModerator = rolleErModerator(ctx.rolle);
  const isLoggedIn = !!ctx.user;
  // P98: meddelelses-boksen (kun staben, kun i Nyt fra admin) - nuværende værdi.
  const visMeddelelse = erModerator && traad.kategori.slug === MEDDELELSE_KATEGORI;
  let meddelelseNu: { fra: string; til: string; proeve: boolean } | null = null;
  if (visMeddelelse) {
    const { data } = await supabaseServer()
      .from('forum_threads')
      .select('meddelelse_fra, meddelelse_til, meddelelse_kun_til')
      .eq('id', traad.id)
      .maybeSingle();
    const r = data as { meddelelse_fra: string | null; meddelelse_til: string | null; meddelelse_kun_til: string | null } | null;
    if (r?.meddelelse_fra && r.meddelelse_til) {
      meddelelseNu = { fra: r.meddelelse_fra, til: r.meddelelse_til, proeve: !!r.meddelelse_kun_til };
    }
  }
  const naeste = `/forum/${params.kategori}/${traad.slug}`;
  // Trin 3 + U1: laeserens maalsprog = UI-sproget (profil > cookie >
  // Accept-Language > da), saa knap og UI altid er enige. Styrer hvilke indlaeg
  // der faar en "Oversaet"-knap. (minSprog hentes øverst.)
  const f = (await hentOrdbog()).forum;

  // Bro til Feedback: prefill /meld med trådens titel + åbnings-indlæg (kortet,
  // så URL'en ikke bliver for lang). Kun relevant for moderatorer (triage).
  const aabning = indlaeg.find((p) => p.isOpening)?.body ?? '';
  const feedbackUrl =
    `/meld?type=fejl&titel=${encodeURIComponent(traad.title)}` +
    `&beskrivelse=${encodeURIComponent(aabning.slice(0, 1200))}` +
    `&fra=${encodeURIComponent(naeste)}`;

  // Struktureret data (DiscussionForumPosting) til Google. null hvis åbningen er fjernet.
  const strukturdata = traadJsonLd(
    { titel: traad.title, createdAt: traad.createdAt, visninger: traad.viewCount },
    indlaeg.map((p) => ({
      id: p.id,
      tekst: fjernFed(p.body ?? ''),
      forfatter: p.forfatter,
      createdAt: p.createdAt,
      isOpening: p.isOpening,
      isRemoved: p.isRemoved,
      billeder: p.billeder,
    })),
    `${SITE_ORIGIN}/forum/${traad.kategori.slug}/${traad.slug}`,
    f.ejer,
  );

  return (
    <>
    <TilbageRaekke
      href={traad.kategori.modelId && erForumEmne(traad.emne) ? `/forum/${traad.kategori.slug}?emne=${traad.emne}` : `/forum/${traad.kategori.slug}`}
      navn={traad.kategori.modelId && erForumEmne(traad.emne) ? f.emne[traad.emne] : traad.kategori.name}
    />
    <div className="mx-auto max-w-3xl px-4 py-8">
      {strukturdata && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdTekst(strukturdata) }} />
      )}
      <VisningPing threadId={traad.id} />
      {ctx.user && (
        <TraadLaestPing threadId={traad.id} userId={ctx.user.id} erForfatter={ctx.user.id === traad.authorId} />
      )}

      {/* Brødkrumme */}
      <nav className="flex flex-wrap items-center gap-1.5 text-sm text-grafit-500">
        <Link href="/forum" className="hover:text-kobber-700">
          {f.titel}
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={`/forum/${traad.kategori.slug}`} className="hover:text-kobber-700">
          {traad.kategori.modelId ? (
            <span className="mr-1.5 rounded bg-grafit-100 px-1 py-0.5 font-display text-[10px] font-semibold tabular-nums tracking-tight text-kobber-700">
              {modelBadge(traad.kategori.slug)}
            </span>
          ) : (
            traad.kategori.icon && <span className="mr-1">{traad.kategori.icon}</span>
          )}
          {traad.kategori.name}
        </Link>
        {/* P50: emnet i modelforummet (tråd-URL'en er uændret). */}
        {traad.kategori.modelId && erForumEmne(traad.emne) && (
          <>
            <span aria-hidden="true">/</span>
            <Link href={`/forum/${traad.kategori.slug}?emne=${traad.emne}`} className="hover:text-kobber-700">
              {f.emne[traad.emne]}
            </Link>
          </>
        )}
      </nav>

      {/* P59b: tråden kom ind, men videoen kom ikke med. */}
      {searchParams?.video === 'mangler' && isLoggedIn && <VideoManglerBesked />}

      {/* Titel + meta */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {traad.isPinned && <span className="chip bg-kobber-100 text-kobber-800">{f.fastgjortChip}</span>}
        {traad.isLocked && <span className="chip bg-grafit-100 text-grafit-600">{f.laastChip}</span>}
      </div>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-grafit-900">{traad.title}</h1>
      <p className="mt-1 text-sm text-grafit-500">
        {f.traadMeta(dato(traad.createdAt, minSprog), traad.replyCount, traad.viewCount)}
      </p>
      {/* P101 (forslag A): del-knap under titlen - også fra hjemmeskærms-ikonet. */}
      <div className="mt-3">
        <DelKnap titel={traad.title} sti={`/forum/${traad.kategori.slug}/${traad.slug}`} />
      </div>

      {/* P85: "Slå fra" for den, der følger tråden (har skrevet i den). */}
      {ctx.user && <NotifSlaaFra hvad="traad" id={traad.id} opfrisk={String(indlaeg.length)} />}

      {erModerator && (
        <TraadModeration
          threadId={traad.id}
          kategoriSlug={traad.kategori.slug}
          traadSlug={traad.slug}
          isPinned={traad.isPinned}
          isLocked={traad.isLocked}
          feedbackUrl={feedbackUrl}
          emne={traad.emne}
          erModelforum={!!traad.kategori.modelId}
        />
      )}

      {visMeddelelse && (
        <MeddelelseTraadBoks
          threadId={traad.id}
          kategoriSlug={traad.kategori.slug}
          traadSlug={traad.slug}
          start={meddelelseNu}
          proeveTilladt={rolleErSuperadmin(ctx.rolle) && !!process.env.MEDDELELSE_PROEVE_BRUGER}
        />
      )}

      {/* P50: forfatteren må selv flytte sin tråd til et andet emne. */}
      {!erModerator && traad.kategori.modelId && ctx.user && ctx.user.id === traad.authorId && (
        <EmneSkift
          threadId={traad.id}
          kategoriSlug={traad.kategori.slug}
          traadSlug={traad.slug}
          emne={traad.emne}
        />
      )}

      <ForumTraad
        threadId={traad.id}
        kategoriSlug={traad.kategori.slug}
        traadSlug={traad.slug}
        traadTitel={traad.title}
        indlaeg={indlaeg}
        megId={ctx.user?.id ?? null}
        erModerator={erModerator}
        isLoggedIn={isLoggedIn}
        isLocked={traad.isLocked}
        naeste={naeste}
        minSprog={minSprog}
        videoTilladt={videoSlaaetTil()}
      />
    </div>
    </>
  );
}
