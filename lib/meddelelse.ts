// P98: meddelelser fra admin - ren logik (ingen DB/Next), så den kan testes
// (`scripts/p98-test.mjs`). Datoer er hele dage i dansk tid, "til og med".

export const MEDDELELSE_KATEGORI = 'nyt-fra-admin';

export type MeddelelseInput = { fra: string; til: string; proeve: boolean };

const DATO = /^\d{4}-\d{2}-\d{2}$/;

// Dagens dato i dansk tid som YYYY-MM-DD.
export function dkIdag(nu: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Copenhagen',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(nu);
}

function gyldigDato(s: string): boolean {
  if (!DATO.test(s)) return false;
  const d = new Date(`${s}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

// Gyldig periode: to rigtige datoer, til og med >= fra.
export function gyldigPeriode(fra: string, til: string): boolean {
  return gyldigDato(fra) && gyldigDato(til) && til >= fra;
}

// 2026-12-10 -> 10.12.2026 (samme form på alle fire sprog).
export function visDato(iso: string): string {
  const m = DATO.exec(iso) ? iso.split('-') : null;
  return m ? `${Number(m[2])}.${Number(m[1])}.${m[0]}` : iso;
}

// Læg en uge til en dato (forslag til "til og med" i formularen).
export function plusDage(iso: string, dage: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dage);
  return d.toISOString().slice(0, 10);
}
