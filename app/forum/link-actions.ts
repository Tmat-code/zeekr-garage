'use server';

import { hentBruger, supabaseServer } from '@/lib/supabase/server';
import { foersteUrl, normaliserUrl } from '@/lib/forum-links';
import { hentLinkPreview } from '@/lib/link-preview';
import type { ForumLinkPreview } from '@/lib/types';

// 8-12 (Torben): vis link-kortet allerede mens man skriver, så man ser, hvad
// der kommer med. Samme SSRF-sikre hentning som ved gem (P38), og svaret
// lægges i samme cache, så gem ikke skal hente igen. Kun for indloggede.
export async function forhaandsvisLink(tekst: string): Promise<ForumLinkPreview | null> {
  if (typeof tekst !== 'string' || tekst.length > 20000) return null;
  const user = await hentBruger();
  if (!user) return null;
  const url = foersteUrl(tekst);
  if (!url) return null;
  try {
    const preview = await hentLinkPreview(url);
    const ok = !!(preview && (preview.title || preview.image));
    await supabaseServer()
      .rpc('forum_saet_link_preview', {
        p_url: normaliserUrl(url),
        p_title: preview?.title ?? null,
        p_desc: preview?.description ?? null,
        p_image: preview?.image ?? null,
        p_ok: ok,
      })
      .then(
        () => undefined,
        () => undefined,
      );
    if (!ok || !preview) return null;
    return { url, title: preview.title, description: preview.description, image: preview.image };
  } catch {
    return null;
  }
}
