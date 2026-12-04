// UI-i18n: de tre ordbøger samlet. Rene moduler (ingen Next/node), så både
// server og klient kan slå op. Server: brug `hentOrdbog()` fra ./server.
// Klient: brug `useOrdbog()` fra ./klient.

import { da, type Ordbog } from './da';
import { sv } from './sv';
import { en } from './en';
import type { UiSprog } from './sprog';

export type { Ordbog } from './da';
export * from './sprog';

// P77 N1: nb peger midlertidigt på den engelske ordbog (samme tekst som en
// norsk browser ser i dag). Kan ikke nås, mens NORSK_SLAAET_TIL = false.
// N2 erstatter den med lib/i18n/nb.ts.
export const ORDBOGER: Record<UiSprog, Ordbog> = { da, sv, en, nb: en };

export function ordbog(sprog: UiSprog): Ordbog {
  return ORDBOGER[sprog] ?? da;
}
