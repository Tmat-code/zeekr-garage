-- P75b: kontrol EFTER migrationen 20261204140000_p75b_auto_ryd_ubekraeftede.sql er kørt.
-- Forventet: 2 | true | false | false
-- + listen nedenunder: de konti, arbejderen vil slette ved FØRSTE kørsel (over 7 dage).
select
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('p75_slet_konto', 'p75_auto_ryd_ubekraeftede'))                as funktioner,
  has_function_privilege('service_role', 'public.p75_auto_ryd_ubekraeftede(int,int)', 'execute') as service_kan,
  has_function_privilege('authenticated', 'public.p75_auto_ryd_ubekraeftede(int,int)', 'execute') as bruger_kan,
  has_function_privilege('authenticated', 'public.p75_slet_konto(uuid,text,uuid)', 'execute') as hjaelper_aaben;

select u.email, u.created_at::date as oprettet
  from auth.users u
 where u.created_at < now() - interval '7 days'
   and u.email_confirmed_at is null
   and u.last_sign_in_at is null
   and public.p75_kan_slettes(u.id)
 order by u.created_at;
