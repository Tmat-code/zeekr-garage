import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseServer } from '@/lib/supabase/server';
import { forumBilledeUrl, avatarUrl } from '@/lib/billeder';
import { videoUrl } from '@/lib/video-server';
import { foersteUrl, normaliserUrl } from '@/lib/forum-links';
import { laesKategoriOversaettelser, lokaliserKategori, gruppeLabel } from '@/lib/forum-kategori-i18n';
import type { UiSprog } from '@/lib/i18n/sprog';
import { oversatFelt } from '@/lib/i18n/indhold';
import type {
  ForumGruppe,
  ForumKategori,
  ForumKategoriStat,
  ForumTraadRow,
  ForumIndlaeg,
  ForumTraadDetalje,
  ForumVideo,
  ForumSoegeResultat,
  ModelEjerTal,
} from '@/lib/types';
import { taelModelEjere } from '@/lib/forum-ejertal';
import { hentMedlemsIder } from '@/lib/medlemmer';
import { adminGraense, ordnForside } from '@/lib/forside-forum';

// Forfatter + bil (garage-badge) i ét embed. 3-niveau: forum_* -> profiles -> model/variant.
// (Samme FK-hints som getMyCar bruger på profiles.)
function authorSelect(fk: string): string {
  return `author:profiles!${fk} (
      display_name,
      avatar_path,
      bil:models!profiles_car_model_id_fkey ( name ),
      variant:variants!profiles_car_variant_id_fkey ( name )
    )`;
}

// a: det embeddede author-objekt -> { navn, bil, avatar }.
function mapAuthor(a: any): { navn: string | null; bil: string | null; avatar: string | null } {
  if (!a) return { navn: null, bil: null, avatar: null };
  const navn = a.display_name ?? null;
  const modelNavn = a.bil?.name ?? null;
  const variantNavn = a.variant?.name ?? null;
  const bil = modelNavn ? (variantNavn ? `${modelNavn} · ${variantNavn}` : modelNavn) : null;
  const avatar = a.avatar_path ? avatarUrl(a.avatar_path) : null;
  return { navn, bil, avatar };
}

function mapKategori(r: any): ForumKategori {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description ?? null,
    icon: r.icon ?? null,
    groupLabel: r.group_label,
    groupOrder: r.group_order,
    displayOrder: r.display_order,
    modelId: r.model_id ?? null,
    isLocked: r.is_locked ?? false,
    oversaettelser: laesKategoriOversaettelser(r.oversaettelser),
    groupKey: r.group_label,
  };
}

const KATEGORI_COLS_U = 'id, slug, name, description, icon, group_label, group_order, display_order, model_id, is_locked'; // i18n-ok (kolonneliste)
const KATEGORI_COLS = `${KATEGORI_COLS_U}, oversaettelser`; // i18n-ok (kolonneliste)

// U7: forum_categories-select med oversaettelser - og uden, hvis kolonnen endnu
// ikke findes (koden deployet før migrationen): så vises alt på dansk i stedet
// for at forummet vælter. `byg` får kolonnelisten og returnerer forespørgslen.
async function medKategoriKolonner<T>(
  byg: (cols: string) => PromiseLike<{ data: T | null; error: any }>,
): Promise<T | null> {
  const r = await byg(KATEGORI_COLS);
  if (!r.error) return r.data;
  if (!String(r.error?.message ?? '').includes('oversaettelser')) return r.data;
  return (await byg(KATEGORI_COLS_U)).data;
}

// U7: slug -> kategorinavn på læserens sprog (til lister der kun har slug/dansk
// navn fra en RPC: søgning, forum-moderering, aktivitet).
export async function getKategoriNavnPrSlug(sprog: UiSprog): Promise<Map<string, string>> {
  const liste = await getKategoriListe(sprog);
  return new Map(liste.map((k) => [k.slug, k.name]));
}

