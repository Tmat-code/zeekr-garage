'use client';

// P100b: klokkens ulæste-tal delt mellem NotifBell (headeren, som ejer
// realtime-forbindelsen) og bundmenuen på telefon. Klokken bliver monteret
// (skjult under sm), så der kun er én realtime-kanal; den melder sit tal hertil,
// og bundmenuen læser det med useSyncExternalStore.
import { useSyncExternalStore } from 'react';

let tal: number | null = null;
const lyttere = new Set<() => void>();

export function saetKlokkeTal(n: number) {
  if (tal === n) return;
  tal = n;
  lyttere.forEach((l) => l());
}

function abonner(l: () => void) {
  lyttere.add(l);
  return () => {
    lyttere.delete(l);
  };
}

// start = serverens tal (SSR), indtil klokken har meldt sit eget.
export function useKlokkeTal(start: number): number {
  return useSyncExternalStore(
    abonner,
    () => tal ?? start,
    () => start,
  );
}

// 0 = intet, 1-9, ellers "9+" (samme regel som NotifBell).
export function klokkeBadge(n: number): string | null {
  if (n <= 0) return null;
  return n > 9 ? '9+' : String(n);
}
