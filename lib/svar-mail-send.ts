// P73: send "Nyt svar i din tråd"-mailen efter et forum-svar. KUN server.
//
// Databasen (p73_svar_mail_klar, service-rollen) afgør om der skal sendes, og
// markerer tråden atomisk - så 5 svar i træk giver 1 mail. Her bygges mailen
// på modtagerens sprog og sendes via Resend. Går afsendelsen galt, fjernes
// markeringen igen (p73_svar_mail_fejlet), så næste svar kan prøve.
// Best-effort: kaster ALDRIG - et svar må aldrig fejle pga. mailen.

import { supabaseService } from '@/lib/supabase/service';
import { sendMailTil } from '@/lib/email';
import { ORDBOGER, ALLE_SPROG, type UiSprog } from '@/lib/i18n';
import { bygSvarMail } from '@/lib/svar-mail';
import { SITE } from '@/lib/config';

function origin(): string {
  return (process.env.SITE_URL || `https://${SITE.domain}`).replace(/\/+$/, '');
}

export async function sendSvarMail(postId: string): Promise<void> {
  try {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return;
    const sb = supabaseService();
    const { data, error } = await sb.rpc('p73_svar_mail_klar', { p_post: postId });
    if (error) {
      console.error('[p73] klar-fejl:', error.message);
      return;
    }
    const r = Array.isArray(data) ? data[0] : null;
    if (!r?.email) return; // ingen mail denne gang (egen tråd, læst-regel, fravalg ...)

    // Test-spærre (live-test 4-12): er SVAR_MAIL_KUN_TIL sat (kommaliste af
    // mails), får KUN de adresser mail - så rigtige brugere ikke får mails, før
    // P73 er verificeret. Fjernes i Coolify, når testen er godkendt.
    const kunTil = (process.env.SVAR_MAIL_KUN_TIL || '')
      .split(',')
      .map((m) => m.trim().toLowerCase())
      .filter(Boolean);
    if (kunTil.length > 0 && !kunTil.includes(String(r.email).toLowerCase())) {
      await sb.rpc('p73_svar_mail_fejlet', { p_thread: r.thread_id, p_user: r.user_id, p_post: postId });
      console.log('[p73] test-spærre: ingen mail', { post: postId });
      return;
    }

    // P77 N3: alle sprog (også nb) - ikke erUiSprog, der afviser nb mens norsk
    // er skjult. Databasen giver kun nb, hvis brugeren selv har valgt norsk.
    const sprog: UiSprog = (ALLE_SPROG as readonly string[]).includes(r.sprog) ? r.sprog : 'da';
    const o = origin();
    const afmeldLink = `${o}/afmeld/svar-mail?t=${encodeURIComponent(r.token)}`;
    const { emne, html } = bygSvarMail(ORDBOGER[sprog].svarMail, {
      navn: r.navn ?? null,
      titel: r.titel ?? '',
      tekst: r.tekst ?? '',
      harBillede: !!r.har_billede,
      harVideo: !!r.har_video,
      link: `${o}${r.href}`,
      afmeldLink,
      garageLink: `${o}/garage`,
      sprog,
    });
    const res = await sendMailTil(r.email, emne, html, {
      // Ét-klik-afmeld i Gmail/Outlook (RFC 8058): POST til vores api-rute.
      'List-Unsubscribe': `<${o}/api/afmeld-svar-mail?t=${encodeURIComponent(r.token)}>`, // i18n-ok (header)
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    });
    if (res.info !== 'ok') {
      console.error('[p73] Resend-fejl:', res.info);
      await sb.rpc('p73_svar_mail_fejlet', { p_thread: r.thread_id, p_user: r.user_id, p_post: postId });
      return;
    }
    console.log('[p73] svar-mail sendt', { post: postId, sprog }); // ingen mail-adresse i loggen
  } catch (e: any) {
    console.error('[p73] undtagelse:', String(e?.message ?? e).slice(0, 200));
  }
}