// --- Ejer-graf pr. model (P6) ---
// Social proof paa model-foraene: "N ejere" kommer fra Min garage (cars), ikke
// fra forum-traade, saa foraene er substantierede selv med 0 traade. cars +
// confirmations er read-all; vi henter de raa model-koblinger og aggregerer
// server-side (ingen owner_id naar browseren). Ingen migration noedvendig -
// virker paa de nuvaerende data med det samme. Vokser garagen sig stor, er en
// aggregat-view/RPC den naturlige naeste optimering (SQL'en ligger i HANDOVER).
// Returnerer model_id -> {ejere, biler, bekraeftelser}; kun modeller med data
// optraeder i map'et.
export async function getModelEjerTal(sb: SupabaseClient = supabaseServer()): Promise<Record<string, ModelEjerTal>> {
  const [{ data: biler }, { data: bekr }, medlemmer] = await Promise.all([
    sb.from('cars').select('owner_id, model_id'),
    sb.from('confirmations').select('model_id'),
    hentMedlemsIder(),
  ]);
  // P82: kun biler fra medlemmer (bekræftede, ikke slettede - samme regel som
  // medlemstallet på forsiden). null = kontolisten kunne ikke hentes -> tæl
  // alle som før, så forummet aldrig vælter.
  return taelModelEjere((biler ?? []) as any[], (bekr ?? []) as any[], medlemmer);
}

// --- Forummets forside: kategorier grupperet + optalte tal ---
// sprog: læserens sprog ('da' = rå danske navne + oversaettelser, til editoren).
export async function getForumGrupper(sprog: UiSprog = 'da', sb: SupabaseClient = supabaseServer()): Promise<ForumGruppe[]> {
  const [kats, { data: stats }, ejerTal] = await Promise.all([
    medKategoriKolonner<any[]>((cols) =>
      sb
        .from('forum_categories')
        .select(cols)
        .order('group_order', { ascending: true })
        .order('display_order', { ascending: true }),
    ),
    sb
      .from('forum_threads')
      .select('category_id, reply_count, view_count, last_post_at')
      .eq('is_removed', false),
    getModelEjerTal(sb),
  ]);

  // Saml stats pr. kategori.
  const perKat = new Map<
    string,
    { traade: number; svar: number; visninger: number; sidst: string | null }
  >();
  for (const t of (stats ?? []) as any[]) {
    const s = perKat.get(t.category_id) ?? { traade: 0, svar: 0, visninger: 0, sidst: null };
    s.traade += 1;
    s.svar += t.reply_count ?? 0;
    s.visninger += t.view_count ?? 0;
    if (!s.sidst || (t.last_post_at && t.last_post_at > s.sidst)) s.sidst = t.last_post_at ?? s.sidst;
    perKat.set(t.category_id, s);
  }

  // Byg kategori-stats og gruppér (rækkefølge bevaret fra order-by).
  const grupper: ForumGruppe[] = [];
  const idx = new Map<string, number>();
  for (const r of (kats ?? []) as any[]) {
    const k = mapKategori(r);
    const s = perKat.get(k.id) ?? { traade: 0, svar: 0, visninger: 0, sidst: null };
    const et = k.modelId ? ejerTal[k.modelId] : undefined;
    const stat: ForumKategoriStat = {
      ...k,
      traade: s.traade,
      indlaeg: s.traade + s.svar, // hver tråd har ét åbnings-indlæg
      visninger: s.visninger,
      sidstAktiv: s.sidst,
      ejere: et?.ejere ?? 0,
      biler: et?.biler ?? 0,
      bekraeftelser: et?.bekraeftelser ?? 0,
    };
    if (!idx.has(k.groupKey)) {
      idx.set(k.groupKey, grupper.length);
      grupper.push({ label: k.groupKey, noegle: k.groupKey, kategorier: [] });
    }
    grupper[idx.get(k.groupKey)!].kategorier.push(stat);
  }
  if (sprog === 'da') return grupper;
  return grupper.map((g) => ({
    ...g,
    label: gruppeLabel(g.noegle, g.kategorier, sprog),
    kategorier: g.kategorier.map((k) => lokaliserKategori(k, sprog)),
  }));
}

