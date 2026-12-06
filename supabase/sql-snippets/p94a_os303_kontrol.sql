-- P94a kontrol (kør EFTER p94a_os303_noter.sql). Forventet: OS 3.0.3 | 2026-09-29 | 7 | true
select su.version, su.released_at,
       array_length(regexp_split_to_array(su.changelog, E'\n'), 1) as linjer,
       su.changelog ilike '%Selealarm%' as selealarm_med
  from public.software_updates su
  join public.software_update_models sum on sum.update_id = su.id
  join public.models m on m.id = sum.model_id
 where su.version = 'OS 3.0.3' and m.slug = 'zeekr-7gt';
