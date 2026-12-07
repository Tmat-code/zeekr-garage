'use server';

import { revalidatePath } from 'next/cache';
import { revaliderMeldingCache } from '@/lib/melding-cache-tag';
import { revaliderForumCache } from '@/lib/forum-cache-tag';
import { supabaseServer } from '@/lib/supabase/server';
import { erModerator } from '@/lib/admin';
import { MAKS_ANTAL, FORUM_BUCKET } from '@/lib/billeder';
import { MOD_GRUND_VALUES } from '@/lib/moderering';
import { foersteUrl, normaliserUrl } from '@/lib/forum-links';
import { hentLinkPreview } from '@/lib/link-preview';
import { erForumEmne } from '@/lib/config';
import { forumFejlFraDb, meddelelseOverlapFraDb, type ForumFejl, type ForumSvar } from '@/lib/forum-fejl';
import { erSuperadmin } from '@/lib/admin';
import { gyldigPeriode, MEDDELELSE_KATEGORI, type MeddelelseInput } from '@/lib/meddelelse';
import { sendSvarMail } from '@/lib/svar-mail-send';
import {
  oversaetIndlaeg as _oversaetIndlaeg,
  sletIndlaegOversaettelser,
  type ForumOversaettelse,
} from '@/lib/forum-oversaet';

// P71: ingen handling KASTER en fejl ud til brugeren (en kastet fejl vises i
// produktion kun som Nexts generiske engelske tekst). De giver
// { ok: false, fejl: <nøgle> } tilbage, og klienten viser teksten på læserens
// sprog (lib/forum-fejl.ts). Kendte DB-fejl (raise exception, RLS) får deres egen
// nøgle; ukendte logges og vises som "Noget gik galt. Prøv igen.".
function fejlSvar(fejl: ForumFejl): { ok: false; fejl: ForumFejl } {
  return { ok: false, fejl };
}
const OK: { ok: true; data: undefined } = { ok: true, data: undefined };

function dbFejl(error: { message?: string } | null | undefined): Extract<ForumSvar<never>, { ok: false }> {
  const kendt = forumFejlFraDb(error?.message);
  // P98: overlap er en forventet afvisning (ikke en fejl) - vis hvilken meddelelse.
  const overlap = meddelelseOverlapFraDb(error?.message);
  if (overlap) return { ok: false, fejl: 'meddelelseOverlap', overlap };
  console.error(`[forum] DB-fejl${kendt ? ` (${kendt})` : ''}:`, error?.message);
  return fejlSvar(kendt ?? 'nogetGikGalt');
}

// P98: kolonnerne for en meddelelse (null = ingen). Kun staben, kun i "Nyt fra
// admin"; prøve kun superadmin og kun når MEDDELELSE_PROEVE_BRUGER (Testbrugers
// id) er sat i Coolify. DB-triggeren p98_meddelelse_vagt håndhæver det samme
// + at to rigtige meddelelser ikke overlapper.
type MeddelelseKolonner = {
  meddelelse_fra: string | null;
  meddelelse_til: string | null;
  meddelelse_kun_til: string | null;
};
async function meddelelseKolonner(
  kategoriSlug: string,
  m: MeddelelseInput | null,
): Promise<{ ok: true; kol: MeddelelseKolonner } | { ok: false; fejl: ForumFejl }> {
  if (!m) return { ok: true, kol: { meddelelse_fra: null, meddelelse_til: null, meddelelse_kun_til: null } };
  if (kategoriSlug !== MEDDELELSE_KATEGORI) return { ok: false, fejl: 'meddelelseKunNytFraAdmin' };
  if (!(await erModerator())) return { ok: false, fejl: 'kunModerator' };
  if (!gyldigPeriode(m.fra, m.til)) return { ok: false, fejl: 'meddelelseDatoer' };
  let kunTil: string | null = null;
  if (m.proeve) {
    const proeve = (process.env.MEDDELELSE_PROEVE_BRUGER ?? '').trim();
    if (!(await erSuperadmin()) || !/^[0-9a-f-]{36}$/i.test(proeve)) return { ok: false, fejl: 'ikkeTilladt' };
    kunTil = proeve;
  }
  return { ok: true, kol: { meddelelse_fra: m.fra, meddelelse_til: m.til, meddelelse_kun_til: kunTil } };
}

