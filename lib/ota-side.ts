// 8-12 (Torben): en fast side pr. OTA-version - /software/<model>/<version>.
// Ren logik (ingen DB), så den kan testes. Data kommer fra
// getSoftwareHistorikPerModel (samme som /software).
import type { OtaModelHistorik, SoftwareUpdate } from '@/lib/types';
import { versionSlug } from '@/lib/sitemap-kerne';

export { versionSlug };

export function otaSti(modelSlug: string, version: string): string {
  return `/software/${encodeURIComponent(modelSlug)}/${encodeURIComponent(versionSlug(version))}`;
}

export type OtaSideData = {
  model: OtaModelHistorik;
  update: SoftwareUpdate;
  nyere: SoftwareUpdate | null; // næste (nyere) version for samme model
  aeldre: SoftwareUpdate | null; // forrige (ældre) version
  erNyeste: boolean;
  // Gælder versionen flere modeller, er den første (i modellernes rækkefølge)
  // den kanoniske side - de andre peger dertil, så Google ikke ser dubletter.
  kanoniskModelSlug: string;
};

export function findOtaSide(modeller: OtaModelHistorik[], modelSlug: string, vSlug: string): OtaSideData | null {
  const model = modeller.find((m) => m.slug === modelSlug);
  if (!model) return null;
  const i = model.opdateringer.findIndex((u) => versionSlug(u.version) === vSlug);
  if (i === -1) return null;
  const update = model.opdateringer[i];
  const kanonisk = modeller.find((m) => m.opdateringer.some((u) => u.id === update.id));
  return {
    model,
    update,
    nyere: i > 0 ? model.opdateringer[i - 1] : null,
    aeldre: i < model.opdateringer.length - 1 ? model.opdateringer[i + 1] : null,
    erNyeste: i === 0,
    kanoniskModelSlug: kanonisk?.slug ?? model.slug,
  };
}
