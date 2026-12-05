-- P92 punkt 5: kontrol af live-testen efter opdateringen (Opret konto med robot-tjek) + oprydning.
-- Kør i Zeekr-Studio (8002) -> SQL Editor. Hele filen på én gang.
-- Testkonto: pestell.mathiasen+p92p5@gmail.com (Torben 6-12).
-- Forventet: konti_ved_test 1 | sprog_ved_test (det sprog du valgte) | testkonti_nu 0 | loginlog_nu 0 | profiler_nu 0 | audit_nu 0

-- 1) Kontrol FØR sletning: hvor mange testkonti, og hvilket sprog de fik ved signup.
create temp table if not exists p92p5_resultat (konti int, sprog text);
truncate p92p5_resultat;
insert into p92p5_resultat
select count(*)::int,
       string_agg(distinct coalesce(raw_user_meta_data->>'sprog', '?'), ',' order by coalesce(raw_user_meta_data->>'sprog', '?'))
  from auth.users
 where lower(email) like 'pestell.mathiasen+p92p5%@gmail.com';

-- 2) Slet testkontiene (profil, bil og alt andet følger med) + deres spor i loggene.
create temp table if not exists p92p5_ids (id uuid);
truncate p92p5_ids;
insert into p92p5_ids select id from auth.users where lower(email) like 'pestell.mathiasen+p92p5%@gmail.com';
delete from auth.users where id in (select id from p92p5_ids);
delete from public.admin_audit
 where tabel in ('profiles', 'cars')
   and (coalesce(old_data, new_data)->>'id' in (select id::text from p92p5_ids)
     or coalesce(old_data, new_data)->>'owner_id' in (select id::text from p92p5_ids));
delete from auth.audit_log_entries
 where lower(payload->>'actor_username') like 'pestell.mathiasen+p92p5%@gmail.com'
    or lower(payload->'traits'->>'user_email') like 'pestell.mathiasen+p92p5%@gmail.com';

-- 3) Kontrol EFTER.
select
  (select konti from p92p5_resultat) as konti_ved_test,
  (select sprog from p92p5_resultat) as sprog_ved_test,
  (select count(*) from auth.users where lower(email) like 'pestell.mathiasen+p92p5%@gmail.com') as testkonti_nu,
  (select count(*) from auth.audit_log_entries
    where lower(payload->>'actor_username') like 'pestell.mathiasen+p92p5%@gmail.com'
       or lower(payload->'traits'->>'user_email') like 'pestell.mathiasen+p92p5%@gmail.com') as loginlog_nu,
  (select count(*) from public.profiles p
    where not exists (select 1 from auth.users u where u.id = p.id)
      and p.display_name like 'P92 Test%') as profiler_nu,
  (select count(*) from public.admin_audit
    where tabel in ('profiles', 'cars')
      and (coalesce(old_data, new_data)->>'id' in (select id::text from p92p5_ids)
        or coalesce(old_data, new_data)->>'owner_id' in (select id::text from p92p5_ids))) as audit_nu;
