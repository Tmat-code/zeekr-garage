import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseServer, hentBruger } from '@/lib/supabase/server';
import { MODEL_FALLBACK, type Severity, type Status, type IssueType } from '@/lib/config';
import { meldBilledeUrl, avatarUrl } from '@/lib/billeder';
import { erKildesprog } from '@/lib/kildesprog';
import { lokaliserTekst } from '@/lib/forum-kategori-i18n';
import { rensOversaettelser, OVERSAETTELSE_MAKS_BESKED, type Oversaettelser } from '@/lib/i18n/indhold';
import type { UiSprog } from '@/lib/i18n/sprog';
import type { IssueRow, Model, Kommentar, VariantMap, MinBil, GarageBil } from '@/lib/types';

// Fælles select + mapper, så board og detalje-side viser det samme.
const ISSUE_SELECT_UDEN_SPROG: string = `id, type, title, description, category, severity, status, software_version, created_at,
       legacy_stemmer,
       issue_models ( models ( id, slug, name, platform ) ),
       issue_images ( path, display_order ),
       confirmations ( count ),
       comments ( count )`;
// U3b: + kildesprog. Fejler opslaget (kolonnen findes ikke endnu - migrationen
// ikke kørt), bruges select'en uden, og alt behandles som dansk.
const ISSUE_SELECT: string = `id, type, title, description, category, severity, status, software_version, created_at,
       legacy_stemmer, sprog,
       issue_models ( models ( id, slug, name, platform ) ),
       issue_images ( path, display_order ),
       confirmations ( count ),
       comments ( count )`;

// P43: + sammenlagt_i (skjulte dubletter) + legacy_bugherrer_id (en importeret
// melding kan ikke være dubletten før cutover). Fejler opslaget (migrationen
// ikke kørt), falder vi tilbage til U3b-select'en - så er intet sammenlagt endnu.
const ISSUE_SELECT_P43: string = `id, type, title, description, category, severity, status, software_version, created_at,
       legacy_stemmer, sprog, sammenlagt_i, legacy_bugherrer_id,
       issue_models ( models ( id, slug, name, platform ) ),
       issue_images ( path, display_order ),
       confirmations ( count ),
       comments ( count )`;

function mapIssue(row: any): IssueRow {
  const models = (row.issue_models ?? [])
    .map((im: any) => im.models)
    .filter(Boolean)
    .map((m: any) => ({ id: m.id, slug: m.slug, name: m.name, platform: m.platform }));
  const liveConf = Array.isArray(row.confirmations) ? (row.confirmations[0]?.count ?? 0) : 0;
  // Vist stemmetal = live konto-bekræftelser + importeret legacy-baseline.
  const confirmations = liveConf + (row.legacy_stemmer ?? 0);
  const comments = Array.isArray(row.comments) ? (row.comments[0]?.count ?? 0) : 0;
  const billeder = ((row.issue_images ?? []) as any[])
    .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
    .map((im: any) => meldBilledeUrl(im.path));
  return {
    id: row.id,
    type: (row.type ?? 'fejl') as IssueType,
    title: row.title,
    description: row.description,
    category: row.category,
    severity: row.severity as Severity,
    status: row.status as Status,
    created_at: row.created_at,
    models,
    confirmations,
    comments,
    software_version: row.software_version ?? null,
    billeder,
    sprog: erKildesprog(row.sprog) ? row.sprog : 'da',
    titler: {},
    sammenlagtI: row.sammenlagt_i ?? null,
    importeret: row.legacy_bugherrer_id != null,
  };
}

// --- Modeller ---
// Returnerer KUN modeller i omloeb. Arkiverede modeller (P18) er ude af alle
// "vaelg model"-lister (Min garage, signup, /meld, board-filter) - men bevares
// paa eksisterende biler/bekraeftelser og i rapporten (historik intakt).
export async function getModels(): Promise<Model[]> {
  const sb = supabaseServer();
  let { data, error } = await sb
    .from('models')
    .select('id, slug, name, platform, display_order')
    .eq('archived', false)
    .order('display_order', { ascending: true });

  // archived-kolonnen findes maaske ikke endnu (foer P18-migrationen er koert i
  // Studio). Fald tilbage til ufiltreret, saa de offentlige sider ikke braekker
  // i vinduet mellem deploy og migration (intet er arkiveret foer migrationen
  // alligevel, da arkiverings-RPC'en ogsaa foerst findes derefter).
  if (error) {
    ({ data, error } = await sb
      .from('models')
      .select('id, slug, name, platform, display_order')
      .order('display_order', { ascending: true }));
  }

  if (error || !data || data.length === 0) {
    // Fallback hvis DB ikke kan naas - siden virker stadig.
    return MODEL_FALLBACK.map((m, i) => ({
      id: m.slug,
      slug: m.slug,
      name: m.name,
      platform: m.platform,
      display_order: (i + 1) * 10,
    }));
  }
  return data as Model[];
}

