-- P86 kontrol - køres EFTER migrationen 20261205100000_p86_softwareversion_dropdown.sql
-- Forventet: true | true | 9 | 0
--   (9 = de ældre versioner der er lagt ind; 0 = ingen klokke sendt til ejerne i dag for OTA)
select
  exists (select 1 from information_schema.columns
           where table_schema = 'public' and table_name = 'software_updates' and column_name = 'dato_praecision') as dato_praecision,
  exists (select 1 from information_schema.columns
           where table_schema = 'public' and table_name = 'issue_models' and column_name = 'software_version') as version_pr_model,
  (select count(*) from public.software_updates where changelog = '' and created_by is null)              as aeldre_versioner,
  (select count(*) from public.notifications where type = 'ota' and created_at > now() - interval '1 hour') as ota_klokker_seneste_time;

-- Oversigt (til øjet): alle versioner pr. model, nyeste først
select m.name, su.version, su.released_at, su.dato_praecision, (su.changelog = '') as kun_navn_dato
  from public.software_updates su
  join public.software_update_models sm on sm.update_id = su.id
  join public.models m on m.id = sm.model_id
 order by m.display_order, su.released_at desc;
