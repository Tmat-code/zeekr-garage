-- P77 N1 kontrol (køres EFTER migrationen 20261204160000_p77n1_norsk_grundlag.sql).
-- Forventet: true | true | true | true | 0 | 0
select
  (select bool_and(pg_get_constraintdef(c.oid) like '%''nb''%')
     from pg_constraint c
    where c.conname in ('profiles_sprog_check', 'ota_oversaettelser_sprog_check',
                        'issue_titel_oversaettelser_sprog_check')
   having count(*) = 3)                                                     as checks_tillader_nb,
  public.rens_oversaettelser('{"nb":{"navn":" Hei "},"xx":{"navn":"y"}}', array['navn'])
    = '{"nb":{"navn":"Hei"}}'::jsonb
  and public.rens_oversaettelser_maks('{"nb":{"content":"Hei"}}', array['content'], 10)
    = '{"nb":{"content":"Hei"}}'::jsonb                                     as rens_beholder_nb,
  (select bool_and(p.prosrc like '%''nb''%') and count(*) = 4
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('forum_kategori_oversaettelser_trg', 'forum_saet_gruppe_oversaettelser',
                        'event_deltager_modtagere', 'p73_svar_mail_klar'))  as funktioner_nb,
  (select bool_and(p.proconfig is not null)
     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('rens_oversaettelser', 'rens_oversaettelser_maks',
                        'forum_kategori_oversaettelser_trg'))               as search_path_fast,
  (select count(*) from public.profiles where sprog = 'nb')                 as profiler_nb,
  (select count(*) from public.forum_categories where oversaettelser ? 'nb') as kategorier_nb;
