-- P74: ekstra værn på video_sletninger (seler og livrem).
-- Tabellen er allerede lukket (RLS uden regler), men mangler den ekstra
-- revoke, som de andre server-only tabeller har. Kun video-arbejderen
-- (service-rollen) og triggeren p59_video_slettet (security definer) bruger
-- den - begge er urørt af dette.
revoke all on public.video_sletninger from anon, authenticated;
revoke all on sequence public.video_sletninger_id_seq from anon, authenticated;
