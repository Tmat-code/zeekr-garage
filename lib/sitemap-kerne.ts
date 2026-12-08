// P46: ren sitemap-/SEO-logik uden app-imports (testes af scripts/p46-seo-test.mjs).

export type SitemapPost = {
  url: string;
  lastModified?: string;
  changeFrequency?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: number;
  // 8-12: sprog-udgaver (hreflang) for sider, hvis rammer oversættes.
  alternates?: { languages: Record<string, string> };
};

// 8-12: sprog-udgaverne af en adresse (dansk = den bare adresse = x-default).
// Holdt fri for app-imports (testes af p46-seo-test); sprogene sendes ind.
export function sprogUdgaver(url: string, sprog: readonly string[]): { languages: Record<string, string> } {
  const languages: Record<string, string> = {};
  const base = /^https?:\/\/[^/]+$/.test(url) ? `${url}/` : url; // forsiden: https://x.dk/?sprog=sv
  for (const s of sprog) languages[s] = s === 'da' ? url : `${base}${base.includes('?') ? '&' : '?'}sprog=${s}`;
  languages['x-default'] = url;
  return { languages };
}

export type RaaMelding = { id: string; updated_at?: string | null; created_at?: string | null; sammenlagt_i?: string | null };
export type RaaKategori = { slug: string; created_at?: string | null };
export type RaaTraad = {
  slug: string;
  last_post_at?: string | null;
  updated_at?: string | null;
  is_removed?: boolean | null;
  emne?: string | null; // P50: emne i et modelforum (null i generelle rum)
  kategori?: { slug?: string | null } | null;
};
export type RaaEvent = { slug: string; updated_at?: string | null };
// 8-12: en OTA-version pr. model (egen side /software/<model>/<version>).
export type RaaOta = { version: string; modelSlug: string; released_at?: string | null; updated_at?: string | null };

