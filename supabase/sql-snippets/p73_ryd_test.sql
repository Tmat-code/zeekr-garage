-- P73: ryd testen op (testtråden + dens svar, notifikationer, mail-markeringer
-- og dagens test-tællinger). Testbrugers indstilling nulstilles (= til, standard).
-- Kontrol til sidst - forventet: 0 | 0 | 0 | 0
with t as (
  select id from public.forum_threads
   where slug = 'p73-test-mail-ved-svar-slettes-igen-9j3kii'
)
, n as (
  delete from public.notifications where reference in (select id from t) returning 1
)
, l as (
  delete from public.svar_mail_log
   where post_id in (select fp.id from public.forum_posts fp where fp.thread_id in (select id from t))
  returning 1
)
delete from public.forum_threads where id in (select id from t);

delete from public.svar_mail_indstilling s
 using auth.users u
 where u.id = s.user_id and u.email = 'pestell.mathiasen+zeekr@gmail.com';

select
  (select count(*) from public.forum_threads where slug = 'p73-test-mail-ved-svar-slettes-igen-9j3kii') as traad,
  (select count(*) from public.svar_mail_traad)                                                        as markeringer,
  (select count(*) from public.svar_mail_log)                                                          as log,
  (select count(*) from public.svar_mail_indstilling s join auth.users u on u.id = s.user_id
    where u.email = 'pestell.mathiasen+zeekr@gmail.com')                                               as testbruger;
