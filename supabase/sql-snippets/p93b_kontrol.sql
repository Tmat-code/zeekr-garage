-- P93b kontrol - køres EFTER migrationen 20261206090000_p93b_push_abonnementer.sql.
-- Forventet: true | true | true | true | false | false | true | 0
select
  to_regclass('public.push_abonnementer') is not null                                     as tabel_findes,
  (select relrowsecurity from pg_class where oid = 'public.push_abonnementer'::regclass)    as rls_til,
  has_function_privilege('authenticated', 'public.push_gem_abonnement(text, text, text, text, text)', 'execute') as kan_gemme,
  has_function_privilege('authenticated', 'public.push_slet_abonnement(text)', 'execute')  as kan_slette,
  has_function_privilege('anon', 'public.push_gem_abonnement(text, text, text, text, text)', 'execute') as anon_kan_gemme,
  has_table_privilege('authenticated', 'public.push_abonnementer', 'insert')               as klient_kan_indsaette,
  exists (select 1 from pg_trigger where tgname = 'p93_push_ryd_slettet' and not tgisinternal) as ryd_trigger,
  (select count(*) from public.push_abonnementer)                                          as abonnementer;
