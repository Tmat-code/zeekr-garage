'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useOrdbog } from '@/lib/i18n/klient';
import { useForumNyt } from '@/components/useForumNyt';
import { klokkeBadge, useKlokkeTal } from '@/lib/klokke-tal';
import { erFanensForside } from '@/lib/tilbage-nav';

// P100b (forslag C): fast bundmenu på telefon (under sm = 640 px), både i
// Safari og fra hjemmeskærms-ikonet. Indlogget: Forside / Forum / Feedback /
// Notifikationer (klokkens live-tal) / Min garage. Logget ud: Forside / Forum /
// Feedback / Log ind. Skjules, mens et tekstfelt har fokus (tastaturet er
// oppe). Under knapperne: iPhones hjem-streg (safe-area). Computer: skjult.
// 12-12: tryk på fanen, man står på -> til toppen; står man dybere under
// fanen (fx i en tråd under Forum) -> fanens forside.

type Punkt = 'forside' | 'forum' | 'feedback' | 'notif' | 'garage' | 'login';

function aktivt(sti: string): Punkt | null {
  if (sti === '/') return 'forside';
  if (sti === '/forum' || sti.startsWith('/forum/')) return 'forum';
  if (sti === '/feedback' || sti.startsWith('/melding/') || sti === '/meld') return 'feedback';
  if (sti === '/notifikationer') return 'notif';
  if (sti === '/garage' || sti.startsWith('/garage/')) return 'garage';
  if (sti === '/login') return 'login';
  return null;
}

// Felter, der åbner telefonens tastatur (ikke flueben, knapper, filvælger).
function erTekstfelt(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  if (el instanceof HTMLTextAreaElement) return !el.readOnly;
  if (el instanceof HTMLInputElement) {
    const ikkeTekst = ['checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'range', 'color', 'image', 'hidden'];
    return !ikkeTekst.includes(el.type) && !el.readOnly;
  }
  return false;
}

function Ikon({ hvad }: { hvad: Punkt }) {
  const faelles = {
    width: 22,
    height: 22,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (hvad) {
    case 'forside':
      return (
        <svg {...faelles}>
          <path d="M3 11l9-7 9 7" />
          <path d="M5 10v10h14V10" />
        </svg>
      );
    case 'forum':
      return (
        <svg {...faelles}>
          <path d="M4 5h16v11H9l-5 4z" />
        </svg>
      );
    case 'feedback':
      return (
        <svg {...faelles}>
          <path d="M5 21V4h11l-1 4h4v8H8" />
        </svg>
      );
    case 'notif':
      return (
        <svg {...faelles}>
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      );
    case 'garage':
      return (
        <svg {...faelles}>
          <path d="M3 10l9-6 9 6v10H3z" />
          <path d="M7 20v-6h10v6" />
        </svg>
      );
    case 'login':
      return (
        <svg {...faelles}>
          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
          <path d="M10 17l5-5-5-5" />
          <path d="M15 12H3" />
        </svg>
      );
  }
}

export default function BundMenu({
  indlogget,
  startUlaest,
  forumNyt = false,
}: {
  indlogget: boolean;
  startUlaest: number;
  forumNyt?: boolean;
}) {
  const t = useOrdbog();
  const nyt = useForumNyt(forumNyt, indlogget);
  const sti = usePathname() ?? '/';
  const ulaest = useKlokkeTal(startUlaest);
  const [tastatur, setTastatur] = useState(false);

  useEffect(() => {
    const ind = (e: FocusEvent) => {
      if (erTekstfelt(e.target)) setTastatur(true);
    };
    // Vent et øjeblik: flytter fokus fra ét felt til det næste, skal menuen
    // ikke blinke frem imellem.
    let timer: ReturnType<typeof setTimeout> | null = null;
    const ud = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setTastatur(erTekstfelt(document.activeElement)), 120);
    };
    document.addEventListener('focusin', ind);
    document.addEventListener('focusout', ud);
    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener('focusin', ind);
      document.removeEventListener('focusout', ud);
    };
  }, []);

  // Skifter man side, er tastaturet væk.
  useEffect(() => {
    setTastatur(erTekstfelt(document.activeElement));
  }, [sti]);

  const her = aktivt(sti);
  const badge = klokkeBadge(ulaest);

  const punkter: { id: Punkt; href: string; tekst: string; aria?: string }[] = [
    { id: 'forside', href: '/', tekst: t.nav.forside },
    { id: 'forum', href: '/forum', tekst: t.nav.forum, aria: nyt ? `${t.nav.forum} - ${t.nav.forumNyt}` : undefined },
    { id: 'feedback', href: '/feedback', tekst: t.nav.feedback },
    ...(indlogget
      ? [
          { id: 'notif' as const, href: '/notifikationer', tekst: t.notif.notifikationer, aria: t.notif.klokkeAria(ulaest) },
          { id: 'garage' as const, href: '/garage', tekst: t.nav.minGarage },
        ]
      : [{ id: 'login' as const, href: '/login', tekst: t.nav.logInd }]),
  ];

  return (
    <nav
      aria-label={t.nav.bundmenuAria}
      className={`bundmenu fixed inset-x-0 bottom-0 z-40 border-t border-grafit-200 bg-flade sm:hidden ${
        tastatur ? 'hidden' : ''
      }`}
    >
      <ul className="mx-auto flex max-w-lg px-1">
        {punkter.map((p) => {
          const aktiv = her === p.id;
          return (
            <li key={p.id} className="min-w-0 flex-1">
              <Link
                href={p.href}
                aria-label={p.aria}
                aria-current={aktiv ? 'page' : undefined}
                onClick={(e) => {
                  // 12-12: står man allerede på fanens forside, rul til toppen.
                  if (erFanensForside(sti, p.href)) {
                    e.preventDefault();
                    const glat = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                    window.scrollTo({ top: 0, behavior: glat ? 'smooth' : 'auto' });
                  }
                }}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-[3px] px-0.5 pt-1.5 text-[10px] leading-tight ${
                  aktiv ? 'font-bold text-kobber-700' : 'font-medium text-grafit-500 hover:text-grafit-800'
                }`}
              >
                <span className="relative inline-flex">
                  <Ikon hvad={p.id} />
                  {/* 8-12: kobberprik på Forum, når der er noget ulæst. */}
                  {p.id === 'forum' && nyt && (
                    <span className="absolute -right-[3px] -top-[2px] h-[10px] w-[10px] rounded-full border-2 border-flade bg-kobber-600" aria-hidden />
                  )}
                  {p.id === 'notif' && badge && (
                    <span className="absolute -top-[5px] left-[13px] inline-flex h-[17px] min-w-[17px] items-center justify-center rounded-full border-2 border-flade bg-kobber-600 px-1 text-[10px] font-bold leading-none text-white">
                      {badge}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate">{p.tekst}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
