import { redirect, notFound } from 'next/navigation';
import TilbageRaekke from '@/components/TilbageRaekke';
import Link from 'next/link';
import { getKategoriCachet } from '@/lib/forum-cache';
import { adminKontekst, rolleErModerator, rolleErSuperadmin } from '@/lib/admin';
import { MEDDELELSE_KATEGORI } from '@/lib/meddelelse';
import NyTraadForm from '@/components/forum/NyTraadForm';
import { FORUM_EMNE_SLUGS, erForumEmne } from '@/lib/config';
import { hentOrdbog, hentSprog } from '@/lib/i18n/server';
import { videoSlaaetTil } from '@/lib/video-server';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { kategori: string } }) {
  const kat = await getKategoriCachet(params.kategori, await hentSprog());
  const f = (await hentOrdbog()).forum;
  return { title: kat ? f.nyTraadMeta(kat.name) : f.nyTraad };
}

export default async function NyTraadSide({
  params,
  searchParams,
}: {
  params: { kategori: string };
  searchParams?: { emne?: string | string[] };
}) {
  const kat = await getKategoriCachet(params.kategori, await hentSprog());
  if (!kat) notFound();

  const ctx = await adminKontekst();
  const erModerator = rolleErModerator(ctx.rolle);
  const f = (await hentOrdbog()).forum;

  // P50: forudvalgt emne fra ?emne= (kun i modelfora og kun et kendt emne).
  const raa = Array.isArray(searchParams?.emne) ? searchParams?.emne[0] : searchParams?.emne;
  const forudvalgt = kat.modelId && erForumEmne(raa) ? raa : null;
  const selv = `/forum/${kat.slug}/ny${forudvalgt ? `?emne=${forudvalgt}` : ''}`;
  const tilbage = forudvalgt ? `/forum/${kat.slug}?emne=${forudvalgt}` : `/forum/${kat.slug}`;

  if (!ctx.user) redirect(`/login?naeste=${encodeURIComponent(selv)}`);
  // Låste kategorier (fx regler): kun moderatorer kan starte tråde.
  if (kat.isLocked && !erModerator) redirect(`/forum/${kat.slug}`);

  return (
    <>
    <TilbageRaekke href={tilbage} navn={forudvalgt ? f.emne[forudvalgt] : kat.name} />
    <div className="mx-auto max-w-2xl px-4 py-8">
      <Link href={tilbage} className="hidden text-sm text-grafit-500 hover:text-kobber-700 sm:inline">
        ← {forudvalgt ? `${kat.name} › ${f.emne[forudvalgt]}` : kat.name}
      </Link>
      <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-grafit-900">
        {f.nyTraadTitel(kat.name)}
      </h1>
      <p className="mt-1 text-sm text-grafit-500">
        {f.nyTraadIntro}
      </p>
      <NyTraadForm
        kategoriSlug={kat.slug}
        kategoriNavn={kat.name}
        emner={kat.modelId ? FORUM_EMNE_SLUGS.map((e) => ({ slug: e, label: f.emne[e] })) : null}
        forudvalgtEmne={forudvalgt}
        videoTilladt={videoSlaaetTil()}
        meddelelse={
          erModerator && kat.slug === MEDDELELSE_KATEGORI
            ? { proeveTilladt: rolleErSuperadmin(ctx.rolle) && !!process.env.MEDDELELSE_PROEVE_BRUGER }
            : null
        }
      />
    </div>
    </>
  );
}