// --- Enkelt kategori (slug) ---
export async function getKategori(slug: string, sprog: UiSprog = 'da', sb: SupabaseClient = supabaseServer()): Promise<ForumKategori | null> {
  const data = await medKategoriKolonner<any>((cols) =>
    sb.from('forum_categories').select(cols).eq('slug', slug).maybeSingle(),
  );
  return data ? lokaliserKategori(mapKategori(data), sprog) : null;
}

// --- Flad, ordnet kategori-liste (til scope-dropdown i søgningen) ---
export async function getKategoriListe(sprog: UiSprog = 'da', sb: SupabaseClient = supabaseServer()): Promise<ForumKategori[]> {
  const data = await medKategoriKolonner<any[]>((cols) =>
    sb
      .from('forum_categories')
      .select(cols)
      .order('group_order', { ascending: true })
      .order('display_order', { ascending: true }),
  );
  const liste = ((data ?? []) as any[]).map(mapKategori);
  if (sprog === 'da') return liste;
  // Gruppe-labelen slås op for hele gruppen (samme regel som forum-oversigten).
  const perGruppe = new Map<string, ForumKategori[]>();
  for (const k of liste) perGruppe.set(k.groupKey, [...(perGruppe.get(k.groupKey) ?? []), k]);
  return liste.map((k) => ({
    ...lokaliserKategori(k, sprog),
    groupLabel: gruppeLabel(k.groupKey, perGruppe.get(k.groupKey) ?? [k], sprog),
  }));
}

// --- Tråde i en kategori (fastgjorte først, derefter seneste aktivitet) ---
// P50: `emne` afgrænser til ét emne i et modelforum (emnesiden). Uden emne
// hentes alle kategoriens tråde (modelsiden bygger gitteret af dem).
export async function getTraade(categoryId: string, emne?: string | null, sb: SupabaseClient = supabaseServer()): Promise<ForumTraadRow[]> {
  const byg = (medEmne: boolean) => {
    let q = sb
      .from('forum_threads')
      .select(
        `id, slug, title, created_at, last_post_at, reply_count, view_count, is_pinned, is_locked,${medEmne ? ' emne,' : ''}
       ${authorSelect('forum_threads_author_id_fkey')}`,
      )
      .eq('category_id', categoryId)
      .eq('is_removed', false);
    if (medEmne && emne) q = q.eq('emne', emne);
    return q.order('is_pinned', { ascending: false }).order('last_post_at', { ascending: false });
  };
  let { data, error } = await byg(true);
  // P50: før migrationen findes kolonnen ikke -> hent uden (ingen emner).
  if (error && String(error.message ?? '').includes('emne')) {
    if (emne) return [];
    ({ data } = await byg(false));
  }

  return ((data ?? []) as any[]).map((r) => {
    const { navn, bil, avatar } = mapAuthor(r.author);
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      forfatter: navn,
      bil,
      avatar,
      createdAt: r.created_at,
      lastPostAt: r.last_post_at,
      replyCount: r.reply_count ?? 0,
      viewCount: r.view_count ?? 0,
      isPinned: r.is_pinned ?? false,
      isLocked: r.is_locked ?? false,
      emne: r.emne ?? null,
    };
  });
}

