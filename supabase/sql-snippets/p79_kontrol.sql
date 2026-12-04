-- P79: kontrol EFTER migrationen 20261204180000_p79_paamindelse.sql er kørt.
-- Forventet: 3 | true | false | false
-- + listen nedenunder: de konti, der VILLE få en påmindelse nu, hvis den var slået til for alle.
select
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('p79_paamindelse_kandidater', 'p79_tag_paamindelse', 'p79_fjern_flag'))   as funktioner,
  has_function_privilege('service_role', 'public.p79_tag_paamindelse(uuid)', 'execute')        as service_kan,
  has_function_privilege('authenticated', 'public.p79_tag_paamindelse(uuid)', 'execute')       as bruger_kan,
  has_function_privilege('anon', 'public.p79_paamindelse_kandidater(int,int)', 'execute')      as anon_kan;

select email, oprettet::date as oprettet from public.p79_paamindelse_kandidater();
