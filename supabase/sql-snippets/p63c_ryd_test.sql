-- P63c: ryd test-data op (test-svar, test-dubletten og test-OTA'en OS 99.x).
-- En evt. sammenlægning af test-dubletten forsvinder med den (cascade).
delete from public.issue_ota_svar
 where version_noegle = '99' or version_noegle like '99.%';
delete from public.issues
 where title = 'TEST P63c - slettes igen';
delete from public.software_updates
 where version_noegle = '99' or version_noegle like '99.%';

-- Kontrol: skal give 0 | 0 | 0
select
  (select count(*) from public.issue_ota_svar
    where version_noegle = '99' or version_noegle like '99.%') as test_svar,
  (select count(*) from public.issues where title = 'TEST P63c - slettes igen') as test_melding,
  (select count(*) from public.software_updates
    where version_noegle = '99' or version_noegle like '99.%') as test_ota;
