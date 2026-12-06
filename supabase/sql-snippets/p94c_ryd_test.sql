-- P94c: ryd test-data op (test-svar, test-koblinger og test-OTA'en OS 99.x).
-- Koblingerne til OS 99.0 forsvinder med OTA'en (cascade). Selealarm-koblingen
-- (OS 3.0.3 linje 7) røres ikke. Ingen status er ændret undervejs.
delete from public.issue_ota_svar
 where version_noegle = '99' or version_noegle like '99.%';
delete from public.issue_ota_naevnt
 where update_id in (select id from public.software_updates
                      where version_noegle = '99' or version_noegle like '99.%');
delete from public.software_updates
 where version_noegle = '99' or version_noegle like '99.%';

-- Kontrol: skal give 0 | 0 | 0 | 1 | true
select
  (select count(*) from public.issue_ota_svar
    where version_noegle = '99' or version_noegle like '99.%')                     as test_svar,
  (select count(*) from public.software_updates
    where version_noegle = '99' or version_noegle like '99.%')                     as test_ota,
  (select count(*) from public.issue_ota_naevnt k
     left join public.software_updates su on su.id = k.update_id
    where su.id is null or su.version_noegle like '99%')                           as test_koblinger,
  (select count(*) from public.issue_ota_naevnt)                                    as koblinger_i_alt,
  exists (select 1 from public.issue_ota_naevnt k join public.software_updates su on su.id = k.update_id
           where su.version = 'OS 3.0.3' and k.linje_nr = 7)                        as selealarm_urort;
