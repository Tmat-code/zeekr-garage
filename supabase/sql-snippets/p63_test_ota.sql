-- P63: TEST-OTA til live-testen. Lægges ind direkte (uden klokke til ejerne).
-- "OS 99.0" på Zeekr 7GT, dateret i dag. Fjernes med p63_ryd_test.sql.
with ny as (
  insert into public.software_updates (version, released_at, changelog, note)
  values ('OS 99.0', current_date, 'TEST - P63, fjernes igen', 'TEST - P63')
  returning id
)
insert into public.software_update_models (update_id, model_id)
select ny.id, m.id from ny, public.models m where m.slug = 'zeekr-7gt';

-- Kontrol: skal give 1 | Zeekr 7GT
select count(*) as test_ota, string_agg(m.name, ', ') as model
  from public.software_updates su
  join public.software_update_models sum on sum.update_id = su.id
  join public.models m on m.id = sum.model_id
 where su.version = 'OS 99.0';