// --- Enkelt tråd (slug) med dens kategori ---
export async function getTraad(traadSlug: string, sprog: UiSprog = 'da', sb: SupabaseClient = supabaseServer()): Promise<ForumTraadDetalje | null> {
  const byg = (ekstra: string, emneKol = ', emne') => // i18n-ok (kolonne)
    sb
      .from('forum_threads')
      .select(
        `id, slug, title, created_at, is_pinned, is_locked, view_count, reply_count, is_removed, author_id${emneKol},
       kategori:forum_categories ( slug, name, icon, is_locked, model_id${ekstra} )`,
      )
      .eq('slug', traadSlug)
      .limit(1)
      .maybeSingle();
  let { data, error } = await byg(', oversaettelser'); // i18n-ok (kolonne)
  // U7: før migrationen findes kolonnen ikke -> hent uden (dansk navn).
  if (error && String(error.message ?? '').includes('oversaettelser')) ({ data, error } = await byg(''));
  // P50: før migrationen findes emne-kolonnen ikke -> hent uden.
  if (error && String(error.message ?? '').includes('emne')) ({ data } = await byg(', oversaettelser', '')); // i18n-ok (kolonne)

  if (!data || (data as any).is_removed) return null;
  const k = (data as any).kategori;
  return {
    id: (data as any).id,
    slug: (data as any).slug,
    title: (data as any).title,
    createdAt: (data as any).created_at,
    isPinned: (data as any).is_pinned ?? false,
    isLocked: (data as any).is_locked ?? false,
    viewCount: (data as any).view_count ?? 0,
    replyCount: (data as any).reply_count ?? 0,
    emne: (data as any).emne ?? null,
    authorId: (data as any).author_id ?? null,
    kategori: {
      slug: k?.slug ?? '',
      name: oversatFelt(k?.name ?? '', laesKategoriOversaettelser(k?.oversaettelser), sprog, 'name') ?? '',
      icon: k?.icon ?? null,
      modelId: k?.model_id ?? null,
      isLocked: k?.is_locked ?? false,
    },
  };
}

// --- P46: åbnings-indlæggets tekst (til trådens meta-beskrivelse) ---
// Fjernet åbning -> null (fjernet indhold må aldrig nå en søgemaskine).
export async function getTraadAabningsTekst(threadId: string, sb: SupabaseClient = supabaseServer()): Promise<string | null> {
  const { data } = await sb
    .from('forum_posts')
    .select('body, is_removed')
    .eq('thread_id', threadId)
    .eq('is_opening', true)
    .limit(1)
    .maybeSingle();
  if (!data || (data as any).is_removed) return null;
  return ((data as any).body as string) ?? null;
}

// --- Tværgående tråd-søgning (P4) ---
// Søger på tværs af ALLE kategorier/model-fora, match i trådtitler + indlægs-
// tekst (åbning + svar). Fjernede tråde/indlæg holdes ude (sker i RPC'en).
// Returnerer én række pr. tråd, sorteret efter relevans (ts_rank).
export async function getForumSoeg(
  q: string,
  kategoriSlug?: string | null,
  maks = 50,
  sprog: UiSprog = 'da',
): Promise<ForumSoegeResultat[]> {
  const soegeord = (q ?? '').trim();
  if (!soegeord) return [];

  const sb = supabaseServer();
  const { data, error } = await sb.rpc('forum_soeg', {
    p_soegeord: soegeord,
    p_kategori: (kategoriSlug ?? '').trim() || null,
    p_maks: maks,
  });
  if (error || !data) return [];
  // U7: RPC'en giver det danske kategorinavn - slå op på læserens sprog via slug.
  const navne = sprog === 'da' ? null : await getKategoriNavnPrSlug(sprog);

  return (data as any[]).map((r) => {
    const modelNavn = r.bil_model ?? null;
    const variantNavn = r.bil_variant ?? null;
    const bil = modelNavn ? (variantNavn ? `${modelNavn} · ${variantNavn}` : modelNavn) : null;
    return {
      id: r.thread_id,
      slug: r.slug,
      title: r.title,
      kategoriSlug: r.kategori_slug,
      kategoriNavn: navne?.get(r.kategori_slug) ?? r.kategori_navn,
      kategoriIcon: r.kategori_icon ?? null,
      modelId: r.model_id ?? null,
      forfatter: r.forfatter ?? null,
      bil,
      lastPostAt: r.last_post_at,
      replyCount: r.reply_count ?? 0,
      viewCount: r.view_count ?? 0,
      isPinned: r.is_pinned ?? false,
      isLocked: r.is_locked ?? false,
      rank: Number(r.rank ?? 0),
      uddrag: r.uddrag ?? null,
    };
  });
}

// --- Indlæg i en tråd (åbning først, derefter kronologisk) ---
// P59: rå video-række -> ForumVideo (offentlige R2-adresser).
export function mapVideo(v: any): ForumVideo | null {
  if (!v) return null;
  return {
    id: v.id,
    status: v.status,
    url: v.status === 'klar' ? videoUrl(v.mp4_key) : null,
    poster: videoUrl(v.still_key),
    bredde: v.bredde ?? null,
    hoejde: v.hoejde ?? null,
  };
}
export const VIDEO_KOLONNER = 'id, status, mp4_key, still_key, bredde, hoejde'; // i18n-ok (kolonneliste)

