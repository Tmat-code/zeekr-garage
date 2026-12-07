-- Android-runden (7-12-2026) - oprydning. Kør EFTER android_runde_tjek.sql.
-- Sletter Testbrugers to test-tråde "P93d test Android" og "P72 test Android"
-- (svar, video-række og læst-markeringer følger med; triggeren p59_video_slettet
-- lægger videofilerne på slettelisten -> arbejderen sletter dem i R2 inden for ca. 10 min),
-- klokke-beskederne og svar-mail-loggen om trådene, Testbrugers hængende uploads fra
-- det sidste døgn og en evt. glemt Android-tilmelding til push.
-- Kontrol til sidst - forventet: 0 | 0 | 0 | 0 | et tal (filer der venter på R2-sletning; bliver 0 efter ca. 10-15 min)
begin;

create temp table _test_traade on commit drop as
  select t.id
    from public.forum_threads t
    join auth.users u on u.id = t.author_id
   where u.email = 'pestell.mathiasen+zeekr@gmail.com'
     and t.title in ('P93d test Android', 'P72 test Android');

delete from public.notifications where reference in (select id from _test_traade);

delete from public.svar_mail_log
 where post_id in (select fp.id from public.forum_posts fp where fp.thread_id in (select id from _test_traade));

delete from public.forum_threads where id in (select id from _test_traade);

delete from public.forum_videoer v
 using auth.users u
 where v.user_id = u.id
   and u.email = 'pestell.mathiasen+zeekr@gmail.com'
   and v.post_id is null
   and v.status = 'uploader'
   and v.created_at > now() - interval '24 hours';

delete from public.push_abonnementer a
 using auth.users u
 where u.id = a.user_id
   and u.email = 'pestell.mathiasen+zeekr@gmail.com'
   and a.enhed like 'android%';

commit;

select
  (select count(*) from public.forum_threads t join auth.users u on u.id = t.author_id
     where u.email = 'pestell.mathiasen+zeekr@gmail.com'
       and t.title in ('P93d test Android', 'P72 test Android'))                    as test_traade,
  (select count(*) from public.notifications n
     where n.tekst ilike '%P93d test Android%' or n.tekst ilike '%P72 test Android%') as test_beskeder,
  (select count(*) from public.forum_videoer v join auth.users u on u.id = v.user_id
     where u.email = 'pestell.mathiasen+zeekr@gmail.com' and v.post_id is null)     as haengende_uploads,
  (select count(*) from public.push_abonnementer a join auth.users u on u.id = a.user_id
     where u.email = 'pestell.mathiasen+zeekr@gmail.com' and a.enhed like 'android%') as android_enhed,
  (select count(*) from public.video_sletninger)                                    as venter_paa_r2_sletning;
