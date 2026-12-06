-- P93c kontrol - køres EFTER migrationen 20261206100000_p93c_push_koe.sql.
-- Forventet: true | 0 | true | false | false | true | (tal) | (tal)
--  - venter = 0: ingen gamle beskeder står i kø til push
--  - gamle = antal beskeder fra før P93c (de sendes aldrig som push)
--  - enheder = hvor mange enheder der har slået push til (Torbens iPhone = 1, evt. flere)
select
  exists (select 1 from information_schema.columns
           where table_schema = 'public' and table_name = 'notifications' and column_name = 'push_status'
             and column_default is null)                                                   as kolonne_ok,
  (select count(*) from public.notifications
    where push_status is null and created_at < now() - interval '1 minute')                as venter,
  has_function_privilege('service_role', 'public.push_hent_koe(integer)', 'execute')       as afsender_kan,
  has_function_privilege('authenticated', 'public.push_hent_koe(integer)', 'execute')      as bruger_kan,
  has_function_privilege('anon', 'public.push_hent_koe(integer)', 'execute')               as anon_kan,
  to_regclass('public.notifications_push_koe_idx') is not null                             as indeks,
  (select count(*) from public.notifications where push_status = 'foer_p93c')              as gamle,
  (select count(*) from public.push_abonnementer)                                          as enheder;
