// P66d: seneste OTA på forsiden. Ren logik (ingen DB), så den kan testes
// (`scripts/p66d-test.mjs`). Data kommer fra OTA-historikken (P27) og
// meldinger-cachen (P53) - ingen migration.
//
// Regler (afklaret med Torben 2-12):
//  - Logget ud, eller logget ind uden bil: den nyeste OTA på tværs af modeller.
//  - Logget ind med bil(er): én linje pr. EGEN model med en frisk OTA (samme
//    OTA på flere egne modeller = én linje). Ingen frisk OTA på egne modeller =
//    ingen stribe (ingen udfyldning med andre modeller).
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
  id: string; // OTA'ens id - linket åbner præcis den på /software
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

type Opd = ForsideOtaGruppe['opdateringer'][number];

function nyere(a: Opd, b: Opd): boolean {
  return a.releasedAt > b.releasedAt || (a.releasedAt === b.releasedAt && Date.parse(a.createdAt) > Date.parse(b.createdAt));
}

function nyesteI(opd: Opd[]): Opd | null {
  let bedst: Opd | null = null;
  for (const u of opd) if (!bedst || nyere(u, bedst)) bedst = u;
  return bedst;
}

// Åbne fejl på modellerne, meldt før OTA'en (P63-reglen).
function taelAabne(ota: Opd, slugs: Set<string>, meldinger: ForsideOtaMelding[]): number {
  return meldinger.filter(
    (i) =>
      i.type === 'fejl' &&
      AABNE.includes(i.status) &&
      i.models.some((m) => slugs.has(m.slug)) &&
      (ota.releasedAt > dkDato(i.created_at) || Date.parse(ota.createdAt) > Date.parse(i.created_at)),
  ).length;
}

// Returnerer de linjer striben skal vise (tom liste = ingen stribe).
//  - Logget ud / ingen bil: højst én linje, den nyeste OTA på tværs af modeller.
//  - Med bil(er) (Torben 2-12): én linje pr. egen model med en frisk OTA; dækker
//    samme OTA flere af ens modeller, står de i samme linje. Nyeste først.
export function vaelgForsideOta(
  grupper: ForsideOtaGruppe[],
  meldinger: ForsideOtaMelding[],
  egneModelSlugs: string[] | null, // null = logget ud / ingen bil
  nu: Date = new Date(),
): ForsideOta[] {
  const graense = minusDage(dkDato(nu.toISOString()), FORSIDE_OTA_DAGE);
  const frisk = (u: Opd | null): u is Opd => !!u && u.releasedAt >= graense;
  const egne = egneModelSlugs && egneModelSlugs.length ? new Set(egneModelSlugs) : null;

  // OTA -> de (kandidat-)modeller den vises for.
  const valgte = new Map<string, { ota: Opd; modeller: { slug: string; name: string }[] }>();
  const tilfoej = (ota: Opd, g: ForsideOtaGruppe) => {
    if (!valgte.has(ota.id)) valgte.set(ota.id, { ota, modeller: [] });
    valgte.get(ota.id)!.modeller.push({ slug: g.slug, name: g.name });
  };

  if (egne) {
    for (const g of grupper) {
      if (!egne.has(g.slug)) continue;
      const u = nyesteI(g.opdateringer);
      if (frisk(u)) tilfoej(u, g);
    }
  } else {
    const u = nyesteI(grupper.flatMap((g) => g.opdateringer));
    if (!frisk(u)) return [];
    for (const g of grupper) if (g.opdateringer.some((x) => x.id === u.id)) tilfoej(u, g);
  }

  return Array.from(valgte.values())
    .sort((a, b) => (nyere(a.ota, b.ota) ? -1 : nyere(b.ota, a.ota) ? 1 : 0))
    .map(({ ota, modeller }) => ({
      id: ota.id,
      version: ota.version,
      releasedAt: ota.releasedAt,
      modeller,
      aabne: taelAabne(ota, new Set(modeller.map((m) => m.slug)), meldinger),
    }));
}
