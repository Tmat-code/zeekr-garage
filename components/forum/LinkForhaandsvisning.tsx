'use client';

// 8-12 (Torben): link-kortet vises allerede under tekstfeltet, når man har
// skrevet/indsat et link - så man ser, hvad der kommer med, FØR man trykker
// opret/svar. Hentes lidt efter, man er holdt op med at skrive.

import { useEffect, useState } from 'react';
import { useOrdbog } from '@/lib/i18n/klient';
import { foersteUrl } from '@/lib/forum-links';
import { forhaandsvisLink } from '@/app/forum/link-actions';
import LinkPreviewKort from '@/components/forum/LinkPreviewKort';
import type { ForumLinkPreview } from '@/lib/types';

const VENT_MS = 700;

export default function LinkForhaandsvisning({ tekst }: { tekst: string }) {
  const f = useOrdbog().forum;
  const url = foersteUrl(tekst);
  const [kort, setKort] = useState<ForumLinkPreview | null>(null);
  const [henter, setHenter] = useState(false);

  useEffect(() => {
    if (!url) {
      setKort(null);
      setHenter(false);
      return;
    }
    if (kort && kort.url === url) return;
    let aktiv = true;
    setHenter(true);
    const timer = setTimeout(() => {
      forhaandsvisLink(url).then(
        (k) => {
          if (!aktiv) return;
          setKort(k);
          setHenter(false);
        },
        () => {
          if (aktiv) setHenter(false);
        },
      );
    }, VENT_MS);
    return () => {
      aktiv = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  if (!url) return null;
  if (henter && !kort) return <p className="text-xs text-grafit-400">{f.linkHenter}</p>;
  if (!kort || kort.url !== url) return null;
  return (
    <div>
      <p className="text-xs text-grafit-500">{f.linkKortVises}</p>
      <LinkPreviewKort preview={kort} />
    </div>
  );
}
