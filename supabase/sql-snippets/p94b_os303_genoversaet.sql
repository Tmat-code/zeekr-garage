-- P94b: få OS 3.0.3-noten (7GT) oversat igen efter ordliste-rettelsen
-- ("Selealarm" blev til "Select alarm" / "Välj larm" / "Velg alarm").
-- Sletter KUN den cachede sv/en/nb-oversættelse af det ene opslag; den danske
-- note er urørt. Næste visning lægger oversættelsen i kø igen (ca. 1 minut).
delete from public.ota_oversaettelser
 where update_id in (select su.id from public.software_updates su
                       join public.software_update_models sum on sum.update_id = su.id
                       join public.models m on m.id = sum.model_id
                      where su.version = 'OS 3.0.3' and m.slug = 'zeekr-7gt');

-- Kontrol. Forventet: 0
select count(*) as cachede_oversaettelser
  from public.ota_oversaettelser
 where update_id in (select su.id from public.software_updates su
                       join public.software_update_models sum on sum.update_id = su.id
                       join public.models m on m.id = sum.model_id
                      where su.version = 'OS 3.0.3' and m.slug = 'zeekr-7gt');