export async function getIndlaeg(threadId: string, sb: SupabaseClient = supabaseServer()): Promise<ForumIndlaeg[]> {
  const byg = (medVideo: boolean) =>
    sb
      .from('forum_posts')
      .select(
        `id, thread_id, body, is_opening, edited, created_at, author_id, parent_id, is_removed,
       ${authorSelect('forum_posts_author_id_fkey')},
       svarTil:profiles!forum_posts_reply_to_author_fkey ( display_name ),
       billeder:forum_post_images ( path, display_order )${medVideo ? `,\n       video:forum_videoer ( ${VIDEO_KOLONNER} )` : ''}`,
      )
      .eq('thread_id', threadId)
      // Fjernede indlæg hentes med, så et fjernet top-svar kan vises som tombstone
      // uden at tage sine undersvar med sig. Indholdet blankes server-side nedenfor.
      .order('is_opening', { ascending: false })
      .order('created_at', { ascending: true });
  let { data, error } = await byg(true);
  // P59: før migrationen findes tabellen ikke -> hent uden videoer.
  if (error && String(error.message ?? '').includes('forum_videoer')) ({ data } = await byg(false));

  const poster: ForumIndlaeg[] = ((data ?? []) as any[]).map((r) => {
    const { navn, bil, avatar } = mapAuthor(r.author);
    const fjernet = r.is_removed ?? false;
    const sorterede = ((r.billeder ?? []) as any[]).sort(
      (a, b) => (a.display_order ?? 0) - (b.display_order ?? 0),
    );
    const billederPaths = fjernet ? [] : sorterede.map((i) => i.path as string);
    const billeder = billederPaths.map((p) => forumBilledeUrl(p));
    const svarTilNavn =
      (Array.isArray(r.svarTil) ? r.svarTil[0]?.display_name : r.svarTil?.display_name) ?? null;
    return {
      id: r.id,
      threadId: r.thread_id,
      // Fjernet indlæg leaker hverken tekst eller billeder - kun positionen bevares.
      body: fjernet ? '' : r.body,
      forfatter: fjernet ? null : navn,
      bil: fjernet ? null : bil,
      avatar: fjernet ? null : avatar,
      authorId: r.author_id ?? null,
      createdAt: r.created_at,
      edited: r.edited ?? false,
      isOpening: r.is_opening ?? false,
      parentId: r.parent_id ?? null,
      isRemoved: fjernet,
      svarTilNavn: fjernet ? null : svarTilNavn,
      billeder,
      billederPaths,
      linkPreview: null,
      // Fjernet indlæg viser heller ikke sin video. Én pr. indlæg (unik i DB).
      video: fjernet ? null : mapVideo(Array.isArray(r.video) ? r.video[0] : r.video),
    };
  });

  // P38: slå første URL i hvert (ikke-fjernet) indlæg op i preview-cachen og
  // hæng et kort på. Cachen er keyet på den NORMALISEREDE URL; vi beholder den
  // rå URL til den klikbare titel. ÉT kort pr. indlæg (første link). Best-effort:
  // mangler tabellen (migration ikke kørt endnu) sluges fejlen -> ingen kort.
  const raaUrlPr: Record<string, string> = {};
  const noegler = new Set<string>();
  for (const p of poster) {
    if (p.isRemoved || !p.body) continue;
    const raw = foersteUrl(p.body);
    if (!raw) continue;
    raaUrlPr[p.id] = raw;
    noegler.add(normaliserUrl(raw));
  }
  if (noegler.size > 0) {
    const { data: previews } = await sb
      .from('forum_link_previews')
      .select('url, title, description, image_url, ok')
      .in('url', Array.from(noegler));
    const kort: Record<string, any> = {};
    for (const row of (previews ?? []) as any[]) {
      if (row.ok && (row.title || row.image_url)) kort[row.url] = row;
    }
    for (const p of poster) {
      const raw = raaUrlPr[p.id];
      if (!raw) continue;
      const row = kort[normaliserUrl(raw)];
      if (!row) continue;
      p.linkPreview = {
        url: raw,
        title: row.title ?? null,
        description: row.description ?? null,
        image: row.image_url ?? null,
      };
    }
  }

  return poster;
}

