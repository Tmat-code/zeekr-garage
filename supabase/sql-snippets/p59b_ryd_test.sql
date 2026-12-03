-- P59b live-test oprydning (3-12-2026).
-- Sletter Testbrugers to test-tråde i Zeekr 9X -> Andet helt:
--   "P59b test - slettes igen"     (p59b-test-slettes-igen-d5fyhr)
--   "P59b fejltest - slettes igen" (p59b-fejltest-slettes-igen-b783to)
-- Indlæg + video-rækker følger med (cascade), og triggeren p59_video_slettet lægger
-- video-filerne på slettelisten -> video-arbejderen sletter dem i R2 inden for ca. 10 min.
-- Fjerner også evt. hængende (ukoblede) test-uploads fra Testbruger fra i dag.

begin;

delete from public.forum_threads
 where slug in ('p59b-test-slettes-igen-d5fyhr', 'p59b-fejltest-slettes-igen-b783to');

delete from public.forum_videoer v
 using auth.users u
 where v.user_id = u.id
   and u.email = 'pestell.mathiasen+zeekr@gmail.com'
   and v.post_id is null
   and v.status = 'uploader';

commit;

-- Kontrol: skal give 0 | 0 | 0 | et tal (filer der venter på arbejderen; bliver 0 efter ca. 10-15 min)
select
  (select count(*) from public.forum_threads
     where slug in ('p59b-test-slettes-igen-d5fyhr', 'p59b-fejltest-slettes-igen-b783to')) as test_traade,
  (select count(*) from public.forum_videoer v join auth.users u on u.id = v.user_id
     where u.email = 'pestell.mathiasen+zeekr@gmail.com')                                as testbruger_videoer,
  (select count(*) from public.forum_videoer v
     where v.post_id is not null
       and not exists (select 1 from public.forum_posts p where p.id = v.post_id))      as foraeldreloese_videoer,
  (select count(*) from public.video_sletninger)                                       as venter_paa_r2_sletning;