// Trin 3 (nordisk i18n): on-demand GIST-oversaettelse af ÉT forum-indlaeg til
// laeserens sprog (FB-stil "Oversaet"-knap). Kaldes fra ForumTraad ved klik.
// Virker ogsaa for en ANONYM laeser - selve oversaet/cache-arbejdet sker
// server-side med service-role (se lib/forum-oversaet.ts). Best-effort: fejler
// det, faar klienten originalen tilbage (uaendret), aldrig en crash.
export async function oversaetForumIndlaeg(
  postId: string,
  maalsprog: string,
): Promise<ForumOversaettelse> {
  return _oversaetIndlaeg(postId, maalsprog);
}

// P38: detektér FØRSTE http(s)-URL i et indlægs body, hent sidens Open Graph-
// snapshot (SSRF-sikkert) og cache det via RPC'en, keyet på den NORMALISEREDE
// URL. BEST-EFFORT: enhver fejl sluges, så et indlæg ALDRIG fejler på at hente
// et preview. Fås intet brugbart (blokeret/timeout/ingen OG) gemmes ok=false,
// så rendereren viser intet kort og vi ikke gen-henter den samme døde URL.
async function opdaterLinkPreview(
  sb: ReturnType<typeof supabaseServer>,
  body: string,
): Promise<void> {
  try {
    const url = foersteUrl(body);
    if (!url) return;
    const key = normaliserUrl(url);
    const preview = await hentLinkPreview(url);
    await sb.rpc('forum_saet_link_preview', {
      p_url: key,
      p_title: preview?.title ?? null,
      p_desc: preview?.description ?? null,
      p_image: preview?.image ?? null,
      p_ok: !!(preview && (preview.title || preview.image)),
    });
  } catch {
    /* best-effort: intet kort, men indlægget står */
  }
}

// Vedhæft uploadede billeder (storage-paths) til et indlæg. Validerer at hvert
// path ligger i brugerens egen mappe (<user_id>/...). RLS tjekker også ejerskab.
// offset = start-værdi for display_order (så tilføjede billeder lægger sig EFTER
// eksisterende ved redigering, i stedet for at kollidere på display_order 0..n).
async function tilfoejBilleder(
  sb: ReturnType<typeof supabaseServer>,
  postId: string,
  userId: string,
  billeder: string[],
  offset = 0,
): Promise<{ ok: false; fejl: ForumFejl } | null> {
  const rene = (billeder ?? [])
    .filter((p) => typeof p === 'string' && p.startsWith(`${userId}/`))
    .slice(0, MAKS_ANTAL);
  if (rene.length === 0) return null;
  const rows = rene.map((path, i) => ({ post_id: postId, path, display_order: offset + i }));
  const { error } = await sb.from('forum_post_images').insert(rows);
  return error ? dbFejl(error) : null;
}

// P59: er videoen en upload fra denne bruger, der venter på at blive koblet på
// et indlæg? RLS: brugeren ser kun sine egne ukoblede uploads.
// P59b: giver false i stedet for at kaste - så oprettes indlægget uden video og
// får "videoen kom ikke med"-beskeden (en kastet fejl vises i produktion kun som
// Nexts generiske engelske tekst). Fx når videoen er fjernet fra en anden fane.
async function videoKlarTilKobling(
  sb: ReturnType<typeof supabaseServer>,
  videoId: string | null,
): Promise<boolean> {
  if (!videoId) return true;
  const { data } = await sb
    .from('forum_videoer')
    .select('id, status, post_id')
    .eq('id', videoId)
    .maybeSingle();
  const klar = !!data && (data as any).status === 'uploader' && !(data as any).post_id;
  if (!klar) console.log(`[video] ikke klar til kobling: video=${videoId} raekke=${data ? `${(data as any).status}` : 'mangler'}`);
  return klar;
}

