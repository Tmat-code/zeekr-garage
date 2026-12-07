// P71: fejl-NØGLER for forum-handlingerne (opret tråd, svar, ret, fjern,
// rapportér, emne, moderering). Server-actions i app/forum/actions.ts KASTER
// ikke længere tekst - en kastet fejl vises i produktion kun som Nexts
// generiske engelske "An error occurred in the Server Components render...".
// I stedet returneres { ok: false, fejl: <nøgle> }, og klienten slår teksten op
// på læserens sprog ved render (samme mønster som U5/beskeder og P59b/video).
// Ren fil (ingen Next/Supabase), så testen kan køre den.

import { VIDEO_FEJL, type VideoFejl } from './video';

// Nøgler der svarer 1:1 til tekster i ordbogens `forum`-namespace.
export const FORUM_FEJL = [
  'logIndOpret',
  'sigendeTitel',
  'titelForLang',
  'skrivAabning',
  'indlaegForLangt',
  'kategoriFindesIkke',
  'logIndSvar',
  'skrivSvarEllerBillede',
  'svarForLangt',
  'svarMaalFindesIkke',
  'logIndRet',
  'indlaegFindesIkke',
  'aabningSkalHaveTekst',
  'skrivNogetEllerBehold',
  'kunModerator',
  'logIndRapporter',
  'ingenReference',
  'ugyldigGrund',
  'emneMangler',
  'emneUgyldigt',
  'emneKunModelfora',
  'emneKunForfatterEllerMod',
  // P71 (nye): DB-afvisninger
  'ikkeTilladt',
  'traadFindesIkke',
  'brugerFindesIkke',
  'intetProfilbillede',
  // P98: meddelelser fra admin
  'meddelelseOverlap',
  'meddelelseDatoer',
  'meddelelseKunNytFraAdmin',
] as const;

export type ForumFejlNoegle = (typeof FORUM_FEJL)[number];
// 'video:<nøgle>' = tekst fra ordbogens video.fejl; 'nogetGikGalt' = faellesFejl.
export type ForumFejl = ForumFejlNoegle | `video:${VideoFejl}` | 'nogetGikGalt';

// P98: ved overlap fortæller DB'en hvilken meddelelse der ligger i vejen.
export type MeddelelseOverlap = { fra: string; til: string; titel: string };

export type ForumSvar<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; fejl: ForumFejl; overlap?: MeddelelseOverlap };

// 'P98_OVERLAP|2026-12-10|2026-12-20|Titel' -> { fra, til, titel } (null hvis ikke overlap).
export function meddelelseOverlapFraDb(besked: string | null | undefined): MeddelelseOverlap | null {
  const m = /P98_OVERLAP\|(\d{4}-\d{2}-\d{2})\|(\d{4}-\d{2}-\d{2})\|([\s\S]*)$/.exec(besked ?? '');
  return m ? { fra: m[1], til: m[2], titel: m[3] } : null;
}

export function erForumFejl(x: unknown): x is ForumFejl {
  if (typeof x !== 'string') return false;
  if (x === 'nogetGikGalt') return true;
  if (x.startsWith('video:')) return (VIDEO_FEJL as readonly string[]).includes(x.slice(6));
  return (FORUM_FEJL as readonly string[]).includes(x);
}

// Kendte DB-fejltekster (raise exception i forum-/moderations-RPC'erne, P50-
// emne-triggeren, P59-video-RPC'erne) + RLS-afvisninger -> nøgle. Ukendt ->
// null (kalderen logger originalen og viser den generiske tekst).
export function forumFejlFraDb(besked: string | null | undefined): ForumFejl | null {
  const raa = besked ?? '';
  const m = raa.toLowerCase();
  if (!m) return null;
  const v = /video:([a-z-]+)/.exec(raa);
  if (v && (VIDEO_FEJL as readonly string[]).includes(v[1])) return `video:${v[1] as VideoFejl}`;
  if (m.includes('p98_overlap')) return 'meddelelseOverlap';
  if (m.includes('p98_kun_nyt_fra_admin')) return 'meddelelseKunNytFraAdmin';
  if (m.includes('p98_kun_staben')) return 'kunModerator';
  if (m.includes('p98_kun_superadmin')) return 'ikkeTilladt';
  if (m.includes('forum_threads_meddelelse_periode')) return 'meddelelseDatoer';
  if (m.includes('p50_emne_paakraevet')) return 'emneMangler';
  if (m.includes('p50_emne_ikke_tilladt')) return 'emneUgyldigt';
  if (m.includes('p81_titel_laengde')) return 'sigendeTitel';
  if (m.includes('p81_kun_titel_og_emne')) return 'ikkeTilladt';
  if (m.includes('kun moderator')) return 'kunModerator';
  if (m.includes('ugyldig grund')) return 'ugyldigGrund';
  if (m.includes('tråden findes ikke')) return 'traadFindesIkke';
  if (m.includes('indlægget findes ikke')) return 'indlaegFindesIkke';
  if (m.includes('brugeren findes ikke')) return 'brugerFindesIkke';
  if (m.includes('intet profilbillede')) return 'intetProfilbillede';
  if (/row-level security|permission denied/.test(m)) return 'ikkeTilladt';
  return null;
}

// Nøgle -> tekst på læserens sprog. Tager kun de dele af ordbogen der bruges,
// så filen forbliver ren.
type TekstKilde = {
  forum: Record<ForumFejlNoegle, string>;
  video: { fejl: Record<VideoFejl, string> };
  faellesFejl: { nogetGikGalt: string };
};

export function forumFejlTekst(t: TekstKilde, fejl: ForumFejl): string {
  if (fejl === 'nogetGikGalt') return t.faellesFejl.nogetGikGalt;
  if (fejl.startsWith('video:')) {
    return t.video.fejl[fejl.slice(6) as VideoFejl] ?? t.faellesFejl.nogetGikGalt;
  }
  return t.forum[fejl as ForumFejlNoegle] ?? t.faellesFejl.nogetGikGalt;
}
