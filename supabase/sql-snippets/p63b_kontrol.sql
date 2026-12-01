-- P63b: kontrol EFTER migrationen 20261201170000_p63b_ota_rapport.sql.
-- Forventet: true | 2 | 0
select
  exists (select 1 from pg_proc where proname = 'rapport_ota_svar') as rapport_funktion,
  (select count(*) from pg_trigger
    where tgrelid = 'public.issue_sammenlaegninger'::regclass
      and tgname in ('p63b_saml_ota_svar', 'p63b_fortryd_ota_svar')) as vagter,
  (select count(*) from public.issue_ota_svar s
     join public.issues i on i.id = s.issue_id
    where i.sammenlagt_i is not null) as svar_paa_skjulte_dubletter;