// --- Fejl (issues) med koblede modeller + optalte bekraeftelser ---
// P43: sammenlagte dubletter (sammenlagt_i sat) er skjult overalt - board,
// forside, /meld-dublet-tjekket og Værkstedets liste.
// P53: valgfri klient - lib/melding-cache.ts kalder med den cookie-løse
// anon-klient (RLS: issues & co. er select-for-alle, så svaret er ens for alle).
export async function getIssues(klient?: SupabaseClient): Promise<IssueRow[]> {
  const sb = klient ?? supabaseServer();
  let { data, error } = await sb
    .from('issues')
    .select(ISSUE_SELECT_P43)
    .is('sammenlagt_i', null)
    .order('created_at', { ascending: false });
  if (error) {
    ({ data, error } = await sb
      .from('issues')
      .select(ISSUE_SELECT)
      .order('created_at', { ascending: false }));
  }
  if (error) {
    ({ data, error } = await sb
      .from('issues')
      .select(ISSUE_SELECT_UDEN_SPROG)
      .order('created_at', { ascending: false }));
  }

  if (error || !data) return [];
  return data.map(mapIssue);
}

// --- Enkelt melding (til detalje-siden) ---
// Henter OGSÅ en sammenlagt dublet (siden viser så "Lagt sammen med ..." + link).
export async function getIssueDetalje(id: string, klient?: SupabaseClient): Promise<IssueRow | null> {
  const sb = klient ?? supabaseServer();
  let { data, error } = await sb.from('issues').select(ISSUE_SELECT_P43).eq('id', id).single();
  if (error && error.code !== 'PGRST116') {
    ({ data, error } = await sb.from('issues').select(ISSUE_SELECT).eq('id', id).single());
  }
  if (error && error.code !== 'PGRST116') {
    ({ data, error } = await sb.from('issues').select(ISSUE_SELECT_UDEN_SPROG).eq('id', id).single());
  }
  if (error || !data) return null;
  return mapIssue(data);
}

// --- Brugerens egen bil (til ét-kliks "mig med") ---
export async function getMyCar(): Promise<MinBil | null> {
  const sb = supabaseServer();
  const user = await hentBruger(); // P49: ét GoTrue-kald pr. request
  if (!user) return null;

  const { data } = await sb
    .from('profiles')
    .select(
      'car_model_id, car_variant_id, model:models!profiles_car_model_id_fkey ( name ), variant:variants!profiles_car_variant_id_fkey ( name )',
    )
    .eq('id', user.id)
    .single();

  if (!data?.car_model_id) return null;
  return {
    modelId: data.car_model_id,
    variantId: data.car_variant_id ?? null,
    modelName: (data as any).model?.name ?? '',
    variantName: (data as any).variant?.name ?? null,
  };
}

// --- Alle brugerens biler (til multi-model "mig med") ---
export async function getMyCars(): Promise<GarageBil[]> {
  const sb = supabaseServer();
  const user = await hentBruger(); // P49: ét GoTrue-kald pr. request
  if (!user) return [];

  const { data } = await sb
    .from('cars')
    .select(
      'id, model_id, variant_id, model:models!cars_model_id_fkey ( name ), variant:variants!cars_variant_id_fkey ( name )',
    )
    .eq('owner_id', user.id)
    .order('created_at', { ascending: true });

  return ((data ?? []) as any[]).map((r) => ({
    carId: r.id,
    modelId: r.model_id,
    variantId: r.variant_id ?? null,
    modelName: r.model?.name ?? '',
    variantName: r.variant?.name ?? null,
  }));
}

