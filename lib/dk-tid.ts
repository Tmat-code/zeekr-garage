// P62: dansk tid <-> UTC for planlagte forside-beskeder.
// Serveren kører UTC, og et <input type="datetime-local"> giver "YYYY-MM-DDTHH:MM"
// uden tidszone. Vi tolker det ALTID som dansk tid (Europe/Copenhagen, med
// sommer-/vintertid), uanset hvor browseren eller serveren står.

const TZ = 'Europe/Copenhagen';

// Minutter dansk tid ligger foran UTC på et givet tidspunkt (60 eller 120).
function dkOffsetMin(utcMs: number): number {
  const dele = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(new Date(utcMs));
  const v = (t: string) => Number(dele.find((d) => d.type === t)?.value);
  const somUtc = Date.UTC(v('year'), v('month') - 1, v('day'), v('hour'), v('minute'));
  return Math.round((somUtc - Math.floor(utcMs / 60000) * 60000) / 60000);
}

// "2026-12-15T20:00" (dansk tid) -> ISO i UTC. null hvis ugyldig.
// Et klokkeslæt der ikke findes (sommertid springer 02.00 -> 03.00) rykkes frem.
export function dkInputTilIso(s: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec((s ?? '').trim());
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) return null;
  const somUtc = Date.UTC(y, mo - 1, d, h, mi);
  if (new Date(somUtc).getUTCDate() !== d) return null; // fx 31-02
  let utc = somUtc - dkOffsetMin(somUtc) * 60000;
  utc = somUtc - dkOffsetMin(utc) * 60000; // ret ved sommer-/vintertidsskift
  return new Date(utc).toISOString();
}

// ISO -> "YYYY-MM-DDTHH:MM" i dansk tid (til at forudfylde et datetime-local).
export function isoTilDkInput(iso: string): string {
  const ms = new Date(iso).getTime();
  const lokal = new Date(ms + dkOffsetMin(ms) * 60000);
  return lokal.toISOString().slice(0, 16);
}

// ISO -> "15. dec. 2026 kl. 20.00" (dansk tid).
export function visDkTid(iso: string): string {
  const d = new Date(iso);
  const dato = new Intl.DateTimeFormat('da-DK', {
    timeZone: TZ,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
  const tid = new Intl.DateTimeFormat('da-DK', {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(d);
  return `${dato} kl. ${tid.replace(':', '.')}`;
}