// --- P66e: nyeste tråde til forsidens forum-kort ---
// Seneste aktivitet (last_post_at) på tværs af alle rum; fjernede og
// fastgjorte tråde holdes ude, og det samme gør Community-regler (Torben 2-12).
// P95 (Torben 6-12): en fastgjort tråd i "Nyt fra admin" står dog med de
// første 7 dage efter oprettelsen - reglen bor i lib/forside-forum.ts.
// Rummets navn på læserens sprog; trådens titel som forfatteren skrev den
// (som forum-listerne). Ingen migration - reply_count/last_post_at findes.
export { FORSIDE_UDELAD_KATEGORIER } from '@/lib/forside-forum';

export type ForsideTraad = {
  id: string;
  slug: string;
  title: string;
  lastPostAt: string;
  createdAt?: string; // forsiden: "oprettet ..." når der ingen svar er
  replyCount: number;
  kategoriSlug: string;
  kategoriNavn: string;
  erModel?: boolean; // modelforum -> modellen vises som chip på forsiden
  fastgjort: boolean; // P98: fastgjort Nyt fra admin-tråd øverst
  paaMobil: boolean; // P98: vises også på mobil (3 i alt, højst 2 admin)
};

export async function getNyesteTraadeForside(
  sprog: UiSprog = 'da',
  antal = 5,
  sb: SupabaseClient = supabaseServer(),
): Promise<ForsideTraad[]> {
  const nu = new Date();
  // P98: to opslag - fastgjorte tråde oprettet inden for 7 dage (kun "Nyt fra
  // admin" af dem står med, medPaaForsiden afgør det) hentes for sig, så en
  // gammel last_post_at aldrig skubber dem ud; resten efter seneste aktivitet.
  const graense = adminGraense(nu).toISOString();
  const kol = (ekstra: string) =>
    `id, slug, title, last_post_at, reply_count, is_pinned, created_at, kategori:forum_categories ( slug, name, model_id${ekstra} )`;
  const byg = (ekstra: string) =>
    Promise.all([
      sb
        .from('forum_threads')
        .select(kol(ekstra))
        .eq('is_removed', false)
        .eq('is_pinned', true)
        .gte('created_at', graense)
        .order('created_at', { ascending: false })
        .limit(20),
      sb
        .from('forum_threads')
        .select(kol(ekstra))
        .eq('is_removed', false)
        .eq('is_pinned', false)
        .order('last_post_at', { ascending: false })
        .limit(antal + 10),
    ]);
  let [fast, oevrige] = await byg(', oversaettelser'); // i18n-ok (kolonne)
  const kolonneMangler = (e: { message?: string } | null) => !!e && String(e.message ?? '').includes('oversaettelser');
  if (kolonneMangler(fast.error) || kolonneMangler(oevrige.error)) [fast, oevrige] = await byg('');

  const raekker = ([...(fast.data ?? []), ...(oevrige.data ?? [])] as any[]).map((r) => ({
    ...r,
    is_pinned: !!r.is_pinned,
    last_post_at: r.last_post_at ?? r.created_at,
    kategoriSlug: r.kategori?.slug,
  }));

  return ordnForside(raekker, antal, nu).map((r: any) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    lastPostAt: r.last_post_at,
    createdAt: r.created_at,
    replyCount: r.reply_count ?? 0,
    kategoriSlug: r.kategori.slug,
    erModel: !!r.kategori.model_id,
    kategoriNavn:
      oversatFelt(r.kategori.name ?? '', laesKategoriOversaettelser(r.kategori.oversaettelser), sprog, 'name') ?? '',
    fastgjort: r.fastgjort,
    paaMobil: r.paaMobil,
  }));
}
