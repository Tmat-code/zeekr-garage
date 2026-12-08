// P63: Værkstedets tre lister ud fra ota_svar_oversigt(). Ren funktion (testes
// i scripts/p63-test.mjs).
//
// For hver (melding, model) ses KUN på den nyeste version, der står på OTA-siden
// og er svaret på (live-fund 1-12: en selvskrevet version med få svar må ikke
// skubbe en rigtig OTA med flere svar ud af listerne). Selvskrevne versioner
// tæller først med, når Torben lægger dem ind:
//  - "Mange melder rettet": mindst 3 rettet OG flere rettet end stadig der
//  - "Stadig der": ellers, mindst 2 stadig der
//  - "Versioner ejere har meldt": versioner ejerne har skrevet, som ikke står
//    på OTA-siden for modellen (samlet pr. model + version)
// Tærskler afklaret med Torben 1-12.

import { sammenlignNoegle } from '@/lib/ota-version';

export const TAERSKEL_RETTET = 3;
export const TAERSKEL_STADIG = 2;

export type OtaSvarRaekke = {
  issueId: string;
  titel: string;
  modelId: string;
  modelNavn: string;
  noegle: string;
  visning: string;
  stadig: number;
  rettet: number;
  lagtInd: boolean;
};

export type OtaListePost = {
  issueId: string;
  titel: string;
  modelNavn: string;
  visning: string;
  stadig: number;
  rettet: number;
};

export type OtaUkendtVersion = {
  modelId: string;
  noegle: string;
  modelNavn: string;
  visning: string;
  svar: number;
  meldinger: number;
};

export type OtaSvarLister = {
  mangeRettet: OtaListePost[];
  stadigDer: OtaListePost[];
  ikkeLagtInd: OtaUkendtVersion[];
};

export function bygOtaSvarLister(raekker: OtaSvarRaekke[]): OtaSvarLister {
  const nyeste = new Map<string, OtaSvarRaekke>();
  for (const r of raekker) {
    if (!r.lagtInd) continue;
    const k = `${r.issueId}|${r.modelId}`;
    const f = nyeste.get(k);
    if (!f || sammenlignNoegle(r.noegle, f.noegle) < 0) nyeste.set(k, r);
  }

  const mangeRettet: OtaListePost[] = [];
  const stadigDer: OtaListePost[] = [];
  for (const r of Array.from(nyeste.values())) {
    const post: OtaListePost = {
      issueId: r.issueId,
      titel: r.titel,
      modelNavn: r.modelNavn,
      visning: r.visning,
      stadig: r.stadig,
      rettet: r.rettet,
    };
    if (r.rettet >= TAERSKEL_RETTET && r.rettet > r.stadig) mangeRettet.push(post);
    else if (r.stadig >= TAERSKEL_STADIG) stadigDer.push(post);
  }
  mangeRettet.sort((a, b) => b.rettet - a.rettet || a.titel.localeCompare(b.titel));
  stadigDer.sort((a, b) => b.stadig - a.stadig || a.titel.localeCompare(b.titel));

  const ukendt = new Map<string, OtaUkendtVersion & { ider: Set<string> }>();
  for (const r of raekker) {
    if (r.lagtInd) continue;
    const k = `${r.modelId}|${r.noegle}`;
    const u = ukendt.get(k) ?? {
      modelId: r.modelId,
      modelNavn: r.modelNavn,
      visning: r.visning,
      noegle: r.noegle,
      svar: 0,
      meldinger: 0,
      ider: new Set<string>(),
    };
    u.svar += r.stadig + r.rettet;
    u.ider.add(r.issueId);
    u.meldinger = u.ider.size;
    ukendt.set(k, u);
  }
  const ikkeLagtInd = Array.from(ukendt.values())
    .sort((a, b) => a.modelNavn.localeCompare(b.modelNavn) || sammenlignNoegle(a.noegle, b.noegle))
    .map(({ modelId, noegle, modelNavn, visning, svar, meldinger }) => ({
      modelId,
      noegle,
      modelNavn,
      visning,
      svar,
      meldinger,
    }));

  return { mangeRettet, stadigDer, ikkeLagtInd };
}

export function antalIOtaLister(l: OtaSvarLister): number {
  return l.mangeRettet.length + l.stadigDer.length + l.ikkeLagtInd.length;
}

// --- 8-12 (Torben): Feedback-tallet viser kun NYE punkter siden sidst ---
// Hvert punkt på de tre lister får en fast nøgle. Har man åbnet Feedback-siden,
// gemmes nøglerne som set (pr. bruger, tabellen vaerksted_ota_set), og tallet
// tæller kun punkter, man ikke har set. Flere svar på et punkt, der allerede
// står der, ændrer ikke nøglen -> tallet kommer ikke igen (Torben: nej).
// En ny OTA-version giver nye nøgler -> tallet kommer igen.
export function otaListeNoegler(l: OtaSvarLister): string[] {
  return [
    ...l.mangeRettet.map((p) => `rettet|${p.issueId}|${p.modelNavn}|${p.visning}`),
    ...l.stadigDer.map((p) => `stadig|${p.issueId}|${p.modelNavn}|${p.visning}`),
    ...l.ikkeLagtInd.map((u) => `ukendt|${u.modelId}|${u.noegle}`),
  ];
}

export function antalNyeIOtaLister(l: OtaSvarLister, set: ReadonlySet<string>): number {
  return otaListeNoegler(l).filter((k) => !set.has(k)).length;
}
