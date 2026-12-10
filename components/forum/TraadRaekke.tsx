import Link from 'next/link';
import type { ForumTraadRow } from '@/lib/types';
import type { UiSprog } from '@/lib/i18n/sprog';
import type { Ordbog } from '@/lib/i18n/da';
import { relativTid } from '@/lib/i18n/format';
import Avatar from '@/components/forum/Avatar';
import GarageBadge from '@/components/forum/GarageBadge';
import { traadMaerke, type TraadNyt } from '@/lib/forum-ulaest';

// P50: én tråd-række i en liste (kategori-side, modelside, emneside). Samme
// rækkedesign som før P50 - udskilt så alle tre lister ser ens ud.
// `emneLabel` vises som lille mærke (fx fastgjorte tråde over emnegitteret).
export function TraadRaekke({
  tr,
  kategoriSlug,
  sprog,
  f,
  emneLabel,
  nyt,
}: {
  tr: ForumTraadRow;
  kategoriSlug: string;
  sprog: UiSprog;
  f: Ordbog['forum'];
  emneLabel?: string | null;
  // P102: undefined = logget ud (rækken som før); objekt = logget ind.
  nyt?: { laest: true } | TraadNyt;
}) {
  const info = nyt && 'laest' in nyt ? undefined : nyt;
  const maerke = traadMaerke(info, f);
  const titelKlasse =
    nyt === undefined
      ? 'font-semibold text-grafit-900'
      : maerke
        ? 'font-bold text-grafit-950'
        : 'font-medium text-grafit-600';
  return (
    <Link
      href={`/forum/${kategoriSlug}/${tr.slug}`}
      className="flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-grafit-50"
    >
      <Avatar url={tr.avatar} navn={tr.forfatter} px={36} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          {tr.isPinned && <span className="shrink-0 text-xs" title={f.fastgjort}>📌</span>}
          {maerke && <span className="h-2 w-2 shrink-0 rounded-full bg-kobber-500" aria-hidden="true" />}
          {tr.isLocked && <span className="shrink-0 text-xs" title={f.laast}>🔒</span>}
          <span className={`truncate ${titelKlasse}`}>{tr.title}</span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-grafit-400">
          <span>{tr.forfatter || f.ejer}</span>
          <GarageBadge bil={tr.bil} />
          <span>· {relativTid(tr.lastPostAt, sprog)}</span>
          {emneLabel && (
            <span className="rounded bg-grafit-100 px-1.5 py-0.5 text-[11px] font-medium text-grafit-600">
              {emneLabel}
            </span>
          )}
          {maerke && <span className="whitespace-nowrap font-semibold text-kobber-700">{maerke}</span>}
        </div>
      </div>
      <div className="hidden shrink-0 items-center gap-6 text-right text-sm sm:flex">
        <div className="w-12">
          <div className="font-semibold tabular-nums text-grafit-800">{tr.replyCount}</div>
          <div className="text-xs text-grafit-400">{f.svarLabel(tr.replyCount)}</div>
        </div>
        <div className="w-14">
          <div className="font-semibold tabular-nums text-grafit-800">{tr.viewCount}</div>
          <div className="text-xs text-grafit-400">{f.visningerLabel}</div>
        </div>
      </div>
      <div className="shrink-0 text-right text-xs text-grafit-400 sm:hidden">💬 {tr.replyCount}</div>
    </Link>
  );
}

// En liste af tråd-rækker i samme ramme som før.
export function TraadListe({ children }: { children: React.ReactNode }) {
  return (
    <div className="divide-y divide-grafit-100 overflow-hidden rounded-2xl border border-grafit-200 bg-flade">
      {children}
    </div>
  );
}
