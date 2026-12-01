-- P63: kontrol EFTER migrationen 20261201150000_p63_ota_svar.sql. Kør i Zeekr-Studio.
-- 1) Skal give true | true | true | true | true
select
  to_regclass('public.issue_ota_svar') is not null                                   as tabel,
  exists (select 1 from information_schema.columns
           where table_name = 'software_updates' and column_name = 'version_noegle') as noegle_kolonne,
  exists (select 1 from pg_trigger where tgname = 'p63_ota_dublet_vaern')             as dublet_vaern,
  to_regprocedure('public.ota_svar_saet(uuid,uuid,text,text)') is not null           as svar_funktion,
  public.ota_version_visning('zeekr os 3.0.5') = 'OS 3.0.5'                           as regel;

-- 2) OTA'er på OTA-siden og hvordan de læses. Står der en tom "noegle", følger
--    versionen ikke reglen - send mig listen, så får du en rettelse.
select su.version, su.version_noegle as noegle, su.released_at,
       string_agg(m.name, ', ' order by m.name) as modeller
  from public.software_updates su
  left join public.software_update_models sum on sum.update_id = su.id
  left join public.models m on m.id = sum.model_id
 group by su.id
 order by su.released_at desc;
