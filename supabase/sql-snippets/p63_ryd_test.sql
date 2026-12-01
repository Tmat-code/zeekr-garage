-- P63: ryd test-OTA'en og alle test-svar op (alle versioner 99.x). Kør i Zeekr-Studio.
delete from public.issue_ota_svar
 where version_noegle = '99' or version_noegle like '99.%';
delete from public.software_updates
 where version_noegle = '99' or version_noegle like '99.%';

-- Kontrol: skal give 0 | 0
select
  (select count(*) from public.issue_ota_svar
    where version_noegle = '99' or version_noegle like '99.%') as test_svar,
  (select count(*) from public.software_updates
    where version_noegle = '99' or version_noegle like '99.%') as test_ota;
