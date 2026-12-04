// UI-i18n: ordbøgerne samlet (da/sv/en + nb). Rene moduler (ingen Next/node), så både
// server og klient kan slå op. Server: brug `hentOrdbog()` fra ./server.
// Klient: brug `useOrdbog()` fra ./klient.

import { da, type Ordbog } from './da';
import { sv } from './sv';
import { en } from './en';
import { nb } from './nb';
import type { UiSprog } from './sprog';

export type { Ordbog } from './da';
export * from './sprog';

// P77 N2: nb = den norske ordbog (lib/i18n/nb.ts). Kan ikke nås, mens
// NORSK_SLAAET_TIL = false (N4 slår den til).
export const ORDBOGER: Record<UiSprog, Ordbog> = { da, sv, en, nb };

export function ordbog(sprog: UiSprog): Ordbog {
  return ORDBOGER[sprog] ?? da;
}
