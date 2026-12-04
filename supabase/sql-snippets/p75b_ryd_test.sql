-- P75b: oprydning efter live-testen 4-12-2026.
-- Fjerner test-blokeringen, sletter test-kontoen +p75c (samme sletning som knappen)
-- og fjerner testens spor i loggene (+p75b blev slettet af arbejderen).
-- Forventet: 0 | 0 | 0 | 0 | 0
delete from public.user_blocks b
 using auth.users p
 where p.id = b.blocked_id
   and lower(p.email) = 'pestell.mathiasen+p75c@gmail.com';

select public.p75_slet_konto(u.id, 'test', null)
  from auth.users u where lower(u.email) = 'pestell.mathiasen+p75c@gmail.com';

delete from public.moderation_log
 where snapshot in ('P75b Test', 'P75c Test')
   and handling in ('auto_slet_ubekraeftet', 'slet_ubekraeftet', 'test');
delete from public.admin_audit
 where tabel = 'profiles' and op = 'DELETE' and old_data->>'display_name' in ('P75b Test', 'P75c Test');

select
  (select count(*) from auth.users
    where lower(email) in ('pestell.mathiasen+p75b@gmail.com', 'pestell.mathiasen+p75c@gmail.com')) as test_konti,
  (select count(*) from public.profiles where display_name in ('P75b Test', 'P75c Test'))         as test_profiler,
  (select count(*) from public.moderation_log where snapshot in ('P75b Test', 'P75c Test'))       as test_log,
  (select count(*) from auth.audit_log_entries
    where lower(payload->>'actor_username') like 'pestell.mathiasen+p75%'
       or lower(payload->'traits'->>'user_email') like 'pestell.mathiasen+p75%')                  as loginlog,
  (select count(*) from public.user_blocks b
    where not exists (select 1 from public.profiles p where p.id = b.blocked_id))                  as loese_blokeringer;
