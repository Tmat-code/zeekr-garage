'use client';

// P92 punkt 4: Cloudflare Turnstile (robot-tjek) i login-boksen.
// GoTrue kræver et Turnstile-token ved Opret konto, Log ind og Glemt kode, når
// GOTRUE_SECURITY_CAPTCHA_ENABLED=true. Et token kan kun bruges én gang og
// udløber efter 5 min, så LoginForm nulstiller widget'en efter hvert forsøg.
// Site-nøglen er offentlig (står i sidens HTML); den hemmelige nøgle ligger kun
// i GoTrue (Coolify). Tom site-nøgle = ingen widget (så kan funktionen slås fra
// i koden uden at noget andet ændres).

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { UiSprog as Sprog } from '@/lib/i18n/sprog';

export const TURNSTILE_SITE_KEY = '0x4AAAAAAGhnbX5fVqMO_Q5c';

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

// Turnstiles egne sprogkoder.
const SPROG: Record<Sprog, string> = { da: 'da-dk', sv: 'sv-se', en: 'en-us', nb: 'nb-no' };

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptLoft: Promise<void> | null = null;
function hentScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (scriptLoft) return scriptLoft;
  scriptLoft = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SCRIPT_URL;
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptLoft = null;
      reject(new Error('turnstile script'));
    };
    document.head.appendChild(s);
  });
  return scriptLoft;
}

export type TurnstileHandle = { nulstil: () => void };

const Turnstile = forwardRef<TurnstileHandle, { sprog: Sprog; onToken: (t: string | null) => void }>(
  function Turnstile({ sprog, onToken }, ref) {
    const boks = useRef<HTMLDivElement>(null);
    const id = useRef<string | null>(null);
    const onTokenRef = useRef(onToken);
    onTokenRef.current = onToken;

    useImperativeHandle(ref, () => ({
      nulstil() {
        onTokenRef.current(null);
        if (id.current && window.turnstile) window.turnstile.reset(id.current);
      },
    }));

    useEffect(() => {
      if (!TURNSTILE_SITE_KEY) return;
      let aflyst = false;
      hentScript()
        .then(() => {
          if (aflyst || !boks.current || !window.turnstile) return;
          id.current = window.turnstile.render(boks.current, {
            sitekey: TURNSTILE_SITE_KEY,
            language: SPROG[sprog] ?? 'auto',
            theme: 'light',
            size: 'flexible',
            appearance: 'always',
            callback: (t: string) => onTokenRef.current(t),
            'expired-callback': () => onTokenRef.current(null),
            'error-callback': () => {
              onTokenRef.current(null);
              return false; // lad Turnstile selv vise fejlen og prøve igen
            },
            'timeout-callback': () => onTokenRef.current(null),
          });
        })
        .catch(() => onTokenRef.current(null));
      return () => {
        aflyst = true;
        if (id.current && window.turnstile) window.turnstile.remove(id.current);
        id.current = null;
      };
      // Skift af sprog tegner widget'en forfra på det nye sprog.
    }, [sprog]);

    if (!TURNSTILE_SITE_KEY) return null;
    return <div ref={boks} className="min-h-[65px]" />;
  },
);

export default Turnstile;
