// P94b: ren, testbar kerne for koblingen mellem en note-linje i en OTA og en
// meldt fejl. Ingen app-imports (bruges af både Værkstedet og meldingen og af
// scripts/p94b-test.mjs).
//
// Koblingen gemmer linjens nummer OG en kopi af linjens tekst. Rettes noten
// bagefter, findes linjen igen på teksten; er teksten væk, vises kopien.

// Find linjen i den nuværende note: samme nummer med samme tekst, ellers
// samme tekst et andet sted, ellers -1 (linjen er rettet eller slettet).
export function findLinje(punkter: string[], linjeNr: number, linjeTekst: string): number {
  const i = linjeNr - 1;
  if (i >= 0 && i < punkter.length && punkter[i] === linjeTekst) return i;
  return punkter.indexOf(linjeTekst);
}

// Den linje, mærket viser: den oversatte, når den findes og linjen kan
// genfindes, ellers den danske kopi.
export function maerkeLinje(
  punkter: string[],
  oversatte: string[] | undefined,
  linjeNr: number,
  linjeTekst: string,
): { tekst: string; dansk: boolean } {
  const i = findLinje(punkter, linjeNr, linjeTekst);
  if (i >= 0 && oversatte && oversatte.length === punkter.length && oversatte[i]?.trim()) {
    return { tekst: oversatte[i], dansk: false };
  }
  return { tekst: linjeTekst, dansk: true };
}

export type OtaMaerke = {
  id: string;
  updateId: string;
  version: string; // OTA-sidens skrivemåde, fx "OS 3.0.3"
  noegle: string | null; // P63-nøglen, fx "3.0.3"
  releasedAt: string;
  modelIds: string[]; // OTA'ens modeller, som også er meldingens
  linje: string;
  linjeDansk: boolean;
};

// Mærker for en model i svar-boksen, nyeste OTA først.
export function maerkerForModeller(maerker: OtaMaerke[], modelIds: string[]): OtaMaerke[] {
  return maerker
    .filter((m) => m.modelIds.some((id) => modelIds.includes(id)))
    .sort((a, b) => (a.releasedAt !== b.releasedAt ? (a.releasedAt < b.releasedAt ? 1 : -1) : 0));
}

// Versionen der skal stå forvalgt i P63-vælgeren for en model: den nyeste
// koblede OTA på modellen, som står i vælgeren. null = brug P63's standard.
export function forvalgtNoegle(
  maerker: OtaMaerke[],
  modelId: string,
  valgbare: string[],
): string | null {
  for (const m of maerkerForModeller(maerker, [modelId])) {
    if (m.noegle && valgbare.includes(m.noegle)) return m.noegle;
  }
  return null;
}

// Værkstedet: fordel koblingerne på note-linjerne. Koblinger hvis linje ikke
// længere findes i noten, samles i `aendrede`.
export type KoblingRaekke = { id: string; linjeNr: number; linjeTekst: string };
export function fordelPaaLinjer<T extends KoblingRaekke>(
  punkter: string[],
  koblinger: T[],
): { pr: T[][]; aendrede: T[] } {
  const pr: T[][] = punkter.map(() => []);
  const aendrede: T[] = [];
  for (const k of koblinger) {
    const i = findLinje(punkter, k.linjeNr, k.linjeTekst);
    if (i >= 0) pr[i].push(k);
    else aendrede.push(k);
  }
  return { pr, aendrede };
}
