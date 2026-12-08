// P101: hvad skal del-knappen gøre, og hvilken udgave af boksen
// "Få garagen på hjemmeskærmen" skal vises? Rent modul (ingen React/Next),
// så scripts/p101-test.mjs kan teste reglerne. Komponenterne henter selv
// enheden fra browseren (denneEnhed i lib/push-genoptag.ts).

import type { EnhedInfo } from './push-enhed';

export type BoksSide = 'forside' | 'garage';
export type BoksTilstand = 'androidKnap' | 'androidTrin' | 'iphone';

// Torbens valg 7-12 (Claudes anbefalinger):
// - ingen boks fra ikonet (man er der allerede) og ingen på computer;
// - "Luk" gælder for altid på enheden (P101) - ÆNDRET 8-12: Luk = "ikke nu",
//   boksen kommer igen efter 7 dage; "Vis ikke igen" = aldrig mere; har kontoen
//   åbnet garagen fra ikonet, kommer den aldrig mere (se boksSkjult nedenfor);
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

// --- 8-12 (Torben): boksen hver 7. dag, indtil man har webappen ---------------

export const PAUSE_DAGE = 7;
export const PAUSE_MS = PAUSE_DAGE * 24 * 60 * 60 * 1000;

// Det, browseren husker (localStorage): 'aldrig' = "Vis ikke igen", ellers et
// tidspunkt (ms) boksen ikke vises før. '1' er P101's gamle "for altid"-værdi -
// den læses som "lukket nu" (lageret skriver den om til et tidspunkt).
export function lokalSkjult(vaerdi: string | null, nu: number): boolean {
  if (!vaerdi) return false;
  if (vaerdi === 'aldrig' || vaerdi === '1') return true;
  const t = Number(vaerdi);
  return Number.isFinite(t) && nu < t;
}

// Det, kontoen husker (tabellen hjem_boks). null = logget ud / ingen række.
export type KontoBoks = { harWebapp: boolean; visIkkeIgen: boolean; ikkeFoer: string | null };

export function kontoSkjult(k: KontoBoks | null, nu: number): boolean {
  if (!k) return false;
  if (k.harWebapp || k.visIkkeIgen) return true;
  if (!k.ikkeFoer) return false;
  const t = Date.parse(k.ikkeFoer);
  return Number.isFinite(t) && nu < t;
}
