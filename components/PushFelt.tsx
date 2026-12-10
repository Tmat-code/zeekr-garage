'use client';

import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { useOrdbog, useSprog } from '@/lib/i18n/klient';
import {
  base64UrlTilBytes,
  enhedsKode,
  enhedsLinje,
  grundTilstand,
  harNoegle,
  type EnhedInfo,
  type PushTilstand,
} from '@/lib/push-enhed';
import { denneEnhed, genoptagPush } from '@/lib/push-genoptag';
import { glemOensket, saetOensket } from '@/lib/push-oensket';
import { sendTestPush } from '@/app/garage/push-actions';
import Kontakt from '@/components/Kontakt';

// P93b: "Notifikationer på telefonen" i Min garage - design A (Torben 6-12):
// én kontakt for DENNE enhed, test-knap når den er slået til, hjælp til
// iPhone kun når garagen ikke er åbnet fra hjemmeskærmen, og en forklaring
// når notifikationer er blokeret. Service workeren (public/sw.js) registreres
// her - ikke globalt - og kan kun vise beskeder og åbne et link.

type Vis = 'indlaeser' | PushTilstand;
type Besked = { slags: 'ok' | 'fejl'; tekst: string } | null;

async function registrering(): Promise<ServiceWorkerRegistration> {
  const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  await navigator.serviceWorker.ready;
  return reg;
}

