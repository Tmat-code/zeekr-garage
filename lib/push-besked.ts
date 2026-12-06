// P93c: byg push-beskeden for én klokke-notifikation (ren funktion, testes i
// scripts/p93c-test.mjs). Teksten er PRÆCIS klokkens tekst på modtagerens
// sprog (notifTekst), titlen er en kort overskrift pr. type, og klikket åbner
// samme sted som klokken (href). `antal` = ulæste under klokken -> prikken på
// hjemmeskærms-ikonet.

import { ORDBOGER, ALLE_SPROG, type UiSprog } from '@/lib/i18n';
import { notifTekst } from '@/lib/notif-tekst';
import type { PushBesked } from '@/lib/push-send';

export type KoeRaekke = {
  id: string;
  type: string;
  tekst: string;
  params: unknown;
  href: string;
  sprog: string | null;
  ulaest: number | null;
};

export function pushSprog(s: string | null | undefined): UiSprog {
  return (ALLE_SPROG as readonly string[]).includes(s ?? '') ? (s as UiSprog) : 'da';
}

// Kun stier på garagen selv (som service workeren også kræver).
export function sikkerSti(href: string | null | undefined): string {
  return typeof href === 'string' && href.startsWith('/') && !href.startsWith('//') ? href : '/notifikationer';
}

export function bygPushBesked(r: KoeRaekke): PushBesked & { antal: number } {
  const sprog = pushSprog(r.sprog);
  const o = ORDBOGER[sprog];
  const titler = o.push.titler as Record<string, string>;
  return {
    titel: titler[r.type] ?? titler.anden,
    tekst: notifTekst({ type: r.type, tekst: r.tekst, params: r.params }, o.notif.tekster),
    url: sikkerSti(r.href),
    sprog,
    antal: Math.max(0, Math.min(999, Math.floor(Number(r.ulaest) || 0))),
  };
}
