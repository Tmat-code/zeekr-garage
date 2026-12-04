// P83: /fra-bugherrer/<id> sender en besøgende fra det lukkede bugherrer.dk videre til
// samme melding her på garagen. <id> er bugherrers eget melding-id, som garagen gemmer i
// issues.legacy_bugherrer_id (natlig sync). Bugherrer skal ikke kende garagens database.
//
// Rene funktioner (testes i scripts/p83-test.mjs). Selve opslaget står i ruten.

// Kun et positivt heltal (som bugherrers SQLite-id) godtages - alt andet -> /feedback.
export function bugherrerId(raw: string | null | undefined): number | null {
  if (!raw || !/^[1-9]\d{0,8}$/.test(raw)) return null;
  return Number(raw);
}

// Hvor skal den besøgende hen? En sammenlagt dublet (P43) viser selv vej til originalen
// på /melding/<id>, så vi sender altid til den melding, der har bugherrer-id'et.
export function fraBugherrerMaal(issueId: string | null | undefined): string {
  return issueId && /^[0-9a-f-]{36}$/i.test(issueId) ? `/melding/${issueId}` : '/feedback';
}
