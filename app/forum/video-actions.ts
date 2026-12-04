'use server';

import { supabaseServer } from '@/lib/supabase/server';
import { revaliderForumCache } from '@/lib/forum-cache-tag';
import {
  afbrydMultipart,
  afslutMultipart,
  listDele,
  originalStoerrelse,
  signeretDelUrl,
  startMultipart,
  videoSlaaetTil,
} from '@/lib/video-server';
import { mapVideo, VIDEO_KOLONNER } from '@/lib/forum';
import {
  antalDele,
  delStoerrelse,
  VIDEO_MAKS_BYTES,
  videoFejlNoegle,
  videoFingeraftryk,
  type VideoFejl,
} from '@/lib/video';
import type { ForumVideo } from '@/lib/types';

// P59: server-actions til video-upload. Fejl RETURNERES som nøgler (U5-mønstret),
// så klienten viser dem på læserens sprog.

type Svar<T> = { ok: true; data: T } | { ok: false; fejl: VideoFejl };

// Start en upload: tjekker grænserne i databasen (video_opret) og starter en
// upload i bidder (P72) direkte til den private R2-spand. Browseren beder
// derefter om adresser pr. bid (signerVideoDele) og kalder til sidst
// faerdigVideoUpload.
export async function startVideoUpload(
  bytes: number,
  mime: string,
): Promise<Svar<{ id: string; uploadId: string; dele: number }>> {
  if (!videoSlaaetTil()) return { ok: false, fejl: 'slaaet-fra' };
  if (!Number.isFinite(bytes) || bytes <= 0) return { ok: false, fejl: 'ugyldig' };
  if (bytes > VIDEO_MAKS_BYTES) return { ok: false, fejl: 'for-stor' };
  const type = (mime || '').toLowerCase();
  if (type && !type.startsWith('video/')) return { ok: false, fejl: 'ikke-video' };

  const sb = supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { ok: false, fejl: 'log-ind' };

  const { data, error } = await sb.rpc('video_opret', { p_bytes: Math.round(bytes), p_mime: type });
  if (error) {
    console.error('[video] video_opret:', error.message);
    return { ok: false, fejl: videoFejlNoegle(error.message) ?? 'upload' };
  }
  const raekke = (Array.isArray(data) ? data[0] : data) as { id: string; original_key: string } | null;
  if (!raekke) return { ok: false, fejl: 'upload' };
  try {
    const uploadId = await startMultipart(raekke.original_key, type || 'application/octet-stream');
    return { ok: true, data: { id: raekke.id, uploadId, dele: antalDele(Math.round(bytes)) } };
  } catch (e: any) {
    console.error('[video] multipart-start:', e?.message ?? e);
    await sb.from('forum_videoer').delete().eq('id', raekke.id);
    return { ok: false, fejl: 'upload' };
  }
}

type EgenUpload = { original_key: string; original_bytes: number };

// Brugerens egen, ukoblede upload (RLS: man ser kun sine egne ukoblede).
async function egenUpload(id: string): Promise<{ userId: string; r: EgenUpload } | null> {
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id)) return null;
  const sb = supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return null;
  const { data } = await sb
    .from('forum_videoer')
    .select('original_key, original_bytes, status, post_id, user_id')
    .eq('id', id)
    .maybeSingle();
  const r = data as (EgenUpload & { status: string; post_id: string | null; user_id: string }) | null;
  if (!r || r.status !== 'uploader' || r.post_id || r.user_id !== user.id) return null;
  return { userId: user.id, r: { original_key: r.original_key, original_bytes: Number(r.original_bytes) } };
}

function gyldigtUploadId(u: unknown): u is string {
  return typeof u === 'string' && u.length > 0 && u.length < 1024 && !/[\s<>]/.test(u);
}

// P72: signerede adresser til de bidder browseren beder om (15 min gyldige;
// browseren beder om nye, hvis en er udløbet).
export async function signerVideoDele(
  id: string,
  uploadId: string,
  nr: number[],
): Promise<{ nr: number; url: string }[] | null> {
  if (!gyldigtUploadId(uploadId) || !Array.isArray(nr)) return null;
  const e = await egenUpload(id);
  if (!e) return null;
  const n = antalDele(e.r.original_bytes);
  const rene = Array.from(new Set(nr.filter((x) => Number.isInteger(x) && x >= 1 && x <= n))).slice(0, 50);
  return Promise.all(
    rene.map(async (d) => ({
      nr: d,
      url: await signeretDelUrl(e.r.original_key, uploadId, d, delStoerrelse(e.r.original_bytes, d)),
    })),
  );
}

