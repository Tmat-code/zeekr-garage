import type { Metadata } from 'next';
import Link from 'next/link';
import { hentOrdbog } from '@/lib/i18n/server';
import { erAfmeldToken } from '@/lib/svar-mail';
import { afmeldSvarMail } from './actions';

// P73: siden bag "Slå disse mails fra" i svar-mailen. Selve fravalget sker
// først ved klik på knappen (ikke ved at åbne linket), så mailprogrammer, der
// selv åbner links for at tjekke dem, ikke slår mailen fra ved et uheld.
// Virker uden login. Ikke i søgemaskinerne.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const t = await hentOrdbog();
  return { title: t.svarMail.afmeldMetaTitel, robots: { index: false, follow: false } };
}

export default async function AfmeldSvarMailSide({
  searchParams,
}: {
  searchParams: { t?: string; ok?: string; ugyldig?: string };
}) {
  const t = (await hentOrdbog()).svarMail;
  const token = typeof searchParams.t === 'string' ? searchParams.t : '';

  let titel = t.afmeldTitel;
  let tekst = t.afmeldTekst;
  let visKnap = true;
  if (searchParams.ok) {
    titel = t.afmeldtTitel;
    tekst = t.afmeldtTekst;
    visKnap = false;
  } else if (searchParams.ugyldig || !erAfmeldToken(token)) {
    tekst = t.ugyldigt;
    visKnap = false;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold tracking-tight text-grafit-900">{titel}</h1>
      <p className="mt-4 text-grafit-700">{tekst}</p>
      {visKnap ? (
        <form action={afmeldSvarMail} className="mt-8">
          <input type="hidden" name="t" value={token} />
          <button type="submit" className="btn-primary">
            {t.afmeldKnap}
          </button>
        </form>
      ) : (
        <Link href="/garage" className="btn-primary mt-8">
          {t.tilGarage}
        </Link>
      )}
    </div>
  );
}
