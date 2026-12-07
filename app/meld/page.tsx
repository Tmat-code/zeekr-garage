import { redirect } from 'next/navigation';
import TilbageRaekke from '@/components/TilbageRaekke';
import {
  getModels,
  getMyConfirmedCounts,
  getCurrentUser,
  getMyCars,
} from '@/lib/queries';
import type { IssueType } from '@/lib/config';
import MeldFlow from '@/components/MeldFlow';
import { hentOrdbog } from '@/lib/i18n/server';
import { getMeldingerCachet } from '@/lib/melding-cache';
import { getVersionerTilMelding } from '@/lib/ota';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const t = await hentOrdbog();
  return { title: t.meld.metaTitel };
}

export default async function MeldSide({
  searchParams,
}: {
  searchParams?: { type?: string; titel?: string; beskrivelse?: string; fra?: string };
}) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?naeste=/meld');

  const tp = searchParams?.type;
  const initialType: IssueType | null = tp === 'fejl' || tp === 'oenske' ? tp : null;
  const initialTitle = (searchParams?.titel ?? '').slice(0, 160);
  const initialBody = (searchParams?.beskrivelse ?? '').slice(0, 4000);
  // Kun interne stier accepteres som "fra" (undgå open-redirect i linket).
  const fraForum =
    searchParams?.fra && searchParams.fra.startsWith('/forum/') ? searchParams.fra : undefined;
  // U3b: dublet-tjekket matcher også titlernes oversættelser.
  // P53: meldingerne (inkl. titler) fra meldinger-cachen.
  // P86: versionerne til softwareversion-dropdownen (pr. model).
  const [models, issues, myCounts, userCars, t, versioner] = await Promise.all([
    getModels(),
    getMeldingerCachet(),
    getMyConfirmedCounts(),
    getMyCars(),
    hentOrdbog(),
    getVersionerTilMelding(),
  ]);

  return (
    <>
    <TilbageRaekke href="/feedback" navn={t.nav.feedback} />
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight text-grafit-900">{t.meld.titel}</h1>
      <p className="mt-1 text-grafit-600">{t.meld.intro}</p>
      <MeldFlow
        issues={issues}
        models={models}
        versioner={versioner}
        userCars={userCars}
        myCounts={myCounts}
        initialType={initialType}
        initialTitle={initialTitle}
        initialBody={initialBody}
        fraForum={fraForum}
      />
    </div>
    </>
  );
}
