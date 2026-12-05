// P90: linjen under en ubekræftet konto i Værkstedet -> Brugere (kun admin).
// Rene funktioner (ingen import), så de kan testes med scripts/p90-test.mjs.

// Skal matche P75b (video-arbejderens UBEKRAEFTET_DAGE, standard 7).
export const SLET_EFTER_DAGE = 7;

const TZ = 'Europe/Copenhagen';
const DAG_MS = 86400000;

// ISO-tidsstempel -> 'YYYY-MM-DD' i dansk tid.
function dkDato(ms: number): string {
  return new Date(ms).toLocaleDateString('en-CA', { timeZone: TZ });
}

function dageMellem(fra: string, til: string): number {
  return Math.round((Date.parse(til + 'T12:00:00Z') - Date.parse(fra + 'T12:00:00Z')) / DAG_MS);
}

// Antal danske kalenderdage til den automatiske sletning (oprettet + 7 døgn).
// 0 = i dag (også hvis fristen er overskredet og oprydningen ikke har kørt endnu).
export function dageTilSletning(oprettetIso: string, nu: Date = new Date(), dage = SLET_EFTER_DAGE): number {
  const frist = Date.parse(oprettetIso) + dage * DAG_MS;
  if (!Number.isFinite(frist)) return 0;
  return Math.max(0, dageMellem(dkDato(nu.getTime()), dkDato(frist)));
}

// "4. dec." / "4 dec." / "4 Dec" / "4. des." i dansk tid.
export function kortDato(iso: string, locale: string): string {
  return new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'short', timeZone: TZ });
}
