// P59: små videoer i forummet - fælles konstanter (klient + server).
//
// Flow: browseren uploader originalen DIREKTE til en privat Cloudflare R2-spand
// (signeret adresse fra appen), video-arbejderen på Pixa omkoder til 720p MP4
// uden GPS/metadata og lægger MP4 + stillbillede i den offentlige spand
// (video.zeekr-garage.dk). Ingen video går gennem tunnelen.

export const VIDEO_MAKS_BYTES = 300 * 1024 * 1024; // original (matcher video_opret)
export const VIDEO_MAKS_SEKUNDER = 60; // arbejderen klipper altid efter 60 s
export const VIDEO_PR_DOEGN = 5; // matcher video_opret

export type VideoStatus = 'uploader' | 'venter' | 'behandles' | 'klar' | 'fejl';

// Fejlnøglerne fra databasen (raise exception 'video:...') og fra appen selv.
export const VIDEO_FEJL = [
  'log-ind',
  'spaerret',
  'ugyldig',
  'for-stor',
  'ikke-video',
  'for-mange',
  'plads-fuld',
  'ikke-dit-indlaeg',
  'har-allerede',
  'findes-ikke',
  'slaaet-fra',
  'upload',
] as const;
export type VideoFejl = (typeof VIDEO_FEJL)[number];

// "video:for-stor" (DB-fejltekst) -> 'for-stor'; ukendt -> null.
export function videoFejlNoegle(besked: string | null | undefined): VideoFejl | null {
  const m = /video:([a-z-]+)/.exec(besked ?? '');
  if (!m) return null;
  return (VIDEO_FEJL as readonly string[]).includes(m[1]) ? (m[1] as VideoFejl) : null;
}

// Kort fingeraftryk af en videos tilstand (til at opdage ændringer).
export function videoFingeraftryk(v: { id: string; status: string; poster: string | null }): string {
  return `${v.id}:${v.status}:${v.poster ? 1 : 0}`;
}

// P72: upload i bidder. Alle bidder undtagen den sidste skal være lige store og
// mindst 5 MiB (S3/R2). 8 MiB = højst 38 bidder for 300 MB.
export const VIDEO_DEL_BYTES = 8 * 1024 * 1024;
export const VIDEO_SAMTIDIGE_DELE = 3;

export function antalDele(bytes: number): number {
  return Math.max(1, Math.ceil(bytes / VIDEO_DEL_BYTES));
}

// Størrelsen på bid nr. (1-baseret).
export function delStoerrelse(bytes: number, nr: number): number {
  const start = (nr - 1) * VIDEO_DEL_BYTES;
  return Math.max(0, Math.min(VIDEO_DEL_BYTES, bytes - start));
}
