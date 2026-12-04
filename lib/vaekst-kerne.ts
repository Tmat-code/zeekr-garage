// P76: vækst-tælleren på forsiden ("Garagen vokser"). Ren logik (ingen DB),
// så den kan testes (`scripts/p76-test.mjs`). Data hentes i lib/vaekst.ts.
//
// Regler (afklaret med Torben 4-12):
//  - Kun samlede tal, ingen navne.
//  - Tæller kun BEKRÆFTEDE konti (jf. P75) - alle slags (også staben og
//    testkontoen). Konti der har forladt garagen (P54: anonym-...@slettet.invalid)
//    tæller ikke.
//  - "Nye" = bekræftet de sidste 7 dage (dansk dato, i dag medregnet).
//    0 nye = linjen skjules (siden viser kun det samlede tal).
//  - Kurven = samlet antal ved udgangen af hver af de sidste 30 danske dage
//    (bekræftelses-datoen tæller). Går derfor aldrig ned, undtagen hvis nogen
//    forlader garagen (så forsvinder de også bagud i kurven).

export const VAEKST_DAGE = 30;
export const VAEKST_NYE_DAGE = 7;

export type VaekstKonto = { email?: string | null; email_confirmed_at?: string | null };

export type Vaekst = {
  ialt: number;
  nye: number; // bekræftet de sidste 7 dage
  kurve: number[]; // VAEKST_DAGE tal, ældste først, sidste = i dag
};

// ISO-tidsstempel -> 'YYYY-MM-DD' i dansk tid.
export function dkDato(iso: string | Date): string {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Europe/Copenhagen' });
}

function minusDage(dato: string, n: number): string {
  const d = new Date(dato + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

export function taeller(k: VaekstKonto): boolean {
  if (!k.email_confirmed_at) return false;
  const mail = (k.email ?? '').toLowerCase();
  if (mail.endsWith('@slettet.invalid')) return false;
  return true;
}

export function beregnVaekst(konti: VaekstKonto[], nu: Date = new Date()): Vaekst {
  const idag = dkDato(nu);
  const datoer = konti.filter(taeller).map((k) => dkDato(k.email_confirmed_at as string));
  const nyeFra = minusDage(idag, VAEKST_NYE_DAGE - 1);
  const kurve: number[] = [];
  for (let i = VAEKST_DAGE - 1; i >= 0; i--) {
    const dag = minusDage(idag, i);
    kurve.push(datoer.filter((d) => d <= dag).length);
  }
  return {
    ialt: datoer.length,
    nye: datoer.filter((d) => d >= nyeFra).length,
    kurve,
  };
}

// SVG-sti til kurven i en boks på bredde x hoejde. Bund = 0 (ærlig skala),
// top = største tal + lidt luft. Giver { linje, flade } (flade = lukket under linjen).
export function kurveSti(kurve: number[], bredde = 260, hoejde = 64): { linje: string; flade: string } {
  if (kurve.length === 0) return { linje: '', flade: '' };
  const maks = Math.max(1, ...kurve) * 1.08;
  const trin = kurve.length > 1 ? bredde / (kurve.length - 1) : 0;
  const pkt = kurve.map((v, i) => {
    const x = Math.round(i * trin * 10) / 10;
    const y = Math.round((hoejde - (v / maks) * hoejde) * 10) / 10;
    return `${x} ${y}`;
  });
  const linje = 'M' + pkt.join(' L');
  return { linje, flade: `${linje} L${bredde} ${hoejde} L0 ${hoejde} Z` };
}
