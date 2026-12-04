// P83: cutover fra bugherrer. Bugherrer lukker 31-12-2026, sidste natlige sync kører
// 31-12 ca. 03.17, og fra 1-1-2027 00.00 dansk tid er de importerede meldinger garagens
// egne. Så må en importeret melding også være dubletten i "Læg sammen" (P43) - samme
// dato står i migrationen 20261205090000_p83_cutover_dublet.sql.
export const CUTOVER = new Date('2027-01-01T00:00:00+01:00');

export function efterCutover(nu: Date = new Date()): boolean {
  return nu.getTime() >= CUTOVER.getTime();
}