// P59: kobl videoen på det nye/rettede indlæg (status -> 'venter', arbejderen
// tager den). Giver null hvis koblingen lykkedes (eller der ingen video var),
// ellers fejl-nøglen. Ny tråd/svar: indlægget står, og P59b viser "videoen kom
// ikke med" (se videoUdfald). Ret: fejlen vises (P71: returneret, ikke kastet).
async function koblVideo(
  sb: ReturnType<typeof supabaseServer>,
  videoId: string | null,
  postId: string,
): Promise<ForumFejl | null> {
  if (!videoId) return null;
  const { error } = await sb.rpc('video_koble', { p_video: videoId, p_post: postId });
  if (!error) return null;
  console.error('[forum] video_koble:', error.message);
  return forumFejlFraDb(error.message) ?? 'nogetGikGalt';
}

// P59b (Android-test 3-12): en video var lagt helt op i R2, men tråden kom ind
// UDEN video og uden besked. Her afgøres om videoen "mangler":
//  (a) der var et videoId, men koblingen fejlede, eller
//  (b) der kom INTET videoId, men brugeren har en upload fra den seneste halve
//      time, der stadig venter på at blive koblet (= det der skete 3-12).
// I begge tilfælde fjernes de hængende uploads (arbejderen rydder R2), så
// beskeden ikke kommer igen ved næste indlæg. Altid én log-linje, når der er en
// video i spillet, så vi kan se hvad der skete i Coolify-loggen.
async function videoUdfald(
  sb: ReturnType<typeof supabaseServer>,
  hvor: 'opretTraad' | 'svar',
  userId: string,
  postId: string,
  videoId: string | null,
  koblet: boolean,
): Promise<boolean> {
  let haengende: string[] = [];
  try {
    const siden = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    const { data } = await sb
      .from('forum_videoer')
      .select('id')
      .eq('user_id', userId)
      .eq('status', 'uploader')
      .is('post_id', null)
      .gte('created_at', siden);
    haengende = ((data ?? []) as { id: string }[]).map((r) => r.id);
  } catch {
    /* best-effort: kun til log + besked */
  }
  const mangler = (!!videoId && !koblet) || (!videoId && haengende.length > 0);
  if (videoId || haengende.length > 0) {
    console.log(
      `[video] ${hvor}: bruger=${userId} indlaeg=${postId} videoId=${videoId ?? 'intet'} ` +
        `koblet=${videoId ? (koblet ? 'ja' : 'NEJ') : '-'} haengende=${haengende.length}` +
        (haengende.length ? ` (${haengende.join(',')})` : '') +
        ` -> ${mangler ? 'VIDEO MANGLER (besked vist)' : 'ok'}`,
    );
  }
  if (mangler) {
    const ryd = [...haengende, ...(videoId && !koblet ? [videoId] : [])];
    if (ryd.length) {
      await sb.from('forum_videoer').delete().in('id', ryd).is('post_id', null);
    }
  }
  return mangler;
}

// Dansk-venlig slug: æøå -> ae/oe/aa, resten normaliseres.
function slugify(s: string): string {
  const base = s
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'oe')
    .replace(/å/g, 'aa')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base || 'traad';
}

function revalider(kategoriSlug: string, traadSlug?: string) {
  // P49: de cachede forum-opslag (lib/forum-cache.ts) - nyt indhold vises med det samme.
  revaliderForumCache();
  revalidatePath('/forum');
  revalidatePath(`/forum/${kategoriSlug}`);
  if (traadSlug) revalidatePath(`/forum/${kategoriSlug}/${traadSlug}`);
  // Værkstedet viser også forum-aktivitet/moderering.
  revalidatePath('/admin/forum');
  revalidatePath('/admin');
}