// --- Mit visningsnavn (det der vises som forfatter overalt) ---
export async function getMitNavn(): Promise<string> {
  const sb = supabaseServer();
  const user = await hentBruger(); // P49: ét GoTrue-kald pr. request
  if (!user) return '';

  const { data } = await sb
    .from('profiles')
    .select('display_name')
    .eq('id', user.id)
    .single();

  return (data as any)?.display_name ?? '';
}

// --- Mit profilbillede (avatar) - rå storage-path, eller null (P22) ---
export async function getMitAvatar(): Promise<string | null> {
  const sb = supabaseServer();
  const user = await hentBruger(); // P49: ét GoTrue-kald pr. request
  if (!user) return null;

  const { data } = await sb
    .from('profiles')
    .select('avatar_path')
    .eq('id', user.id)
    .single();

  return (data as any)?.avatar_path ?? null;
}

// --- Varianter pr. model (til "mig med"-flowet) ---
export async function getVarianter(): Promise<VariantMap> {
  const sb = supabaseServer();
  const { data } = await sb
    .from('variants')
    .select('id, name, model_id')
    .order('display_order', { ascending: true });
  const map: VariantMap = {};
  for (const r of (data ?? []) as any[]) {
    (map[r.model_id] ??= []).push({ id: r.id, name: r.name });
  }
  return map;
}

// --- Variant-fordeling på en melding (til detalje-siden) ---
export async function getVariantFordeling(
  issueId: string,
  klient?: SupabaseClient,
): Promise<{ navn: string | null; antal: number }[]> {
  const sb = klient ?? supabaseServer();
  const [{ data: live }, { data: issue }] = await Promise.all([
    sb.from('confirmations').select('variant_id, variants ( name )').eq('issue_id', issueId),
    sb.from('issues').select('legacy_biler').eq('id', issueId).single(),
  ]);

  // Nøgle '' = uden variant (vises som t.melding.udenVariant på læserens sprog).
  const m = new Map<string, number>();
  for (const r of (live ?? []) as any[]) {
    const navn = r.variants?.name ?? '';
    m.set(navn, (m.get(navn) ?? 0) + 1);
  }
  // Importeret legacy-fordeling lægges oveni.
  for (const b of ((issue?.legacy_biler ?? []) as any[])) {
    if (b?.variant) m.set(b.variant, (m.get(b.variant) ?? 0) + Number(b.n ?? 0));
  }

  return [...m.entries()]
    .map(([navn, antal]) => ({ navn: navn || null, antal }))
    .sort((a, b) => b.antal - a.antal);
}

// --- Kommentarer på en melding ("Byggemøde") ---
export async function getComments(issueId: string, klient?: SupabaseClient): Promise<Kommentar[]> {
  const sb = klient ?? supabaseServer();
  const { data, error } = await sb
    .from('comments')
    .select(
      'id, body, is_solution, created_at, author_id, author_navn, profiles ( display_name, avatar_path )',
    )
    .eq('issue_id', issueId)
    .order('created_at', { ascending: true });

  if (error || !data) return [];
  return (data as any[]).map((r) => ({
    id: r.id,
    body: r.body,
    is_solution: r.is_solution,
    created_at: r.created_at,
    author_id: r.author_id,
    author_navn: r.profiles?.display_name ?? r.author_navn ?? null,
    author_avatar: r.profiles?.avatar_path ? avatarUrl(r.profiles.avatar_path) : null,
  }));
}

// --- Den aktuelle brugers egne bekraeftelser pr. melding (antal egne biler) ---
// issue_id -> hvor mange af MINE biler der har bekraeftet meldingen. Bruges
// til "stemt"-markering (antal > 0) og til praecis optimistisk optaelling naar
// man bekraefter/fjerner med flere biler.
export async function getMyConfirmedCounts(): Promise<Record<string, number>> {
  const sb = supabaseServer();
  const user = await hentBruger(); // P49: ét GoTrue-kald pr. request
  if (!user) return {};

  const { data } = await sb
    .from('confirmations')
    .select('issue_id')
    .eq('user_id', user.id);

  const counts: Record<string, number> = {};
  for (const r of (data ?? []) as any[]) {
    counts[r.issue_id] = (counts[r.issue_id] ?? 0) + 1;
  }
  return counts;
}

