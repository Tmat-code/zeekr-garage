'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { brugHistorik, FORRIGE_STI_NOEGLE } from '@/lib/tilbage-nav';

// 12-12: kom man fra forælderen, går ‹ tilbage i historikken (samme sted i
// listen). Ellers et almindeligt link til forælderen.
export default function TilbageLink({
  href,
  className,
  ariaLabel,
  children,
}: {
  href: string;
  className?: string;
  ariaLabel?: string;
  children: ReactNode;
}) {
  const router = useRouter();
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        let forrige: string | null = null;
        try {
          forrige = sessionStorage.getItem(FORRIGE_STI_NOEGLE);
        } catch {
          return;
        }
        if (brugHistorik(forrige, href) && window.history.length > 1) {
          e.preventDefault();
          router.back();
        }
      }}
    >
      {children}
    </Link>
  );
}