// Opret tråd -> returnér URL til den nye tråd (klienten navigerer dertil).
export async function opretTraad(
  kategoriSlug: string,
  title: string,
  body: string,
  billeder: string[] = [],
  emne: string | null = null,
  videoId: string | null = null,
  meddelelse: MeddelelseInput | null = null,
): Promise<ForumSvar<string>> {
  const sb = supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return fejlSvar('logIndOpret');

  const t = title.trim();
  const b = body.trim();
  if (t.length < 3) return fejlSvar('sigendeTitel');
  if (t.length > 160) return fejlSvar('titelForLang');
  if (!b) return fejlSvar('skrivAabning');
  if (b.length > 10000) return fejlSvar('indlaegForLangt');

  const { data: kat } = await sb
    .from('forum_categories')
    .select('id, is_locked, model_id')
    .eq('slug', kategoriSlug)
    .single();
  if (!kat) return fejlSvar('kategoriFindesIkke');

  // P50: i et modelforum er emnet påkrævet og skal være et af de 10; i et
  // generelt rum gemmes intet emne. (DB-triggeren håndhæver det samme.)
  let emneVaerdi: string | null = null;
  if (kat.model_id) {
    if (!emne) return fejlSvar('emneMangler');
    if (!erForumEmne(emne)) return fejlSvar('emneUgyldigt');
    emneVaerdi = emne;
  }

  // P98: meddelelse (flueben + periode) - afvises før tråden oprettes.
  const md = await meddelelseKolonner(kategoriSlug, meddelelse);
  if (!md.ok) return fejlSvar(md.fejl);
  const mdKol = meddelelse ? md.kol : {};

  const videoKlar = await videoKlarTilKobling(sb, videoId);

  const slug = `${slugify(t)}-${Math.random().toString(36).slice(2, 8)}`;

  const { data: traad, error } = await sb
    .from('forum_threads')
    .insert({ category_id: kat.id, author_id: user.id, title: t, slug, emne: emneVaerdi, ...mdKol })
    .select('id, slug')
    .single();
  if (error || !traad) return dbFejl(error);

  const { data: aabning, error: pe } = await sb
    .from('forum_posts')
    .insert({ thread_id: traad.id, author_id: user.id, body: b, is_opening: true })
    .select('id')
    .single();
  if (pe || !aabning) {
    // Ryd op, så vi ikke efterlader en tom tråd (RLS: egen tråd).
    await sb.from('forum_threads').delete().eq('id', traad.id);
    revaliderForumCache(); // P49: hvis tråden nåede at blive cachet i mellemtiden
    return dbFejl(pe);
  }

  // En billed-fejl her vises ikke: tråden står allerede (som før P71).
  await tilfoejBilleder(sb, aabning.id, user.id, billeder);
  const koblet = videoKlar && (await koblVideo(sb, videoId, aabning.id)) === null;
  const videoMangler = await videoUdfald(sb, 'opretTraad', user.id, aabning.id, videoId, koblet);
  await opdaterLinkPreview(sb, b);

  revalider(kategoriSlug, traad.slug);
  // P59b: tråd-siden viser "videoen kom ikke med", når ?video=mangler står på.
  return { ok: true, data: `/forum/${kategoriSlug}/${traad.slug}${videoMangler ? '?video=mangler' : ''}` };
}

