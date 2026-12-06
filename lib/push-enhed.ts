// P93b: hvilken enhed/browser er det, og hvilken tilstand skal push-kortet vise?
//
// Ren modul (ingen React/Next), så scripts/p93b-test.mjs kan teste den med
// forskellige user-agents. Kortet i Min garage (components/PushFelt.tsx)
// henter selv de rigtige værdier fra browseren og giver dem herind.

export type EnhedType = 'computer' | 'android' | 'iphone' | 'ipad';

export type EnhedInfo = {
  type: EnhedType;
  ios: boolean; // iPhone/iPad (alle browsere på iOS er Safari indeni)
  fraHjem: boolean; // åbnet fra hjemmeskærms-ikonet (display-mode: standalone)
  browser: string | null; // Chrome, Safari, Edge, ... (null = ukendt)
};

export type PushTilstand = 'ikkeUnderstoettet' | 'iphone' | 'blokeret' | 'fra' | 'til';

export function findEnhed(ua: string, opts: { touchPunkter?: number; platform?: string; fraHjem?: boolean } = {}): EnhedInfo {
  const iphone = /iPhone|iPod/.test(ua);
  // iPadOS 13+ siger "Macintosh" - men en Mac har ingen berøringsskærm.
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && (opts.touchPunkter ?? 0) > 1);
  const android = /Android/.test(ua);
  const type: EnhedType = iphone ? 'iphone' : ipad ? 'ipad' : android ? 'android' : 'computer';
  return { type, ios: iphone || ipad, fraHjem: !!opts.fraHjem, browser: findBrowser(ua) };
}

// Rækkefølgen betyder noget: Edge/Opera/Samsung skriver også "Chrome", og
// Chrome skriver også "Safari".
export function findBrowser(ua: string): string | null {
  if (/EdgiOS|EdgA|Edg\//.test(ua)) return 'Edge';
  if (/OPR\/|OPiOS|Opera/.test(ua)) return 'Opera';
  if (/SamsungBrowser/.test(ua)) return 'Samsung Internet'; // i18n-ok (produktnavn)
  if (/FxiOS|Firefox\//.test(ua)) return 'Firefox';
  if (/CriOS|Chrome\//.test(ua)) return 'Chrome';
  if (/Safari\//.test(ua)) return 'Safari';
  return null;
}

// Enhedslinjen i kortet, fx "Android-telefon - Chrome",
// "iPhone - åbnet fra hjemmeskærmen", "iPhone - Safari (ikke fra hjemmeskærmen)".
export function enhedsLinje(
  e: EnhedInfo,
  t: { typer: Record<EnhedType, string>; fraHjem: string; ikkeFraHjem: string; browser: string },
): string {
  const type = t.typer[e.type];
  if (e.ios && e.fraHjem) return `${type} - ${t.fraHjem}`;
  const browser = e.browser ?? t.browser;
  if (e.ios) return `${type} - ${browser} (${t.ikkeFraHjem})`;
  return `${type} - ${browser}`;
}

// Kort, sprog-neutral tekst til databasen (kolonnen enhed), fx "iphone hjemmeskaerm".
export function enhedsKode(e: EnhedInfo): string {
  if (e.ios && e.fraHjem) return `${e.type} hjemmeskaerm`;
  return `${e.type} ${e.browser ?? 'ukendt'}`;
}

// Hvilken tilstand skal kortet vise, før vi ved om enheden er tilmeldt?
// iPhone/iPad uden hjemmeskærm -> hjælpen (Safari har ingen push dér).
// null = understøttet og ikke blokeret -> spørg browseren om abonnementet.
export function grundTilstand(e: EnhedInfo, a: { understoettet: boolean; tilladelse: string | null }): PushTilstand | null {
  if (e.ios && !e.fraHjem) return 'iphone';
  if (!a.understoettet) return 'ikkeUnderstoettet';
  if (a.tilladelse === 'denied') return 'blokeret';
  return null;
}

// VAPID-nøglen (base64url) som bytes til pushManager.subscribe.
export function base64UrlTilBytes(b64: string): Uint8Array<ArrayBuffer> {
  const fyld = '='.repeat((4 - (b64.length % 4)) % 4);
  const ren = (b64 + fyld).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(ren);
  const ud = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) ud[i] = bin.charCodeAt(i);
  return ud;
}

// P93e: har browserens abonnement samme VAPID-nøgle som serveren?
// (Ukendt nøgle -> lad den være.)
export function harNoegle(sub: { options?: { applicationServerKey?: ArrayBuffer | null } }, noegle: Uint8Array): boolean {
  const k = sub.options?.applicationServerKey;
  if (!k) return true;
  const a = new Uint8Array(k);
  if (a.length !== noegle.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== noegle[i]) return false;
  return true;
}

// P93e: er enhedskoden (kolonnen enhed) en telefon/tablet?
export function erTelefonKode(kode: string | null | undefined): boolean {
  return /^(iphone|ipad|android) /.test(kode ?? '');
}

// P93e: bjælken "Du får beskeder fra garagen et andet sted". Vises kun på en
// telefon/tablet, ikke i iPhone-ikonet (det ER det rigtige sted), ikke når
// DENNE browser selv er tilmeldt, kun når brugeren har push på en anden
// telefon/tablet, og ikke når "Ikke nu" er trykket inden for 30 dage.
export const BJAELKE_PAUSE_MS = 30 * 24 * 60 * 60 * 1000;

export function skalViseBjaelke(a: {
  enhed: EnhedInfo;
  egenTilmeldt: boolean;
  andreKoder: string[];
  skjultFra: number | null;
  nu: number;
}): boolean {
  if (a.enhed.type === 'computer') return false;
  if (a.enhed.ios && a.enhed.fraHjem) return false;
  if (a.egenTilmeldt) return false;
  if (!a.andreKoder.some(erTelefonKode)) return false;
  if (a.skjultFra !== null && a.nu - a.skjultFra < BJAELKE_PAUSE_MS && a.nu >= a.skjultFra) return false;
  return true;
}