// P96b: iListe = linje i Min garages indstillingsliste (forslag D): titel +
// "Denne enhed: ..." + Slået til/fra + kontakten i én række; alt andet
// (spørger-noten, ikon-noten, test-knap, beskeder, iPhone-trin, blokeret/ikke
// understøttet, foden) står under kontakten som før.
export default function PushFelt({
  vapidNoegle,
  userId,
  iListe = false,
}: {
  vapidNoegle: string;
  userId: string;
  iListe?: boolean;
}) {
  const ord = useOrdbog();
  const t = ord.push;
  const sprog = useSprog();
  const [enhed, setEnhed] = useState<EnhedInfo | null>(null);
  const [vis, setVis] = useState<Vis>('indlaeser');
  const [arbejder, setArbejder] = useState(false);
  const [sender, setSender] = useState(false);
  const [besked, setBesked] = useState<Besked>(null);

  useEffect(() => {
    let aktiv = true;
    (async () => {
      const e = denneEnhed();
      const understoettet = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
      const tilladelse = 'Notification' in window ? Notification.permission : null;
      setEnhed(e);
      const g = grundTilstand(e, { understoettet, tilladelse });
      if (g) {
        setVis(g);
        return;
      }
      try {
        // P93e: efter log ind kobles enheden selv på igen (samme konto).
        if ((await genoptagPush(userId, vapidNoegle, sprog)) === 'til') {
          if (aktiv) setVis('til');
          return;
        }
        const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
        const sub = await reg.pushManager.getSubscription();
        if (!sub || tilladelse !== 'granted') {
          if (aktiv) setVis('fra');
          return;
        }
        // Tilmeldt i browseren - men er det til DENNE bruger? (RLS: kun egne rækker.)
        const { data } = await supabaseBrowser()
          .from('push_abonnementer')
          .select('id')
          .eq('endpoint', sub.endpoint)
          .maybeSingle();
        // P93e: tilmeldt før P93e -> husk "push ønsket" fra nu af.
        if (data) saetOensket(userId);
        if (aktiv) setVis(data ? 'til' : 'fra');
      } catch {
        if (aktiv) setVis('fra');
      }
    })();
    return () => {
      aktiv = false;
    };
  }, []);

  async function slaaTil() {
    if (!enhed) return;
    setBesked(null);
    setArbejder(true);
    try {
      // Først - mens vi stadig er i brugerens tryk (kræves på iPhone).
      const tilladelse = await Notification.requestPermission();
      if (tilladelse === 'denied') {
        setVis('blokeret');
        return;
      }
      if (tilladelse !== 'granted') {
        setBesked({ slags: 'fejl', tekst: t.ikkeTilladt });
        return;
      }
      const noegle = base64UrlTilBytes(vapidNoegle);
      const reg = await registrering();
      let sub = await reg.pushManager.getSubscription();
      if (sub && !harNoegle(sub, noegle)) {
        await sub.unsubscribe().catch(() => {});
        sub = null;
      }
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: noegle });
      const j = sub.toJSON();
      const { data, error } = await supabaseBrowser().rpc('push_gem_abonnement', {
        p_endpoint: sub.endpoint,
        p_p256dh: j.keys?.p256dh ?? '',
        p_auth: j.keys?.auth ?? '',
        p_sprog: sprog,
        p_enhed: enhedsKode(enhed),
      });
      if (error || data !== true) {
        await sub.unsubscribe().catch(() => {});
        setBesked({ slags: 'fejl', tekst: t.fejlTil });
        return;
      }
      saetOensket(userId);
      setVis('til');
    } catch {
      setBesked({ slags: 'fejl', tekst: t.fejlTil });
    } finally {
      setArbejder(false);
    }
  }

  async function slaaFra() {
    setBesked(null);
    setArbejder(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration('/');
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        const { error } = await supabaseBrowser().rpc('push_slet_abonnement', { p_endpoint: sub.endpoint });
        if (error) {
          setBesked({ slags: 'fejl', tekst: t.fejlFra });
          return;
        }
        await sub.unsubscribe().catch(() => {});
      }
      // P93e: kun her glemmes "push ønsket".
      glemOensket();
      setVis('fra');
    } catch {
      setBesked({ slags: 'fejl', tekst: t.fejlFra });
    } finally {
      setArbejder(false);
    }
  }

  async function test() {
    setBesked(null);
    setSender(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration('/');
      const sub = await reg?.pushManager.getSubscription();
      if (!sub) {
        setVis('fra');
        setBesked({ slags: 'fejl', tekst: t.udloebet });
        return;
      }
      const r = await sendTestPush(sub.endpoint);
      if (r.ok) setBesked({ slags: 'ok', tekst: t.testSendt });
      else if (r.fejl === 'udloebet' || r.fejl === 'ikkeTilmeldt') {
        await sub.unsubscribe().catch(() => {});
        setVis('fra');
        setBesked({ slags: 'fejl', tekst: t.udloebet });
      } else setBesked({ slags: 'fejl', tekst: t.fejlTest });
    } catch {
      setBesked({ slags: 'fejl', tekst: t.fejlTest });
    } finally {
      setSender(false);
    }
  }

  const erTil = vis === 'til';
  const laast = vis !== 'til' && vis !== 'fra';
  const computer = enhed?.type === 'computer';
  const info = enhed ? enhedsLinje(enhed, t) : ' ';

  return (
    <div className={iListe ? 'flex flex-col gap-3' : 'kort mt-6 flex flex-col gap-3.5 p-6'}>
      {iListe ? (
        <div className="flex min-h-[44px] items-center gap-2.5">
          <div className="min-w-0 flex-1">
            <span id="push-titel" className="block text-[15px] font-semibold text-grafit-900">
              {t.titel}
            </span>
            <span className="mt-0.5 block text-[13px] leading-snug text-grafit-600">
              {enhed ? `${t.enhed}: ${info}` : '\u00a0'}
            </span>
          </div>
          <span className={`flex-none text-[13px] font-semibold ${erTil ? 'text-kobber-700' : 'text-grafit-500'}`}>
            {erTil ? t.slaaetTil : t.slaaetFra}
          </span>
          <Kontakt
            til={erTil}
            laast={laast}
            arbejder={arbejder}
            disabled={laast || arbejder}
            label={t.kontaktAria}
            onClick={() => (erTil ? slaaFra() : slaaTil())}
          />
        </div>
      ) : (
      <>
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 flex-none items-center justify-center rounded-lg bg-kobber-50 text-kobber-600">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
            <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
          </svg>
        </span>
        <h2 className="m-0 text-[15px] font-bold text-grafit-800">{t.titel}</h2>
      </div>
      <p className="text-sm leading-snug text-grafit-600">{t.intro}</p>

      <div className="flex items-center gap-2.5 rounded-[10px] border border-grafit-100 bg-grafit-50 py-2 pl-3.5 pr-2">
        <span className="flex-none text-grafit-500">
          {computer ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="2" y="4" width="20" height="13" rx="2" />
              <path d="M8 21h8M12 17v4" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="7" y="2" width="10" height="20" rx="2" />
              <path d="M11 18h2" />
            </svg>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-semibold text-grafit-900">{t.enhed}</div>
          <div className="text-xs text-grafit-500">{info}</div>
        </div>
        <span
          className={`flex-none rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            erTil ? 'bg-kobber-100 text-kobber-700' : 'bg-grafit-100 text-grafit-700'
          }`}
        >
          {erTil ? t.slaaetTil : t.slaaetFra}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={erTil}
          aria-label={t.kontaktAria}
          disabled={laast || arbejder}
          onClick={() => (erTil ? slaaFra() : slaaTil())}
          className="relative h-11 w-[60px] flex-none cursor-pointer border-0 bg-transparent p-0 disabled:cursor-not-allowed"
        >
          <span
            className={`absolute left-1 top-2 h-7 w-[52px] rounded-full transition-colors ${
              erTil ? 'bg-kobber-600' : laast ? 'bg-grafit-200' : 'bg-grafit-400'
            } ${arbejder ? 'opacity-60' : ''}`}
          />
          <span
            className={`absolute left-[7px] top-[11px] h-[22px] w-[22px] rounded-full bg-flade shadow transition-transform ${
              erTil ? 'translate-x-6' : 'translate-x-0'
            }`}
          />
        </button>
      </div>
      </>
      )}

      {vis === 'fra' && <p className="text-xs leading-snug text-grafit-500">{t.spoerger}</p>}

      {/* P93e: iPhone/iPad fra ikonet - ét sted der siger, at ikonet og Safari er hver sit login. */}
      {enhed?.ios && enhed.fraHjem && (erTil || vis === 'fra') && (
        <p className="rounded-[10px] border border-kobber-200 bg-kobber-50 px-3.5 py-2.5 text-[13px] leading-snug text-grafit-700">
          {t.ikonNote}
        </p>
      )}

      {erTil && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={test}
            disabled={sender}
            className="min-h-[44px] rounded-lg border border-grafit-200 bg-flade px-4 text-sm font-semibold text-grafit-700 hover:bg-grafit-50 disabled:opacity-60"
          >
            {sender ? t.sender : t.knapTest}
          </button>
        </div>
      )}

      {besked && (
        <p className={`flex items-center gap-1.5 text-[13px] ${besked.slags === 'ok' ? 'text-grafit-700' : 'text-kobber-700'}`} role="status">
          {besked.slags === 'ok' && (
            <span className="text-kobber-600">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </span>
          )}
          {besked.tekst}
        </p>
      )}

      {vis === 'iphone' && (
        <div className="flex flex-col gap-2.5 rounded-[10px] border border-kobber-200 bg-kobber-50 px-4 py-3.5">
          <div className="text-sm font-bold text-kobber-900">{t.iphoneTitel}</div>
          {/* Torben 7-12 (P101): Safari-linjen ("Nemmest i Safari", Torben 7-12 15.11 - Chrome på iPhone kan også) står FØR trinene, som i hjemmeskærms-boksen. */}
          <p className="text-sm font-semibold leading-snug text-grafit-800">{ord.hjemBoks.iphoneIntro}</p>
          <ol className="flex flex-col gap-2.5">
            {t.iphoneTrin.map((trin, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="flex h-[22px] w-[22px] flex-none items-center justify-center rounded-full bg-kobber-600 text-xs font-bold text-white">
                  {i + 1}
                </span>
                <span className="text-sm leading-snug text-grafit-700">{trin}</span>
              </li>
            ))}
          </ol>
          <p className="text-sm leading-snug text-grafit-700">{t.iphoneLogin}</p>
          <p className="text-xs leading-snug text-grafit-500">{t.iphoneNote}</p>
        </div>
      )}

      {(vis === 'blokeret' || vis === 'ikkeUnderstoettet') && (
        <div className="flex items-start gap-2.5 rounded-[10px] border border-grafit-300 bg-grafit-50 px-4 py-3.5">
          <span className="mt-px flex-none text-kobber-700">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v4M12 16h.01" />
            </svg>
          </span>
          <div className="flex flex-col gap-1">
            <div className="text-sm font-bold text-grafit-800">
              {vis === 'blokeret' ? t.blokTitel : t.ikkeUnderstoettetTitel}
            </div>
            <p className="text-sm leading-snug text-grafit-600">
              {vis === 'blokeret' ? t.blokTekst : t.ikkeUnderstoettetTekst}
            </p>
          </div>
        </div>
      )}

      <p className="border-t border-grafit-100 pt-3 text-xs leading-snug text-grafit-500">{t.fod}</p>
    </div>
  );
}
