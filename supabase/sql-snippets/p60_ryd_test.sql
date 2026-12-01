-- P60 live-test oprydning (1-12-2026).
-- Sletter Torbens testtråd "P60-TEST mosaik (slettes igen)" (Billeder & videoer) helt:
-- åbningsindlæg (6 billeder + video) + 7 test-svar. Indlæg, billed-rækker og video-rækker
-- følger med (cascade), og triggeren p59_video_slettet lægger de 3 videoers filer på
-- slettelisten -> video-arbejderen sletter dem i R2 inden for ca. 10 min.
-- De 24 billed-filer bliver derefter "forældreløse" og fjernes i Værkstedet ->
-- Feedback -> Forældreløse billed-filer (Claude gør det, når SQL'en er kørt).
-- Test-meldingen "P60-TEST melding mosaik" er allerede slettet i Værkstedet (filer med).

begin;

delete from public.forum_threads
 where title = 'P60-TEST mosaik (slettes igen)'
   and slug like 'p60-test-mosaik-slettes-igen-%';

commit;

-- Kontrol: skal give 0 / 0 / 0 / 3 (eller færre - filer der venter på arbejderen, bliver 0 efter ca. 10 min)
select
  (select count(*) from public.forum_threads where title = 'P60-TEST mosaik (slettes igen)') as test_traad,
  (select count(*) from public.forum_posts where body like 'P60 svar:%')                     as test_svar,
  (select count(*) from public.issues where title like '%P60-TEST melding%')                 as test_melding,
  (select count(*) from public.video_sletninger)                                             as venter_paa_r2_sletning;
