// P63: én fælles regel for, hvordan en Zeekr-softwareversion skrives.
//
// Zeekr skriver versionerne forskelligt pr. model (set på zeekrstats.nl 1-12):
// "OTA 5" (001), "OS 1.5" (X), "OS 2.2a" (7X), "OS 3.0.1" (7GT). Reglen:
//   [Zeekr] [OS|OTA] [v] tal(.tal){0,3} [ét bogstav]
// fx "zeekr os 3.0.4", "OS3.0.4", "v3.0.4", "3.0.4", "OTA 5", "2.2A".
//
// - noegle: det der sammenlignes på = tallene + evt. bogstav, små bogstaver
//   ("3.0.4", "5", "2.2a"). Præfikset tæller IKKE med, så "OS 5" og "OTA 5"
//   er samme version. Tallene står præcis som skrevet ("1.05" != "1.5").
// - visning: den pæne form ("OS 3.0.4", "OTA 5", "OS 2.2a"). Uden præfiks
//   sættes "OS" foran (det Zeekr bruger på de fleste modeller).
//
// SPEJLET i SQL: public.ota_version_noegle / public.ota_version_visning i
// supabase/migrations/20261201150000_p63_ota_svar.sql. Ret begge steder.

export type OtaVersion = { noegle: string; visning: string };

const MOENSTER = /^(?:zeekr\s*)?(os|ota)?\s*v?\s*(\d{1,3}(?:\.\d{1,3}){0,3})\s*([a-z])?$/i;

export function tolkVersion(raa: string | null | undefined): OtaVersion | null {
  const s = (raa ?? '').trim().replace(/\s+/g, ' ');
  if (!s || s.length > 40) return null;
  const m = MOENSTER.exec(s);
  if (!m) return null;
  const praefiks = (m[1] ?? 'os').toUpperCase();
  const tal = m[2];
  const bogstav = (m[3] ?? '').toLowerCase();
  return { noegle: tal + bogstav, visning: `${praefiks} ${tal}${bogstav}` };
}

// Nyeste først: tal for tal, så bogstav ("3.0.10" > "3.0.9", "2.2a" > "2.2",
// "2.2b" > "2.2a"). Ukendte nøgler sorteres sidst.
export function sammenlignNoegle(a: string, b: string): number {
  const del = (n: string) => {
    const m = /^(\d+(?:\.\d+)*)([a-z]?)$/.exec(n);
    if (!m) return null;
    return { tal: m[1].split('.').map(Number), bogstav: m[2] };
  };
  const x = del(a);
  const y = del(b);
  if (!x && !y) return 0;
  if (!x) return 1;
  if (!y) return -1;
  const len = Math.max(x.tal.length, y.tal.length);
  for (let i = 0; i < len; i++) {
    const d = (y.tal[i] ?? 0) - (x.tal[i] ?? 0);
    if (d !== 0) return d;
  }
  if (x.bogstav !== y.bogstav) return x.bogstav < y.bogstav ? 1 : -1;
  return 0;
}
