'use client';

import Link from 'next/link';
import { useVOrdbog } from '@/lib/i18n/vaerksted/klient';
import type { ZeekrNejListePost } from '@/lib/zeekr-nej';

// P94c: "Zeekr siger rettet, ejerne siger nej" i Værkstedet -> Feedback, ved
// P63's tre lister. Viser alle koblinger (P94b) på åbne fejl med note-linjen
// og ejernes tal på DEN version. Kun visning: ingen knapper, ingen status.

function Post({ p }: { p: ZeekrNejListePost }) {
  const o = useVOrdbog().otaSvar;
  const dom =
    p.udfald === 'nej' ? o.ejerneNej(p.stadig, p.svar) : p.udfald === 'faa' ? o.forFaa(p.svar) : o.ikkeNej;
  return (
    <li className="border-t border-grafit-100 py-2 first:border-t-0">
      <Link
        href={`/melding/${p.issueId}`}
        className="block text-sm font-medium text-kobber-700 underline decoration-kobber-300 underline-offset-2 [overflow-wrap:anywhere] hover:text-kobber-800 hover:decoration-kobber-600"
      >
        {p.titel} <span aria-hidden>→</span>
      </Link>
      <p className="mt-0.5 border-l-2 border-kobber-300 pl-2 text-xs text-grafit-600 [overflow-wrap:anywhere]">
        <span className="font-medium text-grafit-700">
          {p.version}, {o.linje(p.linjeNr)}:
        </span>{' '}
        {p.linjeTekst}
      </p>
      <p className="mt-0.5 text-xs">
        <span className={p.udfald === 'nej' ? 'font-semibold text-kobber-800' : 'text-grafit-500'}>{dom}</span>
        {p.svar > 0 && <span className="text-grafit-500"> · {o.tal(p.stadig, p.rettet)}</span>}
      </p>
    </li>
  );
}

export default function ZeekrNejPanel({ poster }: { poster: ZeekrNejListePost[] }) {
  const o = useVOrdbog().otaSvar;
  const synlige = poster.filter((p) => p.udfald !== 'ikkeNej');
  const ikkeNej = poster.filter((p) => p.udfald === 'ikkeNej');
  const antalNej = poster.filter((p) => p.udfald === 'nej').length;
  return (
    <div className={`mb-3 rounded-xl border bg-white p-4 ${antalNej > 0 ? 'border-kobber-500' : 'border-grafit-200'}`}>
      <div className="flex items-baseline gap-2">
        <h3 className={`font-semibold ${antalNej > 0 ? 'text-kobber-800' : 'text-grafit-900'}`}>{o.zeekrNej}</h3>
        <span className="chip bg-kobber-100 text-kobber-800">{antalNej}</span>
      </div>
      <p className="mb-2 mt-0.5 text-xs text-grafit-500">{o.zeekrNejIntro}</p>
      {synlige.length === 0 ? (
        <p className="text-sm text-grafit-400">{poster.length === 0 ? o.ingenKoblet : o.ingen}</p>
      ) : (
        <ul>
          {synlige.map((p) => (
            <Post key={p.issueId + p.updateId} p={p} />
          ))}
        </ul>
      )}
      {ikkeNej.length > 0 && (
        <details className="mt-2 text-xs text-grafit-500">
          <summary className="cursor-pointer select-none hover:text-kobber-700">{o.ikkeNejTitel(ikkeNej.length)}</summary>
          <ul className="mt-1">
            {ikkeNej.map((p) => (
              <Post key={p.issueId + p.updateId} p={p} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