// --- Aktuel bruger (login-tilstand i header m.m.) ---
export async function getCurrentUser() {
  const user = await hentBruger(); // P49: ét GoTrue-kald pr. request
  return user;
}

// --- Forside-besked (banner) ---
// U7: sv/en i `oversaettelser` ({sv:{message}, en:{message}}), tomt = dansk.
export type ForsideBesked = {
  message: string;
  active: boolean;
  oversaettelser: Oversaettelser<'message'>;
};

// Til admin-editoren: raa raekke uanset active. Uden U7-kolonnen (migration
// ikke koert) hentes uden - saa virker banneret paa dansk.
export async function getForsideBeskedRaw(): Promise<ForsideBesked> {
  const sb = supabaseServer();
  const hent = (cols: string) => sb.from('site_announcement').select(cols).eq('id', 1).maybeSingle();
  let { data, error } = await hent('message, active, oversaettelser'); // i18n-ok (kolonner)
  if (error && String(error.message ?? '').includes('oversaettelser')) ({ data } = await hent('message, active')); // i18n-ok (kolonner)
  const r = (data ?? {}) as any;
  return {
    message: r.message ?? '',
    active: r.active ?? false,
    oversaettelser: rensOversaettelser(r.oversaettelser, ['message'], OVERSAETTELSE_MAKS_BESKED),
  };
}

// --- P62: planlagte forside-beskeder (site_announcements) ---
// Flere beskeder med start + valgfri slut. Kun ÉN vises: den der kører nu og
// startede senest ("nyeste start vinder"). Beregnes ved hver visning ud fra
// tiden - forsiden er ikke cachet, så skiftet sker af sig selv til tiden.
export type PlanlagtBesked = {
  id: string;
  message: string;
  oversaettelser: Oversaettelser<'message'>;
  starter: string; // ISO (UTC)
  slutter: string | null; // null = ingen slut
};

function tilPlanlagt(r: any): PlanlagtBesked {
  return {
    id: r.id,
    message: r.message ?? '',
    oversaettelser: rensOversaettelser(r.oversaettelser, ['message'], OVERSAETTELSE_MAKS_BESKED),
    starter: r.starter,
    slutter: r.slutter ?? null,
  };
}

// Mangler tabellen (migrationen ikke kørt), bruges den gamle enkelt-besked.
function tabelMangler(error: any): boolean {
  const t = `${error?.code ?? ''} ${error?.message ?? ''}`;
  return t.includes('42P01') || t.includes('PGRST205') || t.includes('site_announcements');
}

// Til Værkstedet (admin): alle beskeder. RLS giver kun admin de kommende/udløbne.
export async function getForsideBeskeder(): Promise<{ beskeder: PlanlagtBesked[]; klar: boolean }> {
  const sb = supabaseServer();
  const { data, error } = await sb
    .from('site_announcements')
    .select('id, message, oversaettelser, starter, slutter') // i18n-ok (kolonner)
    .order('starter', { ascending: false });
  if (error) return { beskeder: [], klar: !tabelMangler(error) };
  return { beskeder: (data ?? []).map(tilPlanlagt), klar: true };
}

// Til forsiden: den besked der kører nu (nyeste start), på læserens sprog;
// tomt sv/en-felt = dansk. null = intet banner.
export async function getForsideBesked(sprog: UiSprog = 'da'): Promise<string | null> {
  const sb = supabaseServer();
  const nu = new Date().toISOString();
  const { data, error } = await sb
    .from('site_announcements')
    .select('id, message, oversaettelser, starter, slutter') // i18n-ok (kolonner)
    .lte('starter', nu)
    .or(`slutter.is.null,slutter.gt."${nu}"`)
    .order('starter', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(1);
  if (error) {
    if (!tabelMangler(error)) return null;
    const b = await getForsideBeskedRaw(); // før migrationen: den gamle singleton
    if (!b.active || !b.message.trim()) return null;
    return lokaliserTekst(b.message, b.oversaettelser, 'message', sprog, OVERSAETTELSE_MAKS_BESKED);
  }
  const r = data?.[0];
  if (!r || !String(r.message ?? '').trim()) return null;
  const b = tilPlanlagt(r);
  return lokaliserTekst(b.message, b.oversaettelser, 'message', sprog, OVERSAETTELSE_MAKS_BESKED);
}
