import type { Ordbog } from '@/lib/i18n';
import { kurveSti, type Vaekst } from '@/lib/vaekst-kerne';

// P76: "Garagen vokser" i forum-kortet på forsiden (Torben valgte forslag C).
// stor = desktop (højre side af kortet), lille = mobil (under forum-teksten).
// 0 nye = linjen med nye skjules.
export function VaekstBoks({ v, f, stor }: { v: Vaekst; f: Ordbog['forside']; stor: boolean }) {
  const sti = kurveSti(v.kurve);
  const label = f.vaekstKurveLabel(v.kurve[0] ?? 0, v.ialt);

  if (!stor) {
    return (
      <div className="rounded-xl border border-grafit-800 bg-grafit-950 p-3.5 fast-palet">
        <div className="flex items-baseline justify-between gap-2">
          <span>
            <span className="font-mono text-2xl font-bold tabular-nums text-kobber-400">{v.ialt}</span>{' '}
            <span className="text-sm text-grafit-200">{f.vaekstMedlemmer(v.ialt)}</span>
          </span>
          {v.nye > 0 && (
            <span className="text-xs text-kobber-300">
              <b className="font-mono">+{v.nye}</b> {f.vaekstNyeKort}
            </span>
          )}
        </div>
        <svg viewBox="0 0 260 64" preserveAspectRatio="none" className="mt-2 block h-12 w-full" role="img" aria-label={label}>
          <path d={sti.flade} fill="rgba(194,104,63,.18)" />
          <path d={sti.linje} fill="none" stroke="#d67c4f" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
    );
  }

  return (
    <div className="w-72 rounded-xl border border-grafit-800 bg-grafit-950 p-4 fast-palet">
      <p className="text-xs font-semibold uppercase tracking-wider text-grafit-400">{f.vaekstTitel}</p>
      <div className="mt-1.5 flex items-baseline gap-2">
        <span className="font-mono text-3xl font-bold tabular-nums text-kobber-400">{v.ialt}</span>
        <span className="text-sm text-grafit-200">{f.vaekstMedlemmer(v.ialt)}</span>
      </div>
      <svg viewBox="0 0 260 64" className="mt-2 block h-16 w-full" role="img" aria-label={label}>
        <path d={sti.flade} fill="rgba(194,104,63,.18)" />
        <path d={sti.linje} fill="none" stroke="#d67c4f" strokeWidth="2" />
      </svg>
      <div className="mt-1.5 flex justify-between text-xs text-grafit-400">
        <span>{v.fraStart ? f.vaekstSidenStart : f.vaekstFor30}</span>
        <span>{f.vaekstIDag}</span>
      </div>
      {v.nye > 0 && (
        <p className="mt-2.5 text-sm text-kobber-300">
          <b className="font-mono">+{v.nye}</b> {f.vaekstNye}
        </p>
      )}
    </div>
  );
}