// Svar på en tråd.
export async function svar(
  threadId: string,
  kategoriSlug: string,
  traadSlug: string,
  body: string,
  billeder: string[] = [],
  svarTilPostId: string | null = null,
  videoId: string | null = null,
): Promise<ForumSvar<{ videoMangler: boolean }>> {
  const sb = supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return fejlSvar('logIndSvar');
  const b = body.trim();
  const harBilleder = (billeder ?? []).length > 0;
  if (!b && !harBilleder && !videoId) return fejlSvar('skrivSvarEllerBillede');
  if (b.length > 10000) return fejlSvar('svarForLangt');
  const videoKlar = await videoKlarTilKobling(sb, videoId);
  // Et svar der kun består af videoen: uden video er der intet at sende. Fejlen
  // RETURNERES (en kastet fejl vises i produktion som Nexts generiske tekst).
  if (!videoKlar && !b && !harBilleder) return fejlSvar('video:findes-ikke');

  // Ét niveau (FB-stil): fladebalancér målet til et top-niveau-anker, så svaret
  // lander indrykket lige under det, man svarer på.
  //  - mål = åbning eller et top-svar  -> undersvar under det (anker = målet)
  //  - mål = et undersvar              -> undersvar under SAMME anker + "@Navn" til målets forfatter
  let parentId: string | null = null;
  let replyToAuthor: string | null = null;
  if (svarTilPostId) {
    const { data: maal } = await sb
      .from('forum_posts')
      .select('id, thread_id, parent_id, author_id')
      .eq('id', svarTilPostId)
      .single();
    if (!maal || maal.thread_id !== threadId) {
      return fejlSvar('svarMaalFindesIkke');
    }
    if (!maal.parent_id) {
      parentId = maal.id; // åbning eller top-svar: anker = målet
    } else {
      parentId = maal.parent_id; // undersvar: flad ud til ankeret
      replyToAuthor = maal.author_id ?? null;
    }
  }

  const { data: post, error } = await sb
    .from('forum_posts')
    .insert({
      thread_id: threadId,
      author_id: user.id,
      body: b,
      parent_id: parentId,
      reply_to_author: replyToAuthor,
    })
    .select('id')
    .single();
  if (error || !post) return dbFejl(error);

  await tilfoejBilleder(sb, post.id, user.id, billeder);
  const koblet = videoKlar && (await koblVideo(sb, videoId, post.id)) === null;
  const videoMangler = await videoUdfald(sb, 'svar', user.id, post.id, videoId, koblet);
  await opdaterLinkPreview(sb, b);
  revalider(kategoriSlug, traadSlug);
  // P73: mail til trådens forfatter (databasen afgør om). Ventes ikke på -
  // svaret er gemt, og mailen må aldrig forsinke eller vælte det.
  void sendSvarMail(post.id);
  return { ok: true, data: { videoMangler } };
}

// Ret et indlæg (RLS: egen eller moderator) - tekst OG billeder.
// fjernPaths = eksisterende billed-paths der skal fjernes; nyeBilleder = netop
// uploadede paths der skal tilføjes. Begge er valgfrie, så ren tekst-redigering
// er uændret.
export async function retIndlaeg(
  postId: string,
  kategoriSlug: string,
  traadSlug: string,
  body: string,
  fjernPaths: string[] = [],
  nyeBilleder: string[] = [],
  fjernVideo = false,
  nyVideoId: string | null = null,
): Promise<ForumSvar> {
  const sb = supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return fejlSvar('logIndRet');

  const b = body.trim();
  if (b.length > 10000) return fejlSvar('indlaegForLangt');

  // Hent indlægget + dets nuværende billeder (til at validere resulterende antal
  // og til at beregne display_order-offset for de tilføjede).
  const { data: post } = await sb
    .from('forum_posts')
    .select('is_opening, author_id, forum_post_images ( path ), forum_videoer ( id )')
    .eq('id', postId)
    .maybeSingle();
  if (!post) return fejlSvar('indlaegFindesIkke');

  const nuvaerende: string[] = ((post as any).forum_post_images ?? []).map((i: any) => i.path);
  const tilFjernelse = (fjernPaths ?? []).filter((p) => nuvaerende.includes(p));
  const beholdte = nuvaerende.filter((p) => !tilFjernelse.includes(p));

  // Nye billeder må kun fylde den resterende plads op til MAKS_ANTAL.
  const plads = Math.max(0, MAKS_ANTAL - beholdte.length);
  const tilfoejes = (nyeBilleder ?? []).slice(0, plads);
  const resterende = beholdte.length + tilfoejes.length;

  // P59: videoen. Kun forfatteren kan tilføje en (RPC'en tjekker det også).
  const vRaa = (post as any).forum_videoer;
  const eksisterendeVideo: string | null = (Array.isArray(vRaa) ? vRaa[0]?.id : vRaa?.id) ?? null;
  const fjernV = !!fjernVideo && !!eksisterendeVideo;
  const nyV = nyVideoId && (!eksisterendeVideo || fjernV) && (post as any).author_id === user.id ? nyVideoId : null;
  if (nyV && !(await videoKlarTilKobling(sb, nyV))) return fejlSvar('video:findes-ikke');
  const harVideoEfter = (!!eksisterendeVideo && !fjernV) || !!nyV;

  if ((post as any).is_opening && !b) return fejlSvar('aabningSkalHaveTekst');
  if (!b && resterende === 0 && !harVideoEfter) return fejlSvar('skrivNogetEllerBehold');

  // 1) Tekst (edited-markering).
  const { error: ue } = await sb
    .from('forum_posts')
    .update({ body: b, edited: true })
    .eq('id', postId);
  if (ue) return dbFejl(ue);

  // 2) Fjern valgte eksisterende billeder: først DB-rækken (RLS: eget/moderator),
  //    derefter best-effort selve storage-filen (forældreløse filer ryddes i P9).
  if (tilFjernelse.length > 0) {
    const { error: de } = await sb
      .from('forum_post_images')
      .delete()
      .eq('post_id', postId)
      .in('path', tilFjernelse);
    if (de) return dbFejl(de);
    try {
      await sb.storage.from(FORUM_BUCKET).remove(tilFjernelse);
    } catch {
      /* ignoreres - forældreløs fil kan ryddes senere (P9) */
    }
  }

  // 3) Tilføj nye billeder EFTER de beholdte (display_order-offset).
  if (tilfoejes.length > 0) {
    const bf = await tilfoejBilleder(sb, postId, user.id, tilfoejes, beholdte.length);
    if (bf) return bf;
  }

  // 4) P59: fjern videoen (RLS: egen/moderator; filerne i R2 ryddes af arbejderen
  //    via slettelisten) og/eller kobl en ny på.
  if (fjernV) {
    const { error: ve } = await sb.from('forum_videoer').delete().eq('post_id', postId);
    if (ve) return dbFejl(ve);
  }
  if (nyV) {
    const vf = await koblVideo(sb, nyV, postId);
    if (vf) return fejlSvar(vf);
  }

  // Redigering kan have ændret body'ens første URL -> genhent snapshottet.
  await opdaterLinkPreview(sb, b);

  revalider(kategoriSlug, traadSlug);
  return OK;
}

