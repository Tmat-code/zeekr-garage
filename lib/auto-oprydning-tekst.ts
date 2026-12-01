// P61: tekst til Værkstedet om den automatiske (natlige) billed-oprydning.
// Ren funktion (ingen server-kald), så den kan testes. Dansk (admin-kun, U6).
// Status-filen skrives af video-arbejderen: video-worker/billed-oprydning.mjs.

export type AutoOprydningStatus = {
  tid: string;
  dato?: string;
  udfald: 'ok' | 'stoppet' | 'fejl';
  fundet: number;
  fjernet: number;
  loft?: number;
  pr?: Record<string, number>;
  fejl?: string | null;
};

export type AutoOprydningVisning = { tekst: string; advarsel: boolean };

const TZ = 'Europe/Copenhagen';
// Kørslen sker hver nat - er der gået mere end ca. 1,5 døgn, er noget galt.
const FORAELDET_MS = 36 * 60 * 60 * 1000;

const ord = (n: number) => (n === 1 ? 'fil' : 'filer');

function tidTekst(iso: string): string {
  const d = new Date(iso);
  const dato = d.toLocaleDateString('da-DK', { timeZone: TZ, day: 'numeric', month: 'short' });
  const kl = d.toLocaleTimeString('da-DK', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
  return `${dato} kl. ${kl}`;
}

function fordeling(pr?: Record<string, number>): string {
  if (!pr) return '';
  const dele = Object.entries(pr)
    .filter(([, n]) => n > 0)
    .map(([b, n]) => `${b}: ${n}`);
  return dele.length ? ` (${dele.join(', ')})` : '';
}

export function beskrivAutoOprydning(
  s: AutoOprydningStatus | null,
  nu: number = Date.now(),
): AutoOprydningVisning {
  const start = 'Sidste automatiske oprydning: ';
  if (!s || !s.tid || Number.isNaN(new Date(s.tid).getTime())) {
    return { tekst: `${start}ikke kørt endnu. Den kører hver nat ca. kl. 04.`, advarsel: false };
  }
  let tekst: string;
  let advarsel = false;
  if (s.udfald === 'stoppet') {
    advarsel = true;
    tekst =
      `${start}${tidTekst(s.tid)} - STOPPET: fandt ${s.fundet} ${ord(s.fundet)}${fordeling(s.pr)}, ` +
      `mere end loftet på ${s.loft ?? 50}. Intet slettet. Tryk Vis antal og ryd selv, hvis det ser rigtigt ud.`;
  } else if (s.udfald === 'fejl') {
    advarsel = true;
    tekst = `${start}${tidTekst(s.tid)} - fejlede${s.fejl ? `: ${s.fejl}` : ''}. Prøver igen om en time.`;
  } else {
    tekst = `${start}${tidTekst(s.tid)} - ${s.fjernet} ${ord(s.fjernet)} fjernet${s.fjernet ? fordeling(s.pr) : ''}.`;
  }
  if (nu - new Date(s.tid).getTime() > FORAELDET_MS) {
    advarsel = true;
    tekst += ' OBS: ikke kørt i over et døgn - tjek at zeekr-video-worker kører i Coolify.';
  }
  return { tekst, advarsel };
}
