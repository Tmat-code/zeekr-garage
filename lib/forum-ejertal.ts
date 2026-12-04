import type { ModelEjerTal } from '@/lib/types';

// P82: "N ejere" / "N biler" på modelfora. Ren logik (ingen DB), så den kan
// testes (`scripts/p82-test.mjs`). Data hentes i getModelEjerTal (lib/forum.ts).
//
// Regler (Torben 4-12):
//  - Kun biler fra MEDLEMMER tæller: bekræftet mail og ikke slettet (P54) -
//    samme regel som medlemstallet på forsiden (lib/vaekst-kerne.ts, taeller).
//  - En ejer med biler i to modeller tæller i begge modelfora (ejer begge).
//  - "Mig med"-tallet (bekraeftelser) røres ikke: stemmer forsvinder aldrig.
//  - medlemmer = null (kontolisten kunne ikke hentes): alle biler tæller som før.

type Bil = { owner_id?: string | null; model_id?: string | null };
type Bekr = { model_id?: string | null };

export function taelModelEjere(
  biler: Bil[],
  bekr: Bekr[],
  medlemmer: Set<string> | null,
): Record<string, ModelEjerTal> {
  const ejereSet = new Map<string, Set<string>>(); // model_id -> distinkte owner_id
  const bilerAntal = new Map<string, number>();
  for (const c of biler) {
    const mid = c.model_id;
    if (!mid) continue;
    if (medlemmer && (!c.owner_id || !medlemmer.has(c.owner_id))) continue;
    bilerAntal.set(mid, (bilerAntal.get(mid) ?? 0) + 1);
    if (c.owner_id) {
      let s = ejereSet.get(mid);
      if (!s) ejereSet.set(mid, (s = new Set<string>()));
      s.add(c.owner_id);
    }
  }

  const bekrAntal = new Map<string, number>();
  for (const r of bekr) {
    const mid = r.model_id;
    if (!mid) continue;
    bekrAntal.set(mid, (bekrAntal.get(mid) ?? 0) + 1);
  }

  const out: Record<string, ModelEjerTal> = {};
  for (const mid of new Set<string>([...bilerAntal.keys(), ...bekrAntal.keys()])) {
    out[mid] = {
      ejere: ejereSet.get(mid)?.size ?? 0,
      biler: bilerAntal.get(mid) ?? 0,
      bekraeftelser: bekrAntal.get(mid) ?? 0,
    };
  }
  return out;
}
