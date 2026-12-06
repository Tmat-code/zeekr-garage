// P93e: push starter selv igen efter log ind på samme enhed. Klient-kode.
//
// Log ud sletter kun enhedens række på serveren (så en logget-ud telefon ikke
// får beskeder) - browserens tilmelding og "push ønsket" bliver. Når samme
// konto er logget ind igen, kobler vi enheden på igen her: ingen spørgsmål,
// fordi tilladelsen allerede er givet. Kører fra hver side (PushVedLogin) og
// fra kortet i Min garage. Fejler noget, sker der ingenting - kortet viser så
// "Slået fra", og man kan slå til igen med kontakten.
import { supabaseBrowser } from '@/lib/supabase/client';
import { erOensket } from '@/lib/push-oensket';
import { base64UrlTilBytes, enhedsKode, findEnhed, grundTilstand, harNoegle } from '@/lib/push-enhed';

export type Genoptag = 'til' | 'intet';

export function denneEnhed() {
  const nav = navigator as Navigator & { standalone?: boolean };
  const fraHjem =
    (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches) ||
    nav.standalone === true;
  return findEnhed(navigator.userAgent, { touchPunkter: navigator.maxTouchPoints, fraHjem });
}

export async function genoptagPush(uid: string, vapidNoegle: string, sprog: string): Promise<Genoptag> {
  try {
    if (!erOensket(uid)) return 'intet';
    const e = denneEnhed();
    const understoettet = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    const tilladelse = 'Notification' in window ? Notification.permission : null;
    if (grundTilstand(e, { understoettet, tilladelse }) !== null || tilladelse !== 'granted') return 'intet';

    const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    await navigator.serviceWorker.ready;
    const noegle = base64UrlTilBytes(vapidNoegle);
    let sub = await reg.pushManager.getSubscription();
    if (sub && !harNoegle(sub, noegle)) {
      await sub.unsubscribe().catch(() => false);
      sub = null;
    }
    // Normalt findes tilmeldingen stadig (log ud rører den ikke). Mangler den,
    // prøver vi at lave en ny - det kan nogle browsere afvise uden et tryk.
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: noegle });

    const sb = supabaseBrowser();
    const { data: findes } = await sb.from('push_abonnementer').select('id').eq('endpoint', sub.endpoint).maybeSingle();
    if (findes) return 'til';
    const j = sub.toJSON();
    const { data, error } = await sb.rpc('push_gem_abonnement', {
      p_endpoint: sub.endpoint,
      p_p256dh: j.keys?.p256dh ?? '',
      p_auth: j.keys?.auth ?? '',
      p_sprog: sprog,
      p_enhed: enhedsKode(e),
    });
    return !error && data === true ? 'til' : 'intet';
  } catch {
    return 'intet';
  }
}
