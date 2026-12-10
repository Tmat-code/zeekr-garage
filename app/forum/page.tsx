import Link from 'next/link';
import { sideAlternates } from '@/lib/seo';
import { getForumGrupperCachet, getKategoriListeCachet } from '@/lib/forum-cache';
import { getCurrentUser } from '@/lib/queries';
import ForumOversigt from '@/components/forum/ForumOversigt';
import TraadSoegeForm from '@/components/forum/TraadSoegeForm';
import { hentOrdbog, hentSprog } from '@/lib/i18n/server';
import { hentUlaest } from '@/lib/forum-ulaest-server';
import { prKategori } from '@/lib/forum-ulaest';
import NytBoks, { type NytBoksTraad } from '@/components/forum/NytBoks';
import { supabaseServer } from '@/lib/supabase/server';
import { erForumEmne } from '@/lib/config';

export async function generateMetadata() {
  const f = (await hentOrdbog()).forum;
  return { title: f.metaTitel, description: f.metaBeskrivelse, alternates: sideAlternates('/forum') };
}

export const dynamic = 'force-dynamic';

export default async function ForumSide() {
  const sprog = await hentSprog();
  const [grupper, kategorier, user, t, ulaest] = await Promise.all([
    getForumGrupperCachet(sprog),
    getKategoriListeCachet(sprog),
    getCurrentUser(),
    hentOrdbog(),
    hentUlaest(),
  ]);
  const f = t.forum;
  // P102: kun tråde i rum, der vises på siden, tæller med i linjen.
  const synlige = new Set(grupper.flatMap((g) => g.kategorier.map((k) => k.id)));
  const nyeListe = (ulaest ?? []).filter((u) => synlige.has(u.kategoriId));
  const nye = ulaest ? prKategori(nyeListe) : null;

  // 9-12 (Torben): de ulæste tråde som links øverst - samme sæt som prikken.
  let nytTraade: NytBoksTraad[] = [];
  if (nyeListe.length > 0) {
    const katById = new Map(grupper.flatMap((g) => g.kategorier).map((k) => [k.id, k]));
    const { data } = await supabaseServer()
      .from('forum_threads')
      .select('id, slug, title')
      .in('id', nyeListe.map((u) => u.threadId));
    const traadById = new Map((data ?? []).map((r: { id: string; slug: string; title: string }) => [r.id, r]));
    nytTraade = nyeListe
      .map((u) => {
        const tr = traadById.get(u.threadId);
        const kat = katById.get(u.kategoriId);
        if (!tr || !kat) return null;
        const emne = erForumEmne(u.emne) ? f.emne[u.emne] : null;
        return {
          id: tr.id,
          titel: tr.title,
          href: `/forum/${kat.slug}/${tr.slug}`,
          sted: emne ? `${kat.name} · ${emne}` : kat.name,
          ny: u.ny,
          nyeSvar: u.nyeSvar,
        };
      })
      .filter((x): x is NytBoksTraad => x !== null)
      .sort((a, b) => Number(b.ny) - Number(a.ny));
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {/* 9-12: nyt siden sidst - øverst, med trådene som links (kun logget ind). */}
      {ulaest && <NytBoks traade={nytTraade} />}

      {/* Intro */}
      <section className="rounded-2xl border border-grafit-200 bg-flade px-6 py-8 sm:px-8">
        <h1 className="font-display text-2xl font-bold tracking-tight text-grafit-900 sm:text-3xl">
          {f.titel}
        </h1>
        <p className="mt-2 max-w-2xl text-grafit-600">
          {f.introFoer}{' '}
          <Link href="/feedback" className="font-medium text-kobber-700 hover:underline">
            {f.introLink}
          </Link>
          {f.introEfter}
        </p>
        <p className="mt-4 text-sm text-grafit-400">
          {f.alleKanLaese}
          {!user && (
            <>
              {' '}
              <Link href="/login" className="font-medium text-kobber-700 hover:underline">
                {t.faellesFejl.logInd}
              </Link>
            </>
          )}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span aria-hidden>📋</span>
          <span className="text-grafit-600">{f.nyHerLaes}</span>
          <Link
            href="/forum/regler"
            className="font-medium text-kobber-700 hover:underline"
          >
            {f.reglerLink}
          </Link>
          <span className="text-grafit-400">{f.reglerEfter}</span>
        </div>
      </section>

      {/* Tværgående tråd-søgning: finder indhold på tværs af alle rum, med
          valgfrit scope til ét forum. */}
      <div className="mt-6">
        <TraadSoegeForm stor kategorier={kategorier} sprog={sprog} />
      </div>


      <div className="mt-8">
        <ForumOversigt grupper={grupper} sprog={sprog} nye={nye} />
      </div>
    </div>
  );
}
