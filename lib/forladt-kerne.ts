// P89: tal for slettede konti i Værkstedet -> Aktivitet. Ren logik (ingen DB),
// så den kan testes (`scripts/p89-test.mjs`). Data hentes i lib/forladt.ts.
//
// Regler (afklaret med Torben 5-12):
//  - Kun tal, ingen navne. Hele staben ser dem.
//  - Tre slags, hver for sig:
//      selv        = "Forlad garagen" (P54, moderation_log 'forlad_garagen')
//      stab        = anonymiseret af staben ('anonymiser')
//      ubekraeftet = aldrig bekræftet og fjernet - knappen (P75 'slet_ubekraeftet')
//                    og den automatiske oprydning (P75b 'auto_slet_ubekraeftet') samlet
//  - Hver slags: i alt + sidste 30 dage (dansk dato, i dag medregnet, som resten af siden)
//    + tabeller pr. uge (ISO-uge, mandag-søndag) og pr. måned, nyeste først.
//  - En konto tæller kun én gang: hvis den har flere rækker (fx anonymiseret efter
//    at have forladt garagen), tæller kun den første.
//  - Tabellerne starter ved den første hændelse (højst 8 uger / 12 måneder tilbage).
//    Ingen hændelser = kun den aktuelle uge/måned med 0.

export const P89_UGER = 8;
export const P89_MAANEDER = 12;
export const P89_DAGE = 30;

export type Art = 'selv' | 'stab' | 'ubekraeftet';

export const HANDLING_TIL_ART: Record<string, Art> = {
  forlad_garagen: 'selv',
  anonymiser: 'stab',
  slet_ubekraeftet: 'ubekraeftet',
  auto_slet_ubekraeftet: 'ubekraeftet',
};
export const P89_HANDLINGER = Object.keys(HANDLING_TIL_ART);

export type LogRaekke = { handling: string; maal_id: string | null; created_at: string };

export type Tal = Record<Art, number>;
export type Periode = Tal & { noegle: string; aar: number; nr: number; fra: string; til: string };

export type Slettede = {
  iAlt: Tal;
  sidste30: Tal;
  uger: Periode[]; // nyeste først
  maaneder: Periode[]; // nyeste først
};

const nul = (): Tal => ({ selv: 0, stab: 0, ubekraeftet: 0 });

// ISO-tidsstempel -> 'YYYY-MM-DD' i dansk tid.
export function dkDato(iso: string | Date): string {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Europe/Copenhagen' });
}

function plusDage(dato: string, n: number): string {
  const d = new Date(dato + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Mandagen i ugen for en dato.
export function mandag(dato: string): string {
  const dag = new Date(dato + 'T12:00:00Z').getUTCDay(); // 0 = søndag
  return plusDage(dato, -((dag + 6) % 7));
}

// ISO-ugenummer + ISO-år (torsdagen i ugen afgør året).
export function isoUge(dato: string): { aar: number; uge: number } {
  const torsdag = plusDage(mandag(dato), 3);
  const aar = Number(torsdag.slice(0, 4));
  const foersteJan = `${aar}-01-01`;
  const dage = Math.round(
    (Date.parse(torsdag + 'T12:00:00Z') - Date.parse(foersteJan + 'T12:00:00Z')) / 86400000,
  );
  return { aar, uge: Math.floor(dage / 7) + 1 };
}

function sidsteIMaaned(aar: number, maaned: number): string {
  const d = new Date(Date.UTC(aar, maaned, 0, 12)); // dag 0 i næste måned
  return d.toISOString().slice(0, 10);
}

export function beregnSlettede(raekker: LogRaekke[], nu: Date = new Date()): Slettede {
  // Én hændelse pr. konto: den første. Rækker uden konto-id tæller hver for sig.
  const sorteret = raekker
    .filter((r) => HANDLING_TIL_ART[r.handling] && r.created_at)
    .slice()
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  const set = new Set<string>();
  const haendelser: { art: Art; dato: string }[] = [];
  for (const r of sorteret) {
    if (r.maal_id) {
      if (set.has(r.maal_id)) continue;
      set.add(r.maal_id);
    }
    haendelser.push({ art: HANDLING_TIL_ART[r.handling], dato: dkDato(r.created_at) });
  }

  const idag = dkDato(nu);
  const fra30 = plusDage(idag, -(P89_DAGE - 1));
  const iAlt = nul();
  const sidste30 = nul();
  for (const h of haendelser) {
    iAlt[h.art]++;
    if (h.dato >= fra30 && h.dato <= idag) sidste30[h.art]++;
  }

  const foerste = haendelser.length ? haendelser[0].dato : idag;

  // Uger: fra den nyeste (denne uge) og bagud til den første hændelses uge, højst 8.
  const uger: Periode[] = [];
  let m = mandag(idag);
  const stopUge = mandag(foerste);
  for (let i = 0; i < P89_UGER; i++) {
    const til = plusDage(m, 6);
    const { aar, uge } = isoUge(m);
    const p: Periode = { ...nul(), noegle: `${aar}-U${uge}`, aar, nr: uge, fra: m, til };
    for (const h of haendelser) if (h.dato >= m && h.dato <= til) p[h.art]++;
    uger.push(p);
    if (m <= stopUge) break;
    m = plusDage(m, -7);
  }

  // Måneder: samme princip, højst 12.
  const maaneder: Periode[] = [];
  let aar = Number(idag.slice(0, 4));
  let mdr = Number(idag.slice(5, 7));
  const stopMdr = foerste.slice(0, 7);
  for (let i = 0; i < P89_MAANEDER; i++) {
    const fra = `${aar}-${String(mdr).padStart(2, '0')}-01`;
    const til = sidsteIMaaned(aar, mdr);
    const p: Periode = { ...nul(), noegle: fra.slice(0, 7), aar, nr: mdr, fra, til };
    for (const h of haendelser) if (h.dato >= fra && h.dato <= til) p[h.art]++;
    maaneder.push(p);
    if (fra.slice(0, 7) <= stopMdr) break;
    mdr--;
    if (mdr === 0) {
      mdr = 12;
      aar--;
    }
  }

  return { iAlt, sidste30, uger, maaneder };
}

// "Brugere i alt": profiler minus konti der har forladt garagen eller er
// anonymiseret (deres profil-skal bliver liggende, mailen er @slettet.invalid).
export function erSlettetMail(email: string | null | undefined): boolean {
  return (email ?? '').toLowerCase().endsWith('@slettet.invalid');
}

export function brugereUdenSlettede(profiler: number, slettede: number): number {
  return Math.max(0, profiler - slettede);
}