// P72: alle bidder er sendt -> samles til én fil i R2. Er uploaden allerede
// samlet (svaret gik tabt, og browseren prøver igen), tjekkes filen i stedet.
// Logger altid én linje. `genforsoeg` = antal bidder browseren sendte igen.
export async function faerdigVideoUpload(id: string, uploadId: string, genforsoeg = 0): Promise<boolean> {
  if (!gyldigtUploadId(uploadId)) return false;
  const e = await egenUpload(id);
  if (!e) {
    console.log(`[video] multipart: video=${id} raekke=mangler -> opgivet`);
    return false;
  }
  const { original_key: noegle, original_bytes: bytes } = e.r;
  const n = antalDele(bytes);
  const log = (udfald: string) =>
    console.log(
      `[video] multipart: bruger=${e.userId} video=${id} bytes=${bytes} dele=${n} genforsoeg=${Number(genforsoeg) || 0} -> ${udfald}`,
    );
  try {
    const dele = await listDele(noegle, uploadId);
    if (dele === null) {
      const str = await originalStoerrelse(noegle);
      const ok = str === bytes;
      log(ok ? 'allerede samlet, FINDES' : `uploaden findes ikke (r2=${str}) -> opgivet`);
      return ok;
    }
    const mangler: number[] = [];
    for (let d = 1; d <= n; d++) {
      const del = dele.find((x) => x.nr === d);
      if (!del || del.bytes !== delStoerrelse(bytes, d)) mangler.push(d);
    }
    if (mangler.length) {
      log(`mangler bid ${mangler.slice(0, 10).join(',')} -> ikke samlet`);
      return false;
    }
    await afslutMultipart(
      noegle,
      uploadId,
      dele.filter((x) => x.nr <= n),
    );
    const str = await originalStoerrelse(noegle);
    const ok = str === bytes;
    log(ok ? 'samlet, ok' : `samlet, men r2=${str} -> opgivet`);
    return ok;
  } catch (err: any) {
    // Måske gik selve samlingen igennem, men svaret blev væk.
    const str = await originalStoerrelse(noegle);
    const ok = str === bytes;
    log(`fejl (${String(err?.message ?? err).slice(0, 120)}) r2=${str} -> ${ok ? 'FINDES' : 'opgivet'}`);
    return ok;
  }
}

// P59b: browseren fik ikke (et godt) svar på sin PUT til R2. Før siden opgiver,
// spørger vi R2 om originalen faktisk ligger der i fuld størrelse - så er
// uploaden lykkedes alligevel, og videoen kan komme med. Logger altid én linje.
// `xhr` = hvad browseren så (fx "status=0", "onerror", "timeout").
export async function tjekVideoUpload(id: string, xhr: string): Promise<boolean> {
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id)) return false;
  const sb = supabaseServer();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return false;
  // RLS: brugeren ser kun sine egne ukoblede uploads.
  const { data } = await sb
    .from('forum_videoer')
    .select('original_key, original_bytes, status, post_id')
    .eq('id', id)
    .maybeSingle();
  const r = data as { original_key: string; original_bytes: number; status: string; post_id: string | null } | null;
  if (!r || r.status !== 'uploader' || r.post_id) {
    console.log(`[video] upload-tjek: bruger=${user.id} video=${id} xhr=${String(xhr).slice(0, 40)} raekke=mangler -> opgivet`);
    return false;
  }
  const str = await originalStoerrelse(r.original_key);
  const ok = typeof str === 'number' && str === Number(r.original_bytes);
  console.log(
    `[video] upload-tjek: bruger=${user.id} video=${id} xhr=${String(xhr).slice(0, 40)} ` +
      `r2=${str === null ? 'ukendt' : str === 'mangler' ? 'mangler' : `${str}/${r.original_bytes} bytes`} ` +
      `-> ${ok ? 'FINDES, uploaden reddet' : 'opgivet'}`,
  );
  return ok;
}

// Fortryd en upload, der endnu ikke er koblet på et indlæg (× i formularen,
// eller upload fejlede). Bidderne smides væk i R2 (P72); en færdig original
// ryddes af arbejderen via slettelisten.
export async function annullerVideoUpload(id: string, uploadId?: string): Promise<void> {
  if (uploadId && gyldigtUploadId(uploadId)) {
    const e = await egenUpload(id);
    if (e) await afbrydMultipart(e.r.original_key, uploadId);
  }
  const sb = supabaseServer();
  await sb.from('forum_videoer').delete().eq('id', id).is('post_id', null);
}

// Status for videoer der er under behandling (tråd-siden spørger hvert 8. sek.).
// Ikke cachet. `kendte` = klientens fingeraftryk (videoFingeraftryk); er noget
// ændret siden (stillbillede kommet, klar, fejlet), tømmes forum-cachen én gang,
// så næste visning også viser det nye.
export async function hentVideoStatus(ids: string[], kendte: string[] = []): Promise<ForumVideo[]> {
  const rene = (ids ?? []).filter((i) => typeof i === 'string' && /^[0-9a-f-]{36}$/.test(i)).slice(0, 20);
  if (rene.length === 0) return [];
  const sb = supabaseServer();
  const { data } = await sb.from('forum_videoer').select(VIDEO_KOLONNER).in('id', rene);
  const videoer = ((data ?? []) as any[]).map((v) => mapVideo(v)).filter((v): v is ForumVideo => !!v);
  const foer = new Set(kendte ?? []);
  if (videoer.some((v) => !foer.has(videoFingeraftryk(v)))) revaliderForumCache();
  return videoer;
}
