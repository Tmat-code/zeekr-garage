// 8-12 (Torben): sprog-adresser til Google (hreflang).
// Sproget vælges normalt via cookie/profil på SAMME adresse, så Google så kun
// den danske udgave. Nu findes hver offentlig side også som ?sprog=sv / nb / en,
// og hver side fortæller Google om de andre udgaver.
//  - Dansk = den bare adresse (uændret - de sider Google allerede har, beholder
//    deres canonical). Det er også x-default.
//  - sv/nb/en = adressen + ?sprog=xx (canonical = sig selv).
// Ren logik (ingen next-imports), så den kan testes. Brugerindhold (meldinger,
// tråde) står på det sprog, det er skrevet på - kun sidens rammer oversættes.
import { UI_SPROG, SPROG_PARAM, type UiSprog } from '@/lib/i18n/sprog';

export function medSprog(sti: string, sprog: UiSprog): string {
  if (sprog === 'da') return sti;
  return `${sti}${sti.includes('?') ? '&' : '?'}${SPROG_PARAM}=${sprog}`;
}

export function sprogAlternates(sti: string, aktivt: UiSprog | null): {
  canonical: string;
  languages: Record<string, string>;
} {
  const languages: Record<string, string> = {};
  for (const s of UI_SPROG) languages[s] = medSprog(sti, s);
  languages['x-default'] = sti;
  return { canonical: aktivt ? medSprog(sti, aktivt) : sti, languages };
}

// 8-12: forsidens sprog-udgaver som HTTP Link-header (se middleware.ts).
// En sprog-udgave får også canonical = sig selv; den danske forside har sin
// canonical i siden.
export function forsideSprogLink(origin: string, aktivt: UiSprog | null): string {
  const url = (s: UiSprog) => (s === 'da' ? `${origin}/` : `${origin}/?${SPROG_PARAM}=${s}`);
  const dele = UI_SPROG.map((s) => `<${url(s)}>; rel="alternate"; hreflang="${s}"`);
  dele.push(`<${origin}/>; rel="alternate"; hreflang="x-default"`);
  if (aktivt && aktivt !== 'da') dele.push(`<${url(aktivt)}>; rel="canonical"`);
  return dele.join(', ');
}
