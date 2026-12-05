-- P86 live-test: viser hvad test-meldingerne har gemt (køres FØR p86_ryd_test.sql).
-- Forventet 3 rækker:
--   TEST P86 en model ...      | OS 3.0.4                         | 7GT OS 3.0.4
--   TEST P86 flere modeller ...| 9X OS 1.0 · 7X OS 2.3 · 7GT OS 3.0.3 | 7GT OS 3.0.3, 7X OS 2.3, 9X OS 1.0
--   TEST P86 oenske ...        | (tom)                            | 7X -, 9X -
select i.title,
       i.software_version as paa_meldingen,
       string_agg(replace(m.name, 'Zeekr ', '') || ' ' || coalesce(im.software_version, '-'), ', '
                  order by m.name) as pr_model
  from public.issues i
  join public.issue_models im on im.issue_id = i.id
  join public.models m on m.id = im.model_id
 where i.title like 'TEST P86%'
 group by i.id, i.title, i.software_version
 order by i.title;
