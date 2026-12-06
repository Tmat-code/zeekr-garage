-- P94b kontrol (kør EFTER migrationen 20261206120000_p94b_ota_kobling.sql).
-- Forventet: true | true | true | false | true | 0 | Selealarm (påmindelse om sikkerhedssele): ...
select
  to_regclass('public.issue_ota_naevnt') is not null                                      as tabel_findes,
  exists (select 1 from pg_trigger where tgname = 'zz_audit'
            and tgrelid = 'public.issue_ota_naevnt'::regclass)                              as audit_paa,
  to_regprocedure('public.ota_kobling_soeg(uuid,text)') is not null                        as soeg_findes,
  has_function_privilege('anon', 'public.ota_kobling_saet(uuid,uuid,integer)', 'execute')  as anon_kan_koble,
  has_table_privilege('anon', 'public.issue_ota_naevnt', 'select')                          as alle_kan_laese,
  (select count(*) from public.issue_ota_naevnt)                                           as koblinger,
  (select (public.ota_note_linjer(su.changelog))[7]
     from public.software_updates su
     join public.software_update_models sum on sum.update_id = su.id
     join public.models m on m.id = sum.model_id
    where su.version = 'OS 3.0.3' and m.slug = 'zeekr-7gt')                               as os303_linje7;
