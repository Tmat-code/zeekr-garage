'use client';

// 8-12 (Torben): prikken på "Forum". Starter med serverens svar (Header) og
// spørger igen ved hvert sideskift (layoutet tegnes ikke om ved klient-
// navigering, så en læst tråd ellers ville lade prikken stå). Ét kald pr.
// sideskift, delt mellem top- og bundmenuen.

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { harForumNyt } from '@/app/forum-nyt-actions';

let sidste: { sti: string; svar: Promise<boolean> } | null = null;

function spoerg(sti: string): Promise<boolean> {
  if (sidste && sidste.sti === sti) return sidste.svar;
  const svar = harForumNyt().catch(() => false);
  sidste = { sti, svar };
  return svar;
}

export function useForumNyt(start: boolean, indlogget: boolean): boolean {
  const sti = usePathname() ?? '/';
  const [nyt, setNyt] = useState(start);
  const [foerste, setFoerste] = useState(true);
  useEffect(() => {
    if (!indlogget) return;
    // Første visning har serverens svar - spørg først ved næste sideskift.
    if (foerste) {
      setFoerste(false);
      sidste = { sti, svar: Promise.resolve(start) };
      return;
    }
    let aktiv = true;
    spoerg(sti).then((v) => {
      if (aktiv) setNyt(v);
    });
    return () => {
      aktiv = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sti, indlogget]);
  // router.refresh() (fx når en tråd er læst eller "Markér alt som læst")
  // tegner Header om med et nyt svar fra serveren - det vinder.
  useEffect(() => {
    setNyt(start);
    sidste = { sti, svar: Promise.resolve(start) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [start]);
  return indlogget && nyt;
}
