// P94c: "Zeekr siger rettet, ejerne siger nej". Ren kerne (kun ota-version
// importeres; bruges af rapporten, Værkstedet og scripts/p94c-test.mjs).
//
// Valgt af Torben 6-12 (P94, den nemme løsning):
//  - Torben kobler selv en note-linje i en OTA til en meldt fejl (P94b,
//    tabellen issue_ota_naevnt).
//  - Ejernes svar er P63's "Stadig der / Rettet for mig" (issue_ota_svar) på
//    PRÆCIS den koblede version (samme P63-nøgle) og på OTA'ens modeller.
//  - Rapporten får én linje pr. koblet fejl, KUN når mindst 3 ejer-svar og
//    flere "stadig der" end "rettet":
//      da "Zeekr siger rettet i OS 3.0.3 - ejerne siger nej (7 af 9)"
//      sv "Zeekr säger åtgärdat i OS 3.0.3 - ägarna säger nej (7 av 9)"
//      en "Zeekr says fixed in OS 3.0.3 - owners say not fixed (7 of 9)"
//  - Værkstedet viser alle koblinger: "ejerne siger nej", "for få svar endnu"
//    (under 3 svar) og "ejerne siger ikke nej".
//  - P94 ændrer ALDRIG status på en melding. Ingen klokke, ingen mail.

import { sammenlignNoegle } from '@/lib/ota-version';

export const TAERSKEL_ZEEKR_NEJ = 3;

export type ZeekrNejKobling = {
  issueId: string;
  updateId: string;
  version: string; // OTA-sidens skrivemåde, fx "OS 3.0.3"
  noegle: string | null; // P63-nøglen, fx "3.0.3"
  modelIds: string[]; // OTA'ens modeller
  linjeNr: number;
  linjeTekst: string; // den danske note-linje (kopi fra koblingen)
};

export type ZeekrNejSvar = {
  issueId: string;
  modelId: string;
  noegle: string;
  stadig: number;
  rettet: number;
};

export type ZeekrNejUdfald = 'nej' | 'faa' | 'ikkeNej';

export type ZeekrNejPost = ZeekrNejKobling & {
  stadig: number;
  rettet: number;
  svar: number;
  udfald: ZeekrNejUdfald;
};

export function udfald(stadig: number, rettet: number): ZeekrNejUdfald {
  if (stadig + rettet < TAERSKEL_ZEEKR_NEJ) return 'faa';
  return stadig > rettet ? 'nej' : 'ikkeNej';
}

// Tæl ejernes svar for hver kobling: samme melding, samme version (nøgle) og
// en af OTA'ens modeller.
export function bygZeekrNej(koblinger: ZeekrNejKobling[], svar: ZeekrNejSvar[]): ZeekrNejPost[] {
  return koblinger.map((k) => {
    let stadig = 0;
    let rettet = 0;
    if (k.noegle) {
      for (const s of svar) {
        if (s.issueId !== k.issueId || s.noegle !== k.noegle || !k.modelIds.includes(s.modelId)) continue;
        stadig += s.stadig;
        rettet += s.rettet;
      }
    }
    return { ...k, stadig, rettet, svar: stadig + rettet, udfald: udfald(stadig, rettet) };
  });
}

// Rapporten: kun "ejerne siger nej", pr. melding, nyeste version først.
export function zeekrNejTilRapport(poster: ZeekrNejPost[]): Record<string, { visning: string; stadig: number; svar: number }[]> {
  const ud: Record<string, { visning: string; stadig: number; svar: number; noegle: string }[]> = {};
  for (const p of poster) {
    if (p.udfald !== 'nej') continue;
    (ud[p.issueId] ??= []).push({ visning: p.version, stadig: p.stadig, svar: p.svar, noegle: p.noegle ?? '' });
  }
  const res: Record<string, { visning: string; stadig: number; svar: number }[]> = {};
  for (const id of Object.keys(ud)) {
    res[id] = ud[id]
      .sort((a, b) => sammenlignNoegle(a.noegle, b.noegle))
      .map(({ visning, stadig, svar }) => ({ visning, stadig, svar }));
  }
  return res;
}

// Værkstedets rækkefølge: "nej" (flest stadig der først), så "for få svar"
// (flest svar først), så "ikke nej".
const ORDEN: Record<ZeekrNejUdfald, number> = { nej: 0, faa: 1, ikkeNej: 2 };
export function sorterZeekrNej(poster: ZeekrNejPost[]): ZeekrNejPost[] {
  return [...poster].sort(
    (a, b) =>
      ORDEN[a.udfald] - ORDEN[b.udfald] ||
      (a.udfald === 'nej' ? b.stadig - a.stadig : b.svar - a.svar) ||
      a.version.localeCompare(b.version) ||
      a.issueId.localeCompare(b.issueId),
  );
}

export type ZeekrNejSprog = 'da' | 'sv' | 'en';
const TEKST: Record<ZeekrNejSprog, (v: string, stadig: number, svar: number) => string> = {
  da: (v, s, n) => `Zeekr siger rettet i ${v} - ejerne siger nej (${s} af ${n})`,
  sv: (v, s, n) => `Zeekr säger åtgärdat i ${v} - ägarna säger nej (${s} av ${n})`,
  en: (v, s, n) => `Zeekr says fixed in ${v} - owners say not fixed (${s} of ${n})`,
};

export function zeekrNejTekst(visning: string, stadig: number, svar: number, sprog: ZeekrNejSprog): string {
  return TEKST[sprog](visning, stadig, svar);
}
