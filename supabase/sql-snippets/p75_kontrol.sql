-- P75: kontrol EFTER migrationen 20261204130000_p75_slet_ubekraeftet.sql er kørt.
-- Forventet: 3 | true | true | false | true
select
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('p75_har_indhold', 'p75_kan_slettes', 'admin_slet_ubekraeftet')) as funktioner,
  pg_get_function_result('public.admin_alle_brugere(text,text,text,text,int,int)'::regprocedure)
    like '%kan_slettes%'                                                            as liste_udvidet,
  has_table_privilege(current_user, 'auth.users', 'delete')                         as ret_til_at_slette,
  has_function_privilege('authenticated', 'public.p75_kan_slettes(uuid)', 'execute') as hjaelper_aaben,
  (select public.p75_kan_slettes(u.id) from auth.users u
    where lower(u.email) = 'hepe1980@gmail.co')                                     as htg_dublet_kan_slettes;