// 8-12: OTA-versionens del af adressen: "OS 3.0.4" -> "os-3.0.4", "OTA 5" -> "ota-5".
// Ligger her (ingen imports), så sitemap-testen kan bruge den; lib/ota-side.ts
// genbruger den.
export function versionSlug(version: string): string {
  return (version || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9.]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Faste offentlige sider (sti, prioritet, frekvens).
export const STATISKE_SIDER: { sti: string; priority: number; changeFrequency: SitemapPost['changeFrequency'] }[] = [
  { sti: '/', priority: 1, changeFrequency: 'daily' },
  { sti: '/feedback', priority: 0.9, changeFrequency: 'daily' },
  { sti: '/forum', priority: 0.9, changeFrequency: 'daily' },
  { sti: '/forum/regler', priority: 0.3, changeFrequency: 'monthly' },
  { sti: '/software', priority: 0.7, changeFrequency: 'weekly' },
  { sti: '/links', priority: 0.5, changeFrequency: 'monthly' },
  { sti: '/om', priority: 0.4, changeFrequency: 'monthly' },
  { sti: '/events', priority: 0.5, changeFrequency: 'weekly' },
  { sti: '/privatliv', priority: 0.2, changeFrequency: 'yearly' }, // P55
];

function nyeste(a: string | null | undefined, b: string | null | undefined): string | undefined {
  if (!a) return b ?? undefined;
  if (!b) return a;
  return a > b ? a : b;
}

// Bygger hele sitemap'en. Værn (dobbelt op med query-filtrene, så en manglende
// kolonne/fallback aldrig lækker noget): sammenlagte P43-dubletter og fjernede
// tråde udelades; tråde uden kategori-slug udelades (URL'en ville 404'e).
export function bygSitemap(
  origin: string,
  d: { meldinger: RaaMelding[]; kategorier: RaaKategori[]; traade: RaaTraad[]; events: RaaEvent[]; ota?: RaaOta[] },
  sprog: readonly string[] = [],
): SitemapPost[] {
  // 8-12: sprog-udgaver på de faste sider og forummets rum/emner (deres rammer
  // og beskrivelser oversættes). Meldinger og tråde er skrevet på ét sprog og
  // får dem kun på selve siden.
  const alt = (url: string) => (sprog.length > 1 ? { alternates: sprogUdgaver(url, sprog) } : {});
  const ud: SitemapPost[] = STATISKE_SIDER.map((s) => {
    const url = `${origin}${s.sti === '/' ? '' : s.sti}`;
    return { url, changeFrequency: s.changeFrequency, priority: s.priority, ...alt(url) };
  });

  for (const m of d.meldinger) {
    if (!m.id || m.sammenlagt_i) continue;
    ud.push({
      url: `${origin}/melding/${encodeURIComponent(m.id)}`,
      lastModified: m.updated_at ?? m.created_at ?? undefined,
      changeFrequency: 'weekly',
      priority: 0.7,
    });
  }

  // Kategoriens "senest ændret" = nyeste aktivitet i dens synlige tråde.
  // P50: det samme pr. emne - en emneside er kun med, når emnet har mindst én
  // synlig tråd (tomme emnesider er tynde sider uden indhold).
  const sidstPrKat = new Map<string, string>();
  const sidstPrEmne = new Map<string, Map<string, string | undefined>>();
  const traadPoster: SitemapPost[] = [];
  for (const t of d.traade) {
    const kat = t.kategori?.slug;
    if (!t.slug || !kat || t.is_removed) continue;
    const sidst = nyeste(t.last_post_at, t.updated_at);
    if (sidst) sidstPrKat.set(kat, nyeste(sidstPrKat.get(kat), sidst)!);
    if (t.emne) {
      const pr = sidstPrEmne.get(kat) ?? new Map<string, string | undefined>();
      pr.set(t.emne, nyeste(pr.get(t.emne), sidst));
      sidstPrEmne.set(kat, pr);
    }
    traadPoster.push({
      url: `${origin}/forum/${encodeURIComponent(kat)}/${encodeURIComponent(t.slug)}`,
      lastModified: sidst,
      changeFrequency: 'weekly',
      priority: 0.6,
    });
  }
  for (const k of d.kategorier) {
    if (!k.slug) continue;
    const katUrl = `${origin}/forum/${encodeURIComponent(k.slug)}`;
    ud.push({
      url: katUrl,
      lastModified: sidstPrKat.get(k.slug) ?? k.created_at ?? undefined,
      changeFrequency: 'daily',
      priority: 0.6,
      ...alt(katUrl),
    });
    for (const [emne, sidst] of sidstPrEmne.get(k.slug) ?? []) {
      const emneUrl = `${origin}/forum/${encodeURIComponent(k.slug)}?emne=${encodeURIComponent(emne)}`;
      ud.push({
        url: emneUrl,
        lastModified: sidst,
        changeFrequency: 'daily',
        priority: 0.5,
        ...alt(emneUrl),
      });
    }
  }
  ud.push(...traadPoster);

  for (const e of d.events) {
    if (!e.slug) continue;
    ud.push({
      url: `${origin}/events/${encodeURIComponent(e.slug)}`,
      lastModified: e.updated_at ?? undefined,
      changeFrequency: 'weekly',
      priority: 0.4,
    });
  }

  // 8-12: en side pr. OTA-version pr. model (rammer + changelog oversættes).
  for (const o of d.ota ?? []) {
    const vs = versionSlug(o.version);
    if (!vs || !o.modelSlug) continue;
    const url = `${origin}/software/${encodeURIComponent(o.modelSlug)}/${encodeURIComponent(vs)}`;
    ud.push({
      url,
      lastModified: o.updated_at ?? o.released_at ?? undefined,
      changeFrequency: 'monthly',
      priority: 0.6,
      ...alt(url),
    });
  }

  // Ingen dubletter (fx to rækker med samme slug).
  const set = new Set<string>();
  return ud.filter((p) => (set.has(p.url) ? false : (set.add(p.url), true)));
}

// Komprimér whitespace og afkort til en meta-beskrivelse (~155 tegn), ved et
// ordskel og med "..." når der er skåret. Tom/kun-whitespace -> undefined.
export function metaBeskrivelse(tekst: string | null | undefined, maks = 155): string | undefined {
  const ren = (tekst ?? '').replace(/\s+/g, ' ').trim();
  if (!ren) return undefined;
  if (ren.length <= maks) return ren;
  const klip = ren.slice(0, maks - 3);
  const skel = klip.lastIndexOf(' ');
  return `${(skel > maks * 0.6 ? klip.slice(0, skel) : klip).replace(/[\s.,;:!?-]+$/, '')}...`;
}
