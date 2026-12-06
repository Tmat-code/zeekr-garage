// P93e: det enheden husker i browseren (localStorage) om push. Klient-kode.
//
// - "push ønsket": sættes, når man slår notifikationer til i Min garage, og
//   fjernes KUN, når man slår dem fra dér (eller forlader garagen). Værdien er
//   kontoens interne id, så push kun starter igen af sig selv for SAMME konto
//   (Torben 6-12: en anden konto på en delt iPad/computer får det ikke).
//   Log ud rører det ikke - push holder pause og starter igen ved log ind.
// - "bjælke skjult": tidspunktet for "Ikke nu" på bjælken om at bruge det
//   samme sted hver gang (vises igen efter 30 dage).
// Alt er best-effort: kan browseren ikke gemme (privat tilstand o.l.), sker
// der bare ingenting. Står i /privatliv under Cookies.

const OENSKET = 'zg-push-oensket';
const SKJULT = 'zg-push-bjaelke-skjult';

export function saetOensket(uid: string): void {
  try {
    localStorage.setItem(OENSKET, uid);
  } catch {
    /* ingen lagring - intet at gøre */
  }
}

export function glemOensket(): void {
  try {
    localStorage.removeItem(OENSKET);
  } catch {
    /* ingen lagring */
  }
}

export function erOensket(uid: string): boolean {
  try {
    return localStorage.getItem(OENSKET) === uid;
  } catch {
    return false;
  }
}

export function bjaelkeSkjultFra(): number | null {
  try {
    const v = Number(localStorage.getItem(SKJULT));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

export function skjulBjaelke(nu = Date.now()): void {
  try {
    localStorage.setItem(SKJULT, String(nu));
  } catch {
    /* ingen lagring - bjælken kommer igen ved næste side */
  }
}
