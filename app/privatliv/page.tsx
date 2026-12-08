import type { Metadata } from 'next';
import { sideAlternates } from '@/lib/seo';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { hentSprog } from '@/lib/i18n/server';
import { PRIVATLIV, type PrivatlivBlok } from '@/lib/i18n/privatliv';

// P55: Privatliv & cookies. Teksten ligger i lib/i18n/privatliv.ts (godkendt af
// Torben 30-11) - siden her viser den bare.

export async function generateMetadata(): Promise<Metadata> {
  const p = PRIVATLIV[await hentSprog()];
  return { title: p.metaTitel, alternates: sideAlternates('/privatliv') };
}

// Inline-markup: **fed**, [tekst](sti) og mail-adresser -> links.
const MOENSTER = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|[\w.+-]+@[\w-]+\.[a-z]{2,})/g;
const LINK_KLASSE = 'font-medium text-kobber-700 underline decoration-kobber-300 underline-offset-2 hover:text-kobber-800';

function inline(tekst: string, noegle = ''): ReactNode[] {
  return tekst.split(MOENSTER).map((del, i) => {
    const k = `${noegle}${i}`;
    if (!del) return null;
    if (del.startsWith('**') && del.endsWith('**')) {
      return (
        <strong key={k} className="font-semibold text-grafit-900">
          {inline(del.slice(2, -2), `${k}-`)}
        </strong>
      );
    }
    const link = del.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const [, label, href] = link;
      return href.startsWith('/') ? (
        <Link key={k} href={href} className={LINK_KLASSE}>
          {label}
        </Link>
      ) : (
        <a key={k} href={href} target="_blank" rel="noopener noreferrer" className={LINK_KLASSE}>
          {label}
        </a>
      );
    }
    if (/^[\w.+-]+@[\w-]+\.[a-z]{2,}$/.test(del)) {
      return (
        <a key={k} href={`mailto:${del}`} className={LINK_KLASSE}>
          {del}
        </a>
      );
    }
    return del;
  });
}

function Blok({ blok }: { blok: PrivatlivBlok }) {
  if (blok.type === 'p') return <p>{inline(blok.tekst)}</p>;
  if (blok.type === 'liste') {
    return (
      <ul className="list-disc space-y-1.5 pl-5 marker:text-kobber-400">
        {blok.punkter.map((p, i) => (
          <li key={i}>{inline(p)}</li>
        ))}
      </ul>
    );
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-grafit-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-grafit-50 text-grafit-600">
          <tr>
            {blok.hoved.map((h, i) => (
              <th key={i} className="px-3 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-grafit-100">
          {blok.raekker.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className={`px-3 py-2 align-top ${j === 0 ? 'whitespace-nowrap font-mono text-xs text-grafit-800' : ''}`}>
                  {inline(c)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function PrivatlivSide() {
  const p = PRIVATLIV[await hentSprog()];
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-semibold tracking-tight text-grafit-900">{p.titel}</h1>
      <p className="mt-4 text-grafit-700">{inline(p.intro)}</p>
      <p className="mt-2 text-sm italic text-grafit-400">{p.opdateret}</p>

      <nav className="mt-6 flex flex-wrap gap-2 text-sm">
        {p.sektioner.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="rounded-full border border-grafit-200 bg-white px-3 py-1 text-grafit-600 hover:border-kobber-300 hover:text-kobber-700"
          >
            {s.overskrift}
          </a>
        ))}
      </nav>

      <div className="mt-8 space-y-10">
        {p.sektioner.map((s) => (
          <section key={s.id} id={s.id} className="scroll-mt-24">
            <h2 className="text-lg font-semibold tracking-tight text-grafit-900">{s.overskrift}</h2>
            <div className="mt-3 space-y-3 text-grafit-700">
              {s.blokke.map((b, i) => (
                <Blok key={i} blok={b} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
