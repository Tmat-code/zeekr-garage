// P86: rene hjælpere til softwareversion-dropdownen i feedback-formularen
// (ingen server-kald, så de kan testes: scripts/p86-test.mjs).
import { sammenlignNoegle } from '@/lib/ota-version';
import type { MeldVersion } from '@/lib/types';

// Første dag i måneden for 12 måneder siden (dansk dato). Versioner med kun
// måned/kvartal ligger på den 1., så de falder ikke ud midt i måneden.
export function versionsGraense(nu: Date = new Date()): string {
  const dk = nu.toLocaleDateString('sv-SE', { timeZone: 'Europe/Copenhagen' }); // YYYY-MM-DD
  const [aar, md] = dk.split('-').map(Number);
  const tot = aar * 12 + (md - 1) - 12;
  return `${Math.floor(tot / 12)}-${String((tot % 12) + 1).padStart(2, '0')}-01`;
}

// Nyeste først: dato, så versionsnummer.
export function sorterMeldVersioner(liste: MeldVersion[]): MeldVersion[] {
  return [...liste].sort((a, b) =>
    a.dato !== b.dato ? (a.dato < b.dato ? 1 : -1) : sammenlignNoegle(a.noegle, b.noegle),
  );
}

// "Zeekr 7GT" -> "7GT".
export function kortModelNavn(navn: string): string {
  return navn.replace(/^Zeekr\s+/i, '');
}

// Meldingens samlede tekst (issues.software_version), så alle eksisterende
// visninger (board, melding, rapport, Værkstedet) virker uændret:
// én model -> "OS 3.0.4"; flere -> "7GT OS 3.0.4 · 7X OS 2.3" (kun dem med
// en version); ingen versioner -> null.
export function samletVersion(pr: { navn: string; visning: string | null }[]): string | null {
  const med = pr.filter((x) => x.visning);
  if (med.length === 0) return null;
  if (pr.length === 1) return med[0].visning;
  return med.map((x) => `${kortModelNavn(x.navn)} ${x.visning}`).join(' · ');
}
