'use client';

import { useEffect } from 'react';

// P100b: måler den faste headers højde og lægger den i CSS-variablen
// --hoved-h, så tilbage-rækken kan stå fast lige under headeren (også hvis
// headeren får luft til statuslinjen fra hjemmeskærmen).
export default function HovedHoejde({ id }: { id: string }) {
  useEffect(() => {
    const el = document.getElementById(id);
    if (!el) return;
    const saet = () => document.documentElement.style.setProperty('--hoved-h', `${el.offsetHeight}px`);
    saet();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(saet);
    ro.observe(el);
    return () => ro.disconnect();
  }, [id]);
  return null;
}
