-- P79: oprydning efter live-testen. Sletter de to testkonti og deres spor.
-- Forventet: 0 | 0 | 0
delete from public.admin_audit
 where tabel = 'profiles' and old_data->>'display_name' in ('P79 Test', 'P79b Test');
delete from auth.audit_log_entries
 where lower(payload->>'actor_username') like 'pestell.mathiasen+p79%'
    or lower(payload->'traits'->>'user_email') like 'pestell.mathiasen+p79%';
delete from auth.users where lower(email) like 'pestell.mathiasen+p79%';
delete from public.admin_audit
 where tabel = 'profiles' and old_data->>'display_name' in ('P79 Test', 'P79b Test');

select
  (select count(*) from auth.users where lower(email) like 'pestell.mathiasen+p79%')        as test_konti,
  (select count(*) from public.profiles where display_name in ('P79 Test', 'P79b Test'))    as test_profiler,
  (select count(*) from auth.audit_log_entries
    where lower(payload->>'actor_username') like 'pestell.mathiasen+p79%'
       or lower(payload->'traits'->>'user_email') like 'pestell.mathiasen+p79%')            as loginlog;
