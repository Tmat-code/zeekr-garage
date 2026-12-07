// P102: nyt siden sidst i forummet - rene hjælpere (testes i scripts/p102-test.mjs).
// Tallet ved et rum/emne = antal TRÅDE med nyt (forslag A, Torben 7-12).
// En tråd uden emne i et modelforum hører under "andet" (som emnegitteret).

export type UlaestTraad = {
  threadId: string;
  kategoriId: string;
  emne: string | null;
  ny: boolean;
  nyeSvar: number;
};

export type TraadNyt = { ny: boolean; nyeSvar: number };

export function fraRpc(rows: unknown): UlaestTraad[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .map((r) => {
      const x = r as Record<string, unknown>;
      return {
        threadId: String(x.thread_id ?? ''),
        kategoriId: String(x.category_id ?? ''),
        emne: typeof x.emne === 'string' ? x.emne : null,
        ny: x.ny === true,
        nyeSvar: Number(x.nye_svar ?? 0) || 0,
      };
    })
    .filter((u) => u.threadId && (u.ny || u.nyeSvar > 0));
}

export function emneAf(emne: string | null): string {
  return emne ?? 'andet';
}

// Antal tråde med nyt pr. kategori-id.
export function prKategori(liste: UlaestTraad[]): Record<string, number> {
  const ud: Record<string, number> = {};
  for (const u of liste) ud[u.kategoriId] = (ud[u.kategoriId] ?? 0) + 1;
  return ud;
}

// Antal tråde med nyt pr. emne i én kategori.
export function prEmne(liste: UlaestTraad[], kategoriId: string): Record<string, number> {
  const ud: Record<string, number> = {};
  for (const u of liste) {
    if (u.kategoriId !== kategoriId) continue;
    const e = emneAf(u.emne);
    ud[e] = (ud[e] ?? 0) + 1;
  }
  return ud;
}

// Opslag pr. tråd til trådlisten.
export function prTraad(liste: UlaestTraad[]): Record<string, TraadNyt> {
  const ud: Record<string, TraadNyt> = {};
  for (const u of liste) ud[u.threadId] = { ny: u.ny, nyeSvar: u.nyeSvar };
  return ud;
}

// Tekst i trådlisten: "Ny" vinder over antal svar.
export function traadMaerke(
  n: TraadNyt | undefined,
  f: { nyMaerke: string; nyeSvar: (n: number) => string },
): string | null {
  if (!n) return null;
  if (n.ny) return f.nyMaerke;
  if (n.nyeSvar > 0) return f.nyeSvar(n.nyeSvar);
  return null;
}