// P81: ret trådens titel. Forfatteren eller en moderator. Adressen (slug)
// ændres IKKE, så gamle links virker. Stab-rettelser logges af zz_audit;
// DB-værnet (forum_traad_forfatter_vaern) lader forfatteren kun rette titel/emne.
export async function retTitel(
  threadId: string,
  kategoriSlug: string,
  traadSlug: string,
  titel: string,
): Promise<ForumSvar> {
  const sb = supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return fejlSvar('logIndRet');

  const t = titel.trim();
  if (t.length < 3) return fejlSvar('sigendeTitel');
  if (t.length > 160) return fejlSvar('titelForLang');

  const { data: traad } = await sb
    .from('forum_threads')
    .select('id, author_id, title, is_removed')
    .eq('id', threadId)
    .maybeSingle();
  if (!traad || (traad as any).is_removed) return fejlSvar('traadFindesIkke');
  if ((traad as any).title === t) return OK;
  if ((traad as any).author_id !== user.id && !(await erModerator())) return fejlSvar('ikkeTilladt');

  const { data: rettet, error } = await sb
    .from('forum_threads')
    .update({ title: t })
    .eq('id', threadId)
    .select('id');
  if (error) return dbFejl(error);
  if (!rettet || rettet.length === 0) return fejlSvar('ikkeTilladt');
  revalider(kategoriSlug, traadSlug);
  return OK;
}

// Fjern et indlæg (soft-remove; RLS: egen eller moderator).
// P9-beslutning: soft-remove er reversibelt (is_removed kan sættes false igen) og
// BEHOLDER bevidst forum_post_images-rækkerne + storage-filerne, så et evt.
// gendannet indlæg ikke får brudte billeder. Vi destruerer altså IKKE filer her.
// Ægte forældreløse forum-filer (compose-/editor-fortryd) ryddes af admin-sweep'et
// i Værkstedet (taelForaeldreloeseFiler/rydForaeldreloeseFiler, lib/storage-oprydning.ts).
export async function fjernIndlaeg(
  postId: string,
  kategoriSlug: string,
  traadSlug: string,
): Promise<ForumSvar> {
  const sb = supabaseServer();
  const { error } = await sb.from('forum_posts').update({ is_removed: true }).eq('id', postId);
  if (error) return dbFejl(error);
  // Slet-ved-fjern: ryd evt. cachede oversaettelser af indlaegget (best-effort).
  await sletIndlaegOversaettelser(postId);
  revalider(kategoriSlug, traadSlug);
  return OK;
}

