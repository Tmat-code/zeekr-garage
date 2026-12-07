// P101: det enheden husker i browseren (localStorage) om boksen
// "Få garagen på hjemmeskærmen", og Chromes installations-tilbud.
// Klient-kode. Står i /privatliv under Cookies.
//
// - "boks lukket": sættes, når man trykker × på boksen - gælder for altid på
//   enheden (Torben 7-12). Best-effort: kan browseren ikke gemme (privat
//   tilstand o.l.), kommer boksen bare igen ved næste besøg.
// - Chromes beforeinstallprompt fanges FØR React er klar og uanset hvilken side
//   man lander på (modulet indlæses fra layoutet via InstallerLytter), og
//   gemmes her, så boksen på forsiden/Min garage kan bruge den senere.

const LUKKET = 'zg-hjem-boks-lukket';

export function boksErLukket(): boolean {
  try {
    return localStorage.getItem(LUKKET) === '1';
  } catch {
    return false;
  }
}

export function lukBoks(): void {
  try {
    localStorage.setItem(LUKKET, '1');
  } catch {
    /* ingen lagring - boksen kommer igen ved næste side */
  }
}

// --- Chromes installations-tilbud (Android) ---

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
