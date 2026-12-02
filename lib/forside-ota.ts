// P66d: seneste OTA på forsiden. Ren logik (ingen DB), så den kan testes
// (`scripts/p66d-test.mjs`). Data kommer fra OTA-historikken (P27) og
// meldinger-cachen (P53) - ingen migration.
//
// Regler (afklaret med Torben 2-12):
//  - Logget ud, eller logget ind uden bil: den nyeste OTA på tværs af modeller.
//  - Logget ind med bil(er): den nyeste OTA for ens EGNE modeller. Har de
//    ingen frisk OTA, vises intet (ingen udfyldning med andre modeller).
//  - En OTA vises kun i 60 dage efter udgivelsesdatoen (dansk dato), så Torben
//    ikke skal holde øje med noget.
//  - Tallet = åbne fejl på modellen, meldt før OTA'en - samme regel som P63's
//    `ota_spoergsmaal_aktivt` (udgivet efter meldingens danske dato ELLER lagt
//    ind efter meldingen). Sammenlagte dubletter er allerede ude af cachen.

export const FORSIDE_OTA_DAGE = 60;

export type ForsideOtaGruppe = {
  slug: string;
  name: string;
  opdateringer: { id: string; version: string; releasedAt: string; createdAt: string }[];
};

export type ForsideOtaMelding = {
  type: string;
  status: string;
  created_at: string;
  models: { slug: string }[];
};

export type ForsideOta = {
  version: string;
  releasedAt: string; // 'YYYY-MM-DD'
  modeller: { slug: string; name: string }[]; // i visningsrækkefølge
  aabne: number; // åbne fejl meldt før OTA'en
};

const AABNE = ['ny', 'bekraeftet', 'sendt_til_zeekr'];

// ISO-tidsstempel -> 'YYYY-MM-DD' i dansk tid.
export function dkDato(iso: string): string {
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Europe/Copenhagen' });
}

// 'YYYY-MM-DD' minus n dage (ren kalender-regning, ingen tidszone).
function minusDage(dato: string, n: number): string {
  const d = new Date(dato + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

export function vaelgForsideOta(
  grupper: ForsideOtaGruppe[],
  meldinger: ForsideOtaMelding[],
  egneModelSlugs: string[] | null, // null = logget ud / ingen bil
  nu: Date = new Date(),
): ForsideOta | null {
  const egne = egneModelSlugs && egneModelSlugs.length ? new Set(egneModelSlugs) : null;
  const kandidater = egne ? grupper.filter((g) => egne.has(g.slug)) : grupper;

  // Den nyeste opdatering (udgivet, derefter lagt ind) på tværs af kandidaterne.
  type U = ForsideOtaGruppe['opdateringer'][number];
  let bedst: U | null = null;
  for (const g of kandidater) {
    for (const u of g.opdateringer) {
      if (
        !bedst ||
        u.releasedAt > bedst.releasedAt ||
        (u.releasedAt === bedst.releasedAt && Date.parse(u.createdAt) > Date.parse(bedst.createdAt))
      ) {
        bedst = u;
      }
    }
  }
  if (!bedst) return null;

  // For gammel? (dansk dato i dag minus 60 dage)
  const graense = minusDage(dkDato(nu.toISOString()), FORSIDE_OTA_DAGE);
  if (bedst.releasedAt < graense) return null;

  // Modellerne OTA'en vises for (kun egne, hvis man har bil).
  const ota = bedst;
  const modeller = kandidater
    .filter((g) => g.opdateringer.some((u) => u.id === ota.id))
    .map((g) => ({ slug: g.slug, name: g.name }));
  const slugs = new Set(modeller.map((m) => m.slug));

  const aabne = meldinger.filter(
    (i) =>
      i.type === 'fejl' &&
      AABNE.includes(i.status) &&
      i.models.some((m) => slugs.has(m.slug)) &&
      (ota.releasedAt > dkDato(i.created_at) || Date.parse(ota.createdAt) > Date.parse(i.created_at)),
  ).length;

  return { version: ota.version, releasedAt: ota.releasedAt, modeller, aabne };
}
