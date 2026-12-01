-- P59 live-test oprydning (1-12-2026).
-- Sletter Torbens testtråd "TEST video - slettes igen" (Billeder & videoer) helt.
-- Indlæg + video-rækker følger med (cascade), og triggeren p59_video_slettet lægger
-- video-filerne på slettelisten -> video-arbejderen sletter dem i R2 inden for ca. 10 min.
-- Android-testklippets video er allerede fjernet via "Ret -> Fjern video" (og slettet i R2).

begin;

delete from public.forum_threads
 where title = 'TEST video - slettes igen'
   and slug like 'test-video-slettes-igen-%';

commit;

-- Kontrol: skal give 0 / 0 / 2 eller 3 (filer der venter på arbejderen; bliver 0 efter ca. 10 min)
select
  (select count(*) from public.forum_threads where title = 'TEST video - slettes igen') as test_traad,
  (select count(*) from public.forum_videoer v
     where not exists (select 1 from public.forum_posts p where p.id = v.post_id)
       and v.post_id is not null)                                                      as foraeldreloese_videoer,
  (select count(*) from public.video_sletninger)                                       as venter_paa_r2_sletning;
