'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useOrdbog } from '@/lib/i18n/klient';
import LogUdForm from '@/components/LogUdForm';
import TemaKnap from '@/components/TemaKnap';
import { useForumNyt } from '@/components/useForumNyt';

type Props = {
  erModerator: boolean;
  indlogget: boolean;
  aabneRapporter?: number;
  forumNyt?: boolean;
};

// 8-12: lille kobberprik ved "Forum", når der er noget ulæst (ingen tal).
function NytPrik({ titel }: { titel: string }) {
  return (
    <span
      role="img"
      aria-label={titel}
      title={titel}
      className="ml-1 inline-block h-2 w-2 rounded-full bg-kobber-600 align-middle"
    />
  );
}

// Lille kobber-tal-badge til "kræver opmærksomhed" (åbne forum-rapporter).
function Badge({ antal }: { antal: number }) {
  if (antal <= 0) return null;
  return (
    <span className="ml-1 inline-flex min-w-[1.05rem] items-center justify-center rounded-full bg-kobber-600 px-1 text-[10px] font-bold leading-4 text-white">
      {antal > 9 ? '9+' : antal}
    </span>
  );
}

type NavNoegle = 'forum' | 'feedback' | 'events' | 'ota' | 'links' | 'om';

const LINKS: { href: string; noegle: NavNoegle }[] = [
  { href: '/forum', noegle: 'forum' },
  { href: '/feedback', noegle: 'feedback' },
  { href: '/events', noegle: 'events' },
  { href: '/software', noegle: 'ota' },
  { href: '/links', noegle: 'links' },
  { href: '/om', noegle: 'om' },
];

export default function Nav({ erModerator, indlogget, aabneRapporter = 0, forumNyt = false }: Props) {
  const t = useOrdbog();
  const nyt = useForumNyt(forumNyt, indlogget);
  const [open, setOpen] = useState(false);
  const luk = () => setOpen(false);
  // P44: den fulde menu fylder mere end headeren har plads til på tablet/smal
  // laptop (og for staben, med Værkstedet, også på almindelig desktop). Under
  // brudpunktet bruges burger-menuen. Literal-strenge, så Tailwind ser dem.
  const vis = erModerator ? 'xl:flex' : 'lg:flex';
  const skjul = erModerator ? 'xl:hidden' : 'lg:hidden';

  return (
    <>
      {/* Desktop-nav */}
      <nav className={`hidden items-center gap-1 text-sm ${vis} [&_a]:whitespace-nowrap [&_button]:whitespace-nowrap`}>
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="rounded-lg px-2.5 py-1.5 text-grafit-600 hover:bg-grafit-100"
          >
            {t.nav[l.noegle]}
            {l.noegle === 'forum' && nyt && <NytPrik titel={t.nav.forumNyt} />}
          </Link>
        ))}
        {erModerator && (
          <Link
            href="/admin"
            className="inline-flex items-center rounded-lg px-2.5 py-1.5 font-medium text-kobber-700 hover:bg-kobber-100"
            title={aabneRapporter > 0 ? t.nav.aabneRapporter(aabneRapporter) : undefined}
          >
            🔧 {t.nav.vaerkstedet}
            <Badge antal={aabneRapporter} />
          </Link>
        )}
        {/* 10-12: lys/mørk skærm. */}
        <TemaKnap />
        {indlogget ? (
          <div className="flex items-center gap-2 pl-1">
            <Link href="/beskeder" className="rounded-lg px-2.5 py-1.5 text-grafit-600 hover:bg-grafit-100">
              ✉️ {t.nav.beskeder}
            </Link>
            <Link href="/garage" className="rounded-lg px-2.5 py-1.5 text-grafit-600 hover:bg-grafit-100">
              🚗 {t.nav.minGarage}
            </Link>
            <LogUdForm>
              <button className="btn-ghost !py-1.5 text-sm" type="submit">
                {t.nav.logUd}
              </button>
            </LogUdForm>
          </div>
        ) : (
          <Link href="/login" className="btn-primary !py-1.5 text-sm">
            {t.nav.logInd}
          </Link>
        )}
      </nav>

      {/* 10-12: lys/mørk skærm - på mobil ved siden af burgeren. */}
      <TemaKnap className={skjul} />

      {/* Mobil: burger-knap */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? t.nav.lukMenu : t.nav.aabnMenu}
        aria-expanded={open}
        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg text-grafit-700 hover:bg-grafit-100 ${skjul}`}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          {open ? (
            <>
              <path d="M5 5l10 10" />
              <path d="M15 5L5 15" />
            </>
          ) : (
            <>
              <path d="M3 6h14" />
              <path d="M3 10h14" />
              <path d="M3 14h14" />
            </>
          )}
        </svg>
      </button>

      {/* Mobil: udfoldet panel */}
      {open && (
        <div className={`absolute inset-x-0 top-full border-b border-grafit-200 bg-flade shadow-sm ${skjul}`}>
          <nav className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-3 text-sm">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={luk}
                className="rounded-lg px-3 py-2.5 text-grafit-700 hover:bg-grafit-100"
              >
                {t.nav[l.noegle]}
                {l.noegle === 'forum' && nyt && <NytPrik titel={t.nav.forumNyt} />}
              </Link>
            ))}
            {erModerator && (
              <Link
                href="/admin"
                onClick={luk}
                className="inline-flex items-center rounded-lg px-3 py-2.5 font-medium text-kobber-700 hover:bg-kobber-100"
              >
                🔧 {t.nav.vaerkstedet}
                <Badge antal={aabneRapporter} />
              </Link>
            )}
            <div className="mt-1 border-t border-grafit-100 pt-2">
              {indlogget ? (
                <div className="flex flex-col gap-1">
                  <Link
                    href="/beskeder"
                    onClick={luk}
                    className="rounded-lg px-3 py-2.5 text-grafit-700 hover:bg-grafit-100"
                  >
                    ✉️ {t.nav.beskeder}
                  </Link>
                  <Link
                    href="/garage"
                    onClick={luk}
                    className="rounded-lg px-3 py-2.5 text-grafit-700 hover:bg-grafit-100"
                  >
                    🚗 {t.nav.minGarage}
                  </Link>
                  <LogUdForm>
                    <button
                      type="submit"
                      className="w-full rounded-lg px-3 py-2.5 text-left text-grafit-700 hover:bg-grafit-100"
                    >
                      {t.nav.logUd}
                    </button>
                  </LogUdForm>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={luk}
                  className="block rounded-lg bg-kobber-500 px-3 py-2.5 text-center font-semibold text-white hover:bg-kobber-600"
                >
                  {t.nav.logInd}
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
