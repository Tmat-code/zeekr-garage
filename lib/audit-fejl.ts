// P48: audit-fladens fejltekster. superadmin_revert (P32) raiser ASCII-tekster
// ("Raekken findes ikke laengere ..."); her bliver de til rigtig dansk, og vi
// markerer om fejlen er ENDELIG (knappen giver ingen mening at klikke igen) eller
// midlertidig (ukendt fejl/netværk - lad knappen stå, så man kan prøve igen).
// Audit er superadmin-kun og bevidst dansk (U6-undtagelse) - derfor tekster,
// ikke ordbogs-nøgler. Ren fil (ingen Next/Supabase), så p48-testen kan køre den.

export type AuditSvar<T> = { ok: true; data: T } | { ok: false; besked: string; endelig: boolean };

// RPC-tekst (præcis som i SQL'en) -> visningstekst.
export const AUDIT_FEJL: Record<string, string> = {
  'Kun superadmin.': 'Kun superadmin.',
  'Haendelsen findes ikke.': 'Hændelsen findes ikke.',
  'Kun felt-aendringer kan fortrydes. Oprettelse, sletning, anonymisering og sanktioner fortrydes ikke her.':
    'Kun feltændringer kan fortrydes. Oprettelse, sletning, anonymisering og sanktioner fortrydes ikke her.',
  'Haendelsen mangler raekke-id og kan ikke fortrydes.':
    'Hændelsen mangler række-id og kan ikke fortrydes.',
  'Aendringen omfatter felter der ikke kan fortrydes - goer det manuelt.':
    'Ændringen omfatter felter, der ikke kan fortrydes - gør det manuelt.',
  'Raekken findes ikke laengere - kan ikke fortrydes.': 'Rækken findes ikke længere - kan ikke fortrydes.',
  'Raekken er aendret siden - fortryd manuelt.': 'Rækken er ændret siden - fortryd manuelt.',
  'Ingen aendring at fortryde.': 'Ingen ændring at fortryde.',
};

export const AUDIT_UKENDT_FORTRYD = 'Kunne ikke fortryde ændringen. Prøv igen om lidt.';
export const AUDIT_UKENDT_HENT = 'Kunne ikke hente audit-loggen. Prøv igen om lidt.';

// PostgREST kan pakke beskeden ind (fx med "ERROR: " foran); vi matcher på
// den kendte tekst et sted i beskeden.
export function auditFejl(raa: string | null | undefined): { besked: string; endelig: boolean } {
  const s = (raa ?? '').trim();
  for (const [rpc, tekst] of Object.entries(AUDIT_FEJL)) {
    if (s.includes(rpc)) return { besked: tekst, endelig: true };
  }
  return { besked: AUDIT_UKENDT_FORTRYD, endelig: false };
}

// Fortryd-knappen vises kun når RPC'en siger, at ændringen kan fortrydes, OG
// rækken ikke vides at være væk (null = ikke tjekket / gammel RPC uden feltet).
export function visFortryd(h: { kanFortrydes: boolean; raekkeFindes: boolean | null }): boolean {
  return h.kanFortrydes && h.raekkeFindes !== false;
}
