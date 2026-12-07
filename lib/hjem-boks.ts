// P101: hvad skal del-knappen gøre, og hvilken udgave af boksen
// "Få garagen på hjemmeskærmen" skal vises? Rent modul (ingen React/Next),
// så scripts/p101-test.mjs kan teste reglerne. Komponenterne henter selv
// enheden fra browseren (denneEnhed i lib/push-genoptag.ts).

import type { EnhedInfo } from './push-enhed';

export type BoksSide = 'forside' | 'garage';
export type BoksTilstand = 'androidKnap' | 'androidTrin' | 'iphone';

// Torbens valg 7-12 (Claudes anbefalinger):
// - ingen boks fra ikonet (man er der allerede) og ingen på computer;
// - "Luk" gælder for altid på enheden;
// - Min garage: kun Android - på iPhone i Safari viser notifikations-kortet
//   allerede de samme trin længere nede på siden.
export function boksTilstand(
  e: EnhedInfo,
  a: { side: BoksSide; lukket: boolean; installeret: boolean; harPrompt: boolean; venter: boolean },
): BoksTilstand | null {
  if (a.lukket || a.installeret || e.fraHjem) return null;
  if (e.type === 'computer') return null;
  if (e.ios) return a.side === 'forside' ? 'iphone' : null;
  // Android: Chrome melder sig med beforeinstallprompt -> én knap. Uden den
  // (Samsung Internet, allerede installeret/afvist) -> trinene. Mens vi
  // venter kort på Chrome, vises intet, så boksen ikke skifter udseende.
  if (a.harPrompt) return 'androidKnap';
  return a.venter ? null : 'androidTrin';
}

// Del-knappen: telefonens egen del-menu på telefon/tablet, ellers kopiér link.
export function delMaade(e: EnhedInfo, harShare: boolean): 'share' | 'kopier' {
  return harShare && e.type !== 'computer' ? 'share' : 'kopier';
}