// --- Moderering af tråd (kun moderator/admin) ---
export async function saetFastgjort(
  threadId: string,
  kategoriSlug: string,
  traadSlug: string,
  vaerd: boolean,
): Promise<ForumSvar> {
  if (!(await erModerator())) return fejlSvar('kunModerator');
  const sb = supabaseServer();
  const { error } = await sb.from('forum_threads').update({ is_pinned: vaerd }).eq('id', threadId);
  if (error) return dbFejl(error);
  revalider(kategoriSlug, traadSlug);
  return OK;
}

export async function saetLaast(
  threadId: string,
  kategoriSlug: string,
  traadSlug: string,
  vaerd: boolean,
): Promise<ForumSvar> {
  if (!(await erModerator())) return fejlSvar('kunModerator');
  const sb = supabaseServer();
  const { error } = await sb.from('forum_threads').update({ is_locked: vaerd }).eq('id', threadId);
  if (error) return dbFejl(error);
  revalider(kategoriSlug, traadSlug);
  return OK;
}

// P98: slå meddelelsen til/fra eller ret perioden på en tråd i "Nyt fra admin"
// (null = slå fra: linjen forsvinder for alle med det samme).
export async function saetMeddelelse(
  threadId: string,
  kategoriSlug: string,
  traadSlug: string,
  meddelelse: MeddelelseInput | null,
): Promise<ForumSvar> {
  if (!(await erModerator())) return fejlSvar('kunModerator');
  const md = await meddelelseKolonner(kategoriSlug, meddelelse);
  if (!md.ok) return fejlSvar(md.fejl);
  const sb = supabaseServer();
  const { error } = await sb.from('forum_threads').update(md.kol).eq('id', threadId);
  if (error) return dbFejl(error);
  revalider(kategoriSlug, traadSlug);
  revalidatePath('/', 'layout'); // linjen øverst på alle sider
  return OK;
}

// P50: skift emne på en tråd i et modelforum. Moderator eller trådens forfatter.
// Emnet kan kun skiftes til et andet af de 10 - aldrig fjernes (DB-triggeren
// afviser også null, så forfatteren heller ikke kan gøre det direkte).
export async function saetEmne(
  threadId: string,
  kategoriSlug: string,
  traadSlug: string,
  emne: string,
): Promise<ForumSvar> {
  const sb = supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return fejlSvar('emneKunForfatterEllerMod');
  if (!erForumEmne(emne)) return fejlSvar('emneUgyldigt');

  const { data: traad } = await sb
    .from('forum_threads')
    .select('id, author_id, is_removed, kategori:forum_categories ( model_id )')
    .eq('id', threadId)
    .maybeSingle();
  if (!traad || (traad as any).is_removed) return fejlSvar('emneKunForfatterEllerMod');
  if (!(traad as any).kategori?.model_id) return fejlSvar('emneKunModelfora');
  const erForfatter = (traad as any).author_id === user.id;
  if (!erForfatter && !(await erModerator())) return fejlSvar('emneKunForfatterEllerMod');

  const { data: rettet, error } = await sb
    .from('forum_threads')
    .update({ emne })
    .eq('id', threadId)
    .select('id');
  if (error) return dbFejl(error);
  if (!rettet || rettet.length === 0) return fejlSvar('emneKunForfatterEllerMod');
  revalider(kategoriSlug, traadSlug);
  return OK;
}

// --- P21: moderering med begrundelse + officiel besked + rapport-kø ---
// De tidligere stumme fjern-handlinger (ren is_removed-update) er afløst af de
// atomiske RPC'er mod_fjern_traad / mod_fjern_indlaeg (handling + audit-log +
// notifikation til forfatteren i ÉN transaktion). Brugerens egen sletning af
// EGET indlæg kører stadig via den plaine fjernIndlaeg ovenfor (ingen grund,
// ingen notifikation - det er ikke moderering).

