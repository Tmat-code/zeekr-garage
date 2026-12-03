'use server';

import { supabaseServer } from '@/lib/supabase/server';
import { revaliderForumCache } from '@/lib/forum-cache-tag';
import { originalStoerrelse, signeretUploadUrl, videoSlaaetTil } from '@/lib/video-server';
import { mapVideo, VIDEO_KOLONNER } from '@/lib/forum';
import { VIDEO_MAKS_BYTES, videoFejlNoegle, videoFingeraftryk, type VideoFejl } from '@/lib/video';
import type { ForumVideo } from '@/lib/types';

// P59: server-actions til video-upload. Fejl RETURNERES som nøgler (U5-mønstret),
// så klienten viser dem på læserens sprog.

type Svar<T> = { ok: true; data: T } | { ok: false; fejl: VideoFejl };

// Start en upload: tjekker grænserne i databasen (video_opret) og giver en
// kortlivet signeret adresse direkte til den private R2-spand.
export async function startVideoUpload(
  bytes: number,
  mime: string,
): Promise<Svar<{ id: string; url: string }>> {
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
    const url = await signeretUploadUrl(
      raekke.original_key,
      Math.round(bytes),
      type || 'application/octet-stream',
    );
    return { ok: true, data: { id: raekke.id, url } };
  } catch (e: any) {
    console.error('[video] signering:', e?.message ?? e);
    await sb.from('forum_videoer').delete().eq('id', raekke.id);
    return { ok: false, fejl: 'upload' };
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
// eller upload fejlede). Originalen ryddes af arbejderen via slettelisten.
export async function annullerVideoUpload(id: string): Promise<void> {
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
