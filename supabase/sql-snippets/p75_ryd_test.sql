-- P75: oprydning efter live-testen 4-12-2026.
-- Test-kontoen pestell.mathiasen+p75@gmail.com ("P75 Test") er slettet med knappen.
-- Her fjernes kun test-sporene i loggene (HTG-dublettens spor bliver stående).
-- Forventet: 0 | 0 | 0 | 0 | 0 | 0
delete from public.moderation_log
 where handling = 'slet_ubekraeftet' and snapshot = 'P75 Test';
delete from public.admin_audit
 where tabel = 'profiles' and op = 'DELETE' and old_data->>'display_name' = 'P75 Test';

select
  (select count(*) from auth.users where lower(email) = 'pestell.mathiasen+p75@gmail.com') as test_konto,
  (select count(*) from auth.users where lower(email) = 'hepe1980@gmail.co')                as htg_dublet,
  (select count(*) from public.profiles where display_name = 'P75 Test')                    as test_profil,
  (select count(*) from auth.audit_log_entries
    where lower(payload->>'actor_username') in ('pestell.mathiasen+p75@gmail.com', 'hepe1980@gmail.co')
       or lower(payload->'traits'->>'user_email') in ('pestell.mathiasen+p75@gmail.com', 'hepe1980@gmail.co'))
                                                                                            as loginlog,
  (select count(*) from public.user_blocks b
    where not exists (select 1 from public.profiles p where p.id = b.blocked_id))           as loese_blokeringer,
  (select count(*) from public.moderation_log where snapshot = 'P75 Test')                  as test_log;
