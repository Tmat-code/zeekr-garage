-- P73: kontrol EFTER migrationen 20261204100000_p73_svar_mail.sql er kørt.
-- Forventet: true | true | true | 5 | 0
select
  to_regclass('public.svar_mail_indstilling') is not null as indstilling,
  to_regclass('public.svar_mail_traad') is not null       as traad,
  to_regclass('public.svar_mail_log') is not null         as log,
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('p73_svar_mail_klar', 'p73_svar_mail_fejlet', 'p73_traad_laest',
                        'p73_saet_svar_mail', 'p73_afmeld'))  as funktioner,
  (select count(*) from public.svar_mail_indstilling)       as raekker;
