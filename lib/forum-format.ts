// P80 (4-12-2026): punktlister + fed skrift i forum-indlæg. REN (ingen
// node-moduler), bruges klient-side af ForumTekst og testes i
// scripts/p80-test.mjs. Kun to ting: linjer der starter med "- " er punkter,
// og **tekst** (på én linje) er fed. Ingen anden markdown, ingen HTML.

// Et punkt: "- " + noget indhold (evt. mellemrum foran stregen).
const PUNKT_RE = /^[^\S\n]*-[^\S\n]+(\S.*)$/;
// Fed: ** + indhold der hverken starter eller slutter med mellemrum + **,
// inden for én linje.
const FED_RE = /\*\*(?=\S)([^\n]*?\S)\*\*/g;

export type ForumBlok = { t: 'tekst'; s: string } | { t: 'liste'; punkter: string[] };
export type FedSegment = { fed: boolean; s: string };

export function harPunkter(tekst: string): boolean {
  return !!tekst && tekst.split('\n').some((l) => PUNKT_RE.test(l));
}

// Del teksten i tekst-blokke og lister. En tekst-blok bevarer sine linjeskift
// (vises med whitespace-pre-line); en tom linje lige før en liste beholdes som
// luft ved at give blokken et ekstra linjeskift.
export function delBlokke(tekst: string): ForumBlok[] {
  const ud: ForumBlok[] = [];
  let linjer: string[] = [];
  const lukTekst = () => {
    if (!linjer.length) return;
    let s = linjer.join('\n');
    if (linjer.every((l) => l.trim() === '')) s = linjer.map(() => ' ').join('\n');
    else if (linjer[linjer.length - 1].trim() === '') s += '\n';
    ud.push({ t: 'tekst', s });
    linjer = [];
  };
  for (const linje of (tekst ?? '').split('\n')) {
    const m = linje.match(PUNKT_RE);
    if (m) {
      lukTekst();
      const forrige = ud[ud.length - 1];
      if (forrige && forrige.t === 'liste') forrige.punkter.push(m[1]);
      else ud.push({ t: 'liste', punkter: [m[1]] });
    } else {
      linjer.push(linje);
    }
  }
  lukTekst();
  return ud;
}

export function fedSegmenter(tekst: string): FedSegment[] {
  const ud: FedSegment[] = [];
  if (!tekst) return ud;
  let sidst = 0;
  for (const m of tekst.matchAll(FED_RE)) {
    const i = m.index ?? 0;
    if (i > sidst) ud.push({ fed: false, s: tekst.slice(sidst, i) });
    ud.push({ fed: true, s: m[1] });
    sidst = i + m[0].length;
  }
  if (sidst < tekst.length) ud.push({ fed: false, s: tekst.slice(sidst) });
  return ud;
}

// Uddrag (søgning, meta-beskrivelse, svar-mail): ** fjernes, teksten står.
export function fjernFed(tekst: string): string {
  return (tekst ?? '').replace(FED_RE, '$1');
}

// --- Oversættelse (lib/forum-enheder.ts) ------------------------------------
// Et fed-par sendes til LT som to ord-tokens med mellemrum om indholdet
// ("ZQX0 Nyt i Garagen ZQX1"); tokenerne bliver til disse to markører, som
// fedTilbage gør til ** igen (og strammer mellemrummene ind).
export const FED_AAB = '\u0001';
export const FED_LUK = '\u0002';

export function fedTilTokens(tekst: string, tag: (v: string) => string): string {
  return tekst.replace(FED_RE, (_m, indhold: string) => `${tag(FED_AAB)} ${indhold} ${tag(FED_LUK)}`);
}

// Markørerne skal komme parvis i rækkefølge (åben, luk, åben, luk ...).
// Har motoren byttet om på dem, droppes fed i stykket - teksten står.
export function fedTilbage(tekst: string): string {
  if (!tekst.includes(FED_AAB) && !tekst.includes(FED_LUK)) return tekst;
  const raekke = tekst.replace(/[^\u0001\u0002]/g, '');
  const iOrden = /^(?:\u0001\u0002)*$/.test(raekke);
  if (!iOrden) return tekst.replace(/[^\S\n]*[\u0001\u0002][^\S\n]*/g, ' ').replace(/ {2,}/g, ' ');
  return tekst
    .replace(/\u0001[^\S\n]*([^\u0002]*?)[^\S\n]*\u0002/g, (_m, indhold: string) => (indhold ? `**${indhold}**` : ''));
}
