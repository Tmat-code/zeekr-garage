// P73: mailen "Nyt svar i din tråd" på modtagerens sprog (da/sv/en, P77 N3: + nb).
//
// Ren modul (kun type-imports), så scripts/p73-test.mjs kan teste den. Hvem der
// får mail, og hvornår, afgør databasen (p73_svar_mail_klar) - her bygges kun
// selve mailen. Trådens titel, svarerens navn og starten af svaret er indhold
// og står som skrevet (escapet, ikke oversat). Udseende = mockuppen Torben
// godkendte 4-12 (samme ramme som bekræft-konto-mailen, kobber-knap).

import type { Ordbog } from '@/lib/i18n';
import { escapeHtml, MAIL_SPROG } from '@/lib/event-mail';
import { fjernFed } from '@/lib/forum-format';

export type SvarMailTekster = Ordbog['svarMail'];

export const UDDRAG_TEGN = 200;

// Starten af svaret: én linje, højst ~200 tegn, klippet ved et ord + "...".
// Tomt svar (kun billede/video) -> [Billede]/[Video] på modtagerens sprog.
export function uddrag(
  tekst: string | null | undefined,
  harBillede: boolean,
  harVideo: boolean,
  t: Pick<SvarMailTekster, 'billede' | 'video'>,
): string {
  const ren = fjernFed(String(tekst ?? '')).replace(/\s+/g, ' ').trim();
  if (!ren) {
    if (harVideo) return t.video;
    if (harBillede) return t.billede;
    return '';
  }
  if (ren.length <= UDDRAG_TEGN) return ren;
  const klip = ren.slice(0, UDDRAG_TEGN);
  const mellemrum = klip.lastIndexOf(' ');
  return (mellemrum > UDDRAG_TEGN * 0.6 ? klip.slice(0, mellemrum) : klip).replace(/[\s.,;:!?-]+$/, '') + '...';
}

export function bygSvarMail(
  t: SvarMailTekster,
  a: {
    navn: string | null;
    titel: string;
    tekst: string | null;
    harBillede: boolean;
    harVideo: boolean;
    link: string; // fuld adresse til svaret (#post-<id>)
    afmeldLink: string; // fuld adresse til "Slå disse mails fra"
    garageLink: string; // fuld adresse til Min garage
    sprog: string;
  },
): { emne: string; html: string } {
  const navn = a.navn && a.navn.trim() ? a.navn.trim() : t.enEjer;
  const titel = escapeHtml(a.titel);
  const start = escapeHtml(uddrag(a.tekst, a.harBillede, a.harVideo, t));
  const link = escapeHtml(a.link);
  const afmeld = escapeHtml(a.afmeldLink);
  const garage = escapeHtml(a.garageLink);
  const lang = (MAIL_SPROG as readonly string[]).includes(a.sprog) ? a.sprog : 'da';
  const citat = start
    ? `\n      <div style="margin:0 0 20px;background:#fafaf9;border:1px solid #e7e5e4;border-radius:10px;padding:14px 16px;color:#44403c;font-size:15px;">${start}</div>` // i18n-ok
    : '';
  return {
    emne: t.emne(a.titel),
    html: /* i18n-ok */ `<!doctype html>
<html lang="${lang}">
  <body style="margin:0;padding:24px;background:#f5f5f4;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1f2937;line-height:1.55;">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e7e5e4;border-radius:14px;padding:28px;">
      <p style="margin:0 0 14px;font-size:12px;font-weight:700;letter-spacing:0.12em;color:#b45309;">ZEEKR GARAGE</p>
      <h2 style="margin:0 0 12px;font-size:20px;">${escapeHtml(t.titel)}</h2>
      <p style="margin:0 0 14px;">${escapeHtml(t.harSvaretI(navn))} <strong>"${titel}"</strong>:</p>${citat}
      <p style="margin:0 0 22px;">
        <a href="${link}" style="display:inline-block;background:#b45309;color:#ffffff;text-decoration:none;padding:11px 20px;border-radius:9px;font-weight:600;">${escapeHtml(t.knap)}</a>
      </p>
      <p style="margin:0 0 22px;color:#57534e;font-size:13px;">${escapeHtml(t.note)}</p>
      <div style="border-top:1px solid #e7e5e4;padding-top:14px;color:#78716c;font-size:12px;">${escapeHtml(t.hvorfor)}<br><a href="${afmeld}" style="color:#78716c;">${escapeHtml(t.slaaFra)}</a> · <a href="${garage}" style="color:#78716c;">${escapeHtml(t.indstillinger)}</a></div>
    </div>
  </body>
</html>`,
  };
}

// Tokenet i "Slå fra"-linket er en uuid - alt andet afvises før databasen.
export function erAfmeldToken(t: unknown): t is string {
  return typeof t === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t);
}
