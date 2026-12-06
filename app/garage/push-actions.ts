'use server';

import { supabaseServer } from '@/lib/supabase/server';
import { hentOrdbog, hentSprog } from '@/lib/i18n/server';
import { sendPush } from '@/lib/push-send';

// P93b: "Send test-besked" i Min garage. Sendes KUN til den enhed, man trykker
// på - og kun hvis enheden er tilmeldt den indloggede bruger (RLS: man kan kun
// læse sine egne abonnementer). Klikket i beskeden åbner Min garage.
// Fejl returneres som nøgler og slås op i ordbogen hos klienten.
export type TestPushFejl = 'ikkeLoggetInd' | 'ikkeTilmeldt' | 'udloebet' | 'fejl';

export async function sendTestPush(endpoint: string): Promise<{ ok: true } | { ok: false; fejl: TestPushFejl }> {
  if (typeof endpoint !== 'string' || !endpoint.startsWith('https://') || endpoint.length > 1000) {
    return { ok: false, fejl: 'ikkeTilmeldt' };
  }
  const sb = supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { ok: false, fejl: 'ikkeLoggetInd' };

  const { data: ab, error } = await sb
    .from('push_abonnementer')
    .select('endpoint, p256dh, auth')
    .eq('user_id', user.id)
    .eq('endpoint', endpoint)
    .maybeSingle();
  if (error) return { ok: false, fejl: 'fejl' };
  if (!ab) return { ok: false, fejl: 'ikkeTilmeldt' };

  const [t, sprog] = await Promise.all([hentOrdbog(), hentSprog()]);
  const res = await sendPush(ab, {
    titel: t.push.testTitel,
    tekst: t.push.testTekst,
    url: '/garage',
    sprog,
    // Intet tag: en ny test-besked må aldrig stille erstatte en, der stadig ligger.
  });
  if (res === 'udloebet') {
    await sb.rpc('push_slet_abonnement', { p_endpoint: endpoint });
    return { ok: false, fejl: 'udloebet' };
  }
  if (res !== 'sendt') return { ok: false, fejl: 'fejl' };
  return { ok: true };
}
