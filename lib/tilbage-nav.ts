// 12-12 (Torben): smartere tilbage på telefonen. Rene regler (ingen React/Next),
// så de kan testes for sig.

export const FORRIGE_STI_NOEGLE = 'zg_forrige_sti';

function stiDel(url: string): string {
  const i = url.search(/[?#]/);
  const s = i === -1 ? url : url.slice(0, i);
  return s.length > 1 && s.endsWith('/') ? s.slice(0, -1) : s || '/';
}

// ‹-rækken bruger browserens "tilbage" (samme sted i listen, samme scroll),
// når siden man kom fra er netop den side, rækken peger på (samme sti - fx
// /forum/7gt eller /forum/7gt?emne=lys tæller begge for /forum/7gt?emne=lys).
// Ellers (kom udefra, fra en notifikation, søgning, forsiden...) er det et
// almindeligt link til forælderen, som før.
export function brugHistorik(forrige: string | null | undefined, href: string): boolean {
  if (!forrige || !href.startsWith('/')) return false;
  return stiDel(forrige) === stiDel(href);
}

// Tryk på den fane i bundmenuen, man allerede står på: er man på fanens
// forside, ruller siden blot til toppen (som i iOS-apps). Står man dybere
// (fx i en tråd under Forum), er det et almindeligt link til fanens forside.
export function erFanensForside(sti: string, fanensHref: string): boolean {
  return stiDel(sti) === stiDel(fanensHref);
}
