import type { Metadata } from 'next';
import Link from 'next/link';
import { hentOrdbog } from '@/lib/i18n/server';

// P54: kvitteringssiden efter "Forlad garagen". Brugeren er logget ud, så
// sproget kommer fra browserens sprog-cookie (det sprog de brugte). Ikke i
// søgemaskinerne.
export async function generateMetadata(): Promise<Metadata> {
  const t = await hentOrdbog();
  return { title: t.farvel.metaTitel, robots: { index: false, follow: false } };
}

export default async function FarvelSide() {
  const t = await hentOrdbog();
  const f = t.farvel;
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold tracking-tight text-grafit-900">{f.titel}</h1>
      <p className="mt-4 text-grafit-700">{f.tekst}</p>
      <p className="mt-2 text-sm text-grafit-500">{f.nyKonto}</p>
      <Link href="/" className="btn-primary mt-8">
        {f.tilForsiden}
      </Link>
    </div>
  );
}