// Bruger rapporterer forum-indhold: en tråd (threadId, typisk åbnings-indlægget)
// eller et konkret indlæg (postId). RLS sikrer reporter_id = mig + kilde=bruger.
export async function rapporterForum(
  threadId: string | null,
  postId: string | null,
  reason: string,
): Promise<ForumSvar> {
  const sb = supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return fejlSvar('logIndRapporter');
  if (!threadId && !postId) return fejlSvar('ingenReference');
  if (!MOD_GRUND_VALUES.includes(reason)) return fejlSvar('ugyldigGrund');

  const { error } = await sb.from('forum_reports').insert({
    reporter_id: user.id,
    thread_id: threadId,
    post_id: postId,
    reason,
  });
  if (error) return dbFejl(error);
  revalidatePath('/admin/forum');
  return OK;
}

// Moderator: fjern tråd MED grund (RPC = soft-remove + log + notif atomisk).
// p_report_id markerer den udløsende rapport håndteret i samme transaktion.
export async function modFjernTraad(
  threadId: string,
  kategoriSlug: string,
  grund: string,
  fritekst?: string,
  reportId?: string,
): Promise<ForumSvar> {
  const sb = supabaseServer();
  const { error } = await sb.rpc('mod_fjern_traad', {
    p_thread_id: threadId,
    p_grund: grund,
    p_fritekst: fritekst ?? null,
    p_report_id: reportId ?? null,
  });
  if (error) return dbFejl(error);
  revalider(kategoriSlug);
  return OK;
}

// Moderator: fjern indlæg MED grund (RPC = soft-remove + log + notif atomisk).
export async function modFjernIndlaeg(
  postId: string,
  kategoriSlug: string,
  traadSlug: string,
  grund: string,
  fritekst?: string,
  reportId?: string,
): Promise<ForumSvar> {
  const sb = supabaseServer();
  const { error } = await sb.rpc('mod_fjern_indlaeg', {
    p_post_id: postId,
    p_grund: grund,
    p_fritekst: fritekst ?? null,
    p_report_id: reportId ?? null,
  });
  if (error) return dbFejl(error);
  // Slet-ved-fjern: ryd evt. cachede oversaettelser af indlaegget (best-effort).
  await sletIndlaegOversaettelser(postId);
  revalider(kategoriSlug, traadSlug);
  return OK;
}

// Moderator: fjern en brugers upassende avatar MED grund (RPC = nulstil
// avatar_path + log + notif atomisk; selve filen ryddes af P9-sweepet). P22.
export async function modFjernAvatar(
  userId: string,
  kategoriSlug: string,
  traadSlug: string,
  grund: string,
  fritekst?: string,
  reportId?: string,
): Promise<ForumSvar> {
  const sb = supabaseServer();
  const { error } = await sb.rpc('mod_fjern_avatar', {
    p_user_id: userId,
    p_grund: grund,
    p_fritekst: fritekst ?? null,
    p_report_id: reportId ?? null,
  });
  if (error) return dbFejl(error);
  revaliderMeldingCache(); // P53: avataren vises også i meldingernes kommentarer
  revalider(kategoriSlug, traadSlug);
  return OK;
}

// Moderator: advar/kontakt en bruger (uafhængigt af en konkret tråd).
export async function modAdvarBruger(
  userId: string,
  grund: string,
  fritekst?: string,
  reportId?: string,
): Promise<ForumSvar> {
  const sb = supabaseServer();
  const { error } = await sb.rpc('mod_advar_bruger', {
    p_user_id: userId,
    p_grund: grund,
    p_fritekst: fritekst ?? null,
    p_report_id: reportId ?? null,
  });
  if (error) return dbFejl(error);
  revalidatePath('/admin/forum');
  return OK;
}

// Moderator: afvis en rapport (markér håndteret uden en indholds-handling).
export async function afvisRapport(reportId: string): Promise<ForumSvar> {
  if (!(await erModerator())) return fejlSvar('kunModerator');
  const sb = supabaseServer();
  const { error } = await sb.from('forum_reports').update({ handled: true }).eq('id', reportId);
  if (error) return dbFejl(error);
  revalidatePath('/admin/forum');
  return OK;
}
