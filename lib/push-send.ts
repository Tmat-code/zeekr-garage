// P93b: afsendelse af Web Push (server-only).
//
// Nøglerne ligger i Coolify (env): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY og
// VAPID_SUBJECT (mailto:kontakt@zeekr-garage.dk). Den offentlige nøgle gives
// til browseren via Min garage-siden; den private forlader aldrig serveren.
// Apples og Googles push-tjenester er gratis - ingen ekstern tjeneste her.
import webpush from 'web-push';

// P93c: `antal` = ulæste under klokken -> prikken/tallet på hjemmeskærms-ikonet.
export type PushBesked = { titel: string; tekst: string; url: string; sprog?: string; tag?: string; antal?: number };
export type PushAbonnement = { endpoint: string; p256dh: string; auth: string };
export type PushResultat = 'sendt' | 'udloebet' | 'fejl';

export function vapidOffentlig(): string | null {
  const k = process.env.VAPID_PUBLIC_KEY?.trim();
  return k ? k : null;
}

let sat = false;
function saetNoegler(): boolean {
  if (sat) return true;
  const pub = process.env.VAPID_PUBLIC_KEY?.trim();
  const priv = process.env.VAPID_PRIVATE_KEY?.trim();
  const subj = process.env.VAPID_SUBJECT?.trim() || 'mailto:kontakt@zeekr-garage.dk';
  if (!pub || !priv) return false;
  webpush.setVapidDetails(subj, pub, priv);
  sat = true;
  return true;
}

// 404/410 = enheden findes ikke længere hos Apple/Google -> skal ryddes.
export async function sendPush(a: PushAbonnement, b: PushBesked): Promise<PushResultat> {
  if (!saetNoegler()) return 'fejl';
  try {
    await webpush.sendNotification(
      { endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } },
      JSON.stringify(b),
      { TTL: 60 * 60, urgency: 'high', timeout: 10_000 },
    );
    return 'sendt';
  } catch (e) {
    const status = (e as { statusCode?: number })?.statusCode;
    if (status === 404 || status === 410) return 'udloebet';
    console.error('[P93b push] afsendelse fejlede', status ?? '', String((e as Error)?.message ?? e).slice(0, 200));
    return 'fejl';
  }
}
