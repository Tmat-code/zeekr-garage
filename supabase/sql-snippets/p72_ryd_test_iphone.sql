-- P72 live-test oprydning, iPhone (4-12-2026).
-- Sletter Torbens test-tråd "P72 test iPhone" helt (indlæg + video følger med,
-- og triggeren p59_video_slettet lægger filerne på slettelisten -> arbejderen
-- sletter dem i R2 inden for ca. 10 min).
-- Fjerner også Torbens hængende (ukoblede) uploads fra i dag: målingen i
-- formiddags (IMG_0591.mov), flytilstand-forsøget og et ubrugt testforsøg.

begin;

delete from public.forum_threads t
 using auth.users u
 where t.author_id = u.id
   and u.email = 't.mathiasen@outlook.com'
   and t.title = 'P72 test iPhone';

delete from public.forum_videoer v
 using auth.users u
 where v.user_id = u.id
   and u.email = 't.mathiasen@outlook.com'
   and v.post_id is null
   and v.status = 'uploader'
   and v.created_at > now() - interval '24 hours';

commit;

-- Kontrol: skal give 0 | 0 | et tal (filer der venter på arbejderen; bliver 0 efter ca. 10-15 min)
select
  (select count(*) from public.forum_threads t join auth.users u on u.id = t.author_id
     where u.email = 't.mathiasen@outlook.com' and t.title = 'P72 test iPhone') as test_traad,
  (select count(*) from public.forum_videoer v join auth.users u on u.id = v.user_id
     where u.email = 't.mathiasen@outlook.com' and v.post_id is null)            as haengende_uploads,
  (select count(*) from public.video_sletninger)                                 as venter_paa_r2_sletning;
