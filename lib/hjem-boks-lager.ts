// P101: det enheden husker i browseren (localStorage) om boksen
// "Få garagen på hjemmeskærmen", og Chromes installations-tilbud.
// Klient-kode. Står i /privatliv under Cookies.
//
// - "boks lukket": P101 huskede × for altid ('1'). Fra 8-12 (Torben): × =
//   "ikke nu" -> et tidspunkt 7 dage frem; "Vis ikke igen" -> 'aldrig'.
//   Den gamle '1' skrives om til "7 dage fra nu" første gang, den læses.
//   Best-effort: kan browseren ikke gemme (privat tilstand o.l.), kommer boksen
//   bare igen ved næste besøg. Er man logget ind, gemmes det også på kontoen
//   (tabellen hjem_boks), så ikonet, Safari og andre enheder er enige.
// - "webapp meldt": hvilken konto denne enhed allerede har meldt "har webapp"
//   for, så det kun sendes én gang pr. konto pr. enhed.

import { lokalSkjult, PAUSE_MS } from './hjem-boks';

const LUKKET = 'zg-hjem-boks-lukket';
const MELDT = 'zg-webapp-meldt';

export function boksErLukket(nu = Date.now()): boolean {
  try {
    let v = localStorage.getItem(LUKKET);
    if (v === '1') {
      v = String(nu + PAUSE_MS);
      localStorage.setItem(LUKKET, v);
    }
    return lokalSkjult(v, nu);
  } catch {
    return false;
  }
}

function gem(v: string) {
  try {
    localStorage.setItem(LUKKET, v);
  } catch {
    /* ingen lagring - boksen kommer igen ved næste side */
  }
}

// × : kommer igen om 7 dage. Giver tidspunktet tilbage (til kontoen).
export function pauseBoks(nu = Date.now()): number {
  const til = nu + PAUSE_MS;
  gem(String(til));
  return til;
}

// "Vis ikke igen".
export function aldrigBoks(): void {
  gem('aldrig');
}

export function webappMeldtFor(): string | null {
  try {
    return localStorage.getItem(MELDT);
  } catch {
    return null;
  }
}

export function webappMeldt(uid: string): void {
  try {
    localStorage.setItem(MELDT, uid);
  } catch {
    /* så prøver vi igen næste gang - upsert er harmløst */
  }
}

// --- Chromes installations-tilbud (Android) ---
// beforeinstallprompt fanges FØR React er klar og uanset hvilken side man
// lander på (modulet indlæses fra layoutet via InstallerLytter), og gemmes
// her, så boksen på forsiden/Min garage kan bruge den senere.

export type InstallerPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

let gemtPrompt: InstallerPrompt | null = null;
let installeret = false;
const lyttere = new Set<() => void>();

function meld() {
  lyttere.forEach((f) => f());
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (ev) => {
    ev.preventDefault(); // vi viser vores egen knap i stedet for Chromes bjælke
    gemtPrompt = ev as InstallerPrompt;
    meld();
  });
  window.addEventListener('appinstalled', () => {
    installeret = true;
    gemtPrompt = null;
    meld();
  });
}

export function hentPrompt(): InstallerPrompt | null {
  return gemtPrompt;
}

export function erInstalleret(): boolean {
  return installeret;
}

// Et tilbud kan kun bruges én gang.
export function brugtPrompt(): void {
  gemtPrompt = null;
  meld();
}

export function lyt(f: () => void): () => void {
  lyttere.add(f);
  return () => {
    lyttere.delete(f);
  };
}
