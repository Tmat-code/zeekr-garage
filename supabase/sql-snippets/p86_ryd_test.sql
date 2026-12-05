-- P86 live-test oprydning: sletter test-meldingerne "TEST P86 ..." helt
-- (modeller, stemmer, kommentarer, billed-rækker og oversættelser følger med via cascade).
begin;
delete from public.issues where title like 'TEST P86%';
commit;

-- Kontrol: skal give 0 | 0
select
  (select count(*) from public.issues where title like 'TEST P86%') as test_meldinger,
  (select count(*) from public.issue_models im
     where not exists (select 1 from public.issues i where i.id = im.issue_id)) as loese_modeller;
