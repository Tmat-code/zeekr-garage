'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useVOrdbog } from '@/lib/i18n/vaerksted/klient';
import { useVKoer } from '@/components/admin/useVKoer';
import { markerLoest } from '@/app/admin/actions';
import type { OtaListePost, OtaSvarLister } from '@/lib/ota-svar-lister';

// P63: Værkstedets tre lister ud fra ejernes "Stadig der / Rettet for mig".

function Post({ p, loestKnap }: { p: OtaListePost; loestKnap: boolean }) {
  const v = useVOrdbog();
  const o = v.otaSvar;
  const router = useRouter();
  const { pending, koer, fejl } = useVKoer();
  return (
    <li className="flex items-center gap-2 border-t border-grafit-100 py-2 first:border-t-0">
      <div className="min-w-0 flex-1">
        {/* 8-12 (Torben): tydeligt link - titlen åbner meldingen. */}
        <Link
          href={`/melding/${p.issueId}`}
          className="block truncate text-sm font-medium text-kobber-700 underline decoration-kobber-300 underline-offset-2 hover:text-kobber-800 hover:decoration-kobber-600"
        >
          {p.titel} <span aria-hidden>→</span>
        </Link>
        <p className="text-xs text-grafit-500">
          {p.modelNavn.replace('Zeekr ', '')} {p.visning}: {o.tal(p.stadig, p.rettet)}
        </p>
        {fejl && <p className="text-xs text-kobber-700">{fejl}</p>}
      </div>
      {loestKnap && (
        <button
          type="button"
          disabled={pending}
          onClick={() => koer(() => markerLoest(p.issueId), () => router.refresh())}
          className="shrink-0 rounded-lg bg-kobber-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-kobber-700 disabled:opacity-60"
        >
          {o.loestIOta}
        </button>
      )}
    </li>
  );
}

function Boks({
  titel,
  intro,
  antal,
  fremhaev,
  children,
}: {
  titel: string;
  intro: string;
  antal: number;
  fremhaev?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`rounded-xl border bg-flade p-4 ${fremhaev && antal > 0 ? 'border-kobber-500' : 'border-grafit-200'}`}>
      <div className="flex items-baseline gap-2">
        <h3 className={`font-semibold ${fremhaev && antal > 0 ? 'text-kobber-800' : 'text-grafit-900'}`}>{titel}</h3>
        <span className="chip bg-kobber-100 text-kobber-800">{antal}</span>
      </div>
      <p className="mb-2 mt-0.5 text-xs text-grafit-500">{intro}</p>
      {children}
    </div>
  );
}

export default function OtaSvarPanel({ lister }: { lister: OtaSvarLister }) {
  const v = useVOrdbog();
  const o = v.otaSvar;
  const ingen = <p className="text-sm text-grafit-400">{o.ingen}</p>;

  return (
    <div className="grid gap-3 md:grid-cols-3">
      <Boks titel={o.mangeRettet} intro={o.mangeRettetIntro} antal={lister.mangeRettet.length}>
        {lister.mangeRettet.length === 0 ? ingen : (
          <ul>{lister.mangeRettet.map((p) => <Post key={p.issueId + p.modelNavn} p={p} loestKnap />)}</ul>
        )}
      </Boks>
      <Boks titel={o.stadigDer} intro={o.stadigDerIntro} antal={lister.stadigDer.length}>
        {lister.stadigDer.length === 0 ? ingen : (
          <ul>{lister.stadigDer.map((p) => <Post key={p.issueId + p.modelNavn} p={p} loestKnap={false} />)}</ul>
        )}
      </Boks>
      <Boks titel={o.ikkeLagtInd} intro={o.ikkeLagtIndIntro} antal={lister.ikkeLagtInd.length} fremhaev>
        {lister.ikkeLagtInd.length === 0 ? ingen : (
          <ul>
            {lister.ikkeLagtInd.map((u) => (
              <li key={u.modelNavn + u.visning} className="border-t border-grafit-100 py-2 text-sm first:border-t-0">
                <span className="font-medium text-grafit-900">{u.modelNavn.replace('Zeekr ', '')} {u.visning}</span>
                <span className="block text-xs text-grafit-500">{o.svarPaa(u.svar, u.meldinger)}</span>
              </li>
            ))}
          </ul>
        )}
      </Boks>
    </div>
  );
}
