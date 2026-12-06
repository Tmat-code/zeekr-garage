// P63b: rapport-linjen "efter OTA". Ren funktion (testes i scripts/p63b-test.mjs).
//
// Afklaret med Torben 1-12:
//  - Kun versioner fra OTA-siden (som Værkstedets lister) - RPC'en
//    rapport_ota_svar giver kun dem.
//  - Kun den NYESTE version pr. model, ejerne har svaret på.
//  - Modelnavnet står altid i parentes, fordi versionerne er pr. model.
//  - da: "Efter OS 3.0.5 (7GT): stadig til stede hos 5, rettet hos 2"
//    sv: "Efter OS 3.0.5 (7GT): kvarstår hos 5, åtgärdat hos 2"
//    en: "After OS 3.0.5 (7GT): still present for 5, fixed for 2"

import { sammenlignNoegle } from '@/lib/ota-version';
import type { RapportSprog } from '@/lib/rapport-i18n';
import { zeekrNejTekst } from '@/lib/zeekr-nej-kerne';

export type OtaRapportRaekke = {
  issueId: string;
  modelId: string;
  modelNavn: string;
  noegle: string;
  visning: string;
  stadig: number;
  rettet: number;
};

export type OtaEfterLinje = {
  art?: undefined;
  model: string;
  visning: string;
  stadig: number;
  rettet: number;
};

// P94c: "Zeekr siger rettet i OS 3.0.3 - ejerne siger nej (7 af 9)" - kun når
// mindst 3 ejer-svar på den koblede version og flere "stadig der" end "rettet"
// (afgøres i lib/zeekr-nej-kerne.ts).
export type ZeekrNejLinje = {
  art: 'zeekrNej';
  visning: string;
  stadig: number;
  svar: number;
};

export type OtaRapportLinje = OtaEfterLinje | ZeekrNejLinje;

// "Zeekr 7GT" -> "7GT" (kort i parentesen; modelnavnet står fuldt i "Model:").
export function kortModelNavn(navn: string): string {
  const kort = navn.replace(/^\s*zeekr\s+/i, '').trim();
  return kort || navn.trim();
}

// Pr. melding: én linje pr. model med den nyeste version. Sorteret efter model.
export function vaelgNyesteOtaLinjer(raekker: OtaRapportRaekke[]): Record<string, OtaEfterLinje[]> {
  const nyeste = new Map<string, OtaRapportRaekke>();
  for (const r of raekker) {
    if (r.stadig + r.rettet <= 0) continue;
    const k = `${r.issueId}|${r.modelId}`;
    const f = nyeste.get(k);
    if (!f || sammenlignNoegle(r.noegle, f.noegle) < 0) nyeste.set(k, r);
  }
  const ud: Record<string, OtaEfterLinje[]> = {};
  for (const r of Array.from(nyeste.values())) {
    (ud[r.issueId] ??= []).push({
      model: kortModelNavn(r.modelNavn),
      visning: r.visning,
      stadig: r.stadig,
      rettet: r.rettet,
    });
  }
  for (const id of Object.keys(ud)) ud[id].sort((a, b) => a.model.localeCompare(b.model));
  return ud;
}

const TEKST: Record<RapportSprog, (l: OtaEfterLinje) => string> = {
  da: (l) => `Efter ${l.visning} (${l.model}): stadig til stede hos ${l.stadig}, rettet hos ${l.rettet}`,
  sv: (l) => `Efter ${l.visning} (${l.model}): kvarstår hos ${l.stadig}, åtgärdat hos ${l.rettet}`,
  en: (l) => `After ${l.visning} (${l.model}): still present for ${l.stadig}, fixed for ${l.rettet}`,
};

export function otaLinjeTekst(l: OtaRapportLinje, sprog: RapportSprog): string {
  if (l.art === 'zeekrNej') return zeekrNejTekst(l.visning, l.stadig, l.svar, sprog);
  return TEKST[sprog](l);
}

// P94c: læg "Zeekr siger rettet ..."-linjerne efter P63b-linjerne pr. melding.
export function medZeekrNejLinjer(
  efter: Record<string, OtaRapportLinje[]>,
  nej: Record<string, { visning: string; stadig: number; svar: number }[]>,
): Record<string, OtaRapportLinje[]> {
  const ud: Record<string, OtaRapportLinje[]> = { ...efter };
  for (const id of Object.keys(nej)) {
    ud[id] = [...(ud[id] ?? []), ...nej[id].map((n) => ({ art: 'zeekrNej' as const, ...n }))];
  }
  return ud;
}

export function erZeekrNej(l: OtaRapportLinje): l is ZeekrNejLinje {
  return l.art === 'zeekrNej';
}

export function otaLinjerTekst(linjer: OtaRapportLinje[] | undefined, sprog: RapportSprog): string[] {
  return (linjer ?? []).map((l) => otaLinjeTekst(l, sprog));
}
