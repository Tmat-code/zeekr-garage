-- P94c TRIN 1: TEST-data UNDER 3-svars-grænsen. Ingen klokke, ingen mail, ingen status ændres.
--  - Test-OTA "OS 99.0" på Zeekr 7GT med 2 note-linjer (lagt direkte ind = ingen klokke).
--  - Melding A = "Bilen husker ikke alle indstillinger": koblet til linje 1,
--    2 x stadig der (2 svar = "for få svar endnu", ikke i rapporten).
--  - Melding B = den mest bekræftede andre åbne 7GT-fejl uden kobling: koblet
--    til linje 2, 1 x stadig der + 2 x rettet (3 svar, ejerne siger IKKE nej).
--  - Selealarm-koblingen (OS 3.0.3 linje 7) røres ikke.
-- Alt fjernes med p94c_ryd_test.sql.
do $$
declare
  v_model uuid;
  v_a     uuid;
  v_b     uuid;
  v_ota   uuid;
  n       int;
begin
  select id into v_model from public.models where slug = 'zeekr-7gt';
  if v_model is null then raise exception 'Fandt ikke Zeekr 7GT - stop'; end if;
  if exists (select 1 from public.software_updates where version_noegle = '99' or version_noegle like '99.%') then
    raise exception 'Der ligger allerede en test-OTA 99.x - kør p94c_ryd_test.sql først';
  end if;

  select count(*) into n from public.issues
   where title = 'Bilen husker ikke alle indstillinger' and sammenlagt_i is null;
  if n <> 1 then raise exception 'Fandt % meldinger med titlen - stop', n; end if;
  select id into v_a from public.issues
   where title = 'Bilen husker ikke alle indstillinger' and sammenlagt_i is null;

  select i.id into v_b
    from public.issues i
    join public.issue_models im on im.issue_id = i.id and im.model_id = v_model
   where i.type = 'fejl'
     and i.status::text in ('ny', 'bekraeftet', 'sendt_til_zeekr')
     and i.sammenlagt_i is null
     and i.id <> v_a
     and not exists (select 1 from public.issue_ota_naevnt k where k.issue_id = i.id)
   order by (select count(*) from public.confirmations c where c.issue_id = i.id) + coalesce(i.legacy_stemmer, 0) desc,
            i.created_at
   limit 1;
  if v_b is null then raise exception 'Fandt ingen melding B - stop'; end if;

  insert into public.software_updates (version, released_at, changelog, note)
  values ('OS 99.0', current_date,
          E'TEST P94c linje 1 - husker indstillinger\nTEST P94c linje 2 - anden fejl',
          'TEST - P94c, fjernes igen')
  returning id into v_ota;
  insert into public.software_update_models (update_id, model_id) values (v_ota, v_model);

  insert into public.issue_ota_naevnt (issue_id, update_id, linje_nr, linje_tekst)
  values (v_a, v_ota, 1, 'TEST P94c linje 1 - husker indstillinger'),
         (v_b, v_ota, 2, 'TEST P94c linje 2 - anden fejl');

  insert into public.issue_ota_svar (issue_id, user_id, model_id, version_noegle, version_visning, svar)
  select v_a, null, v_model, '99.0', 'OS 99.0', s from unnest(array['stadig','stadig']) s;
  insert into public.issue_ota_svar (issue_id, user_id, model_id, version_noegle, version_visning, svar)
  select v_b, null, v_model, '99.0', 'OS 99.0', s from unnest(array['stadig','rettet','rettet']) s;
end $$;

-- Kontrol: skal give 1 | 2 | 2 | 3 | true + titlen på melding B
select
  (select count(*) from public.software_updates where version_noegle = '99.0')                as test_ota,
  (select count(*) from public.issue_ota_naevnt k join public.software_updates su on su.id = k.update_id
    where su.version_noegle = '99.0')                                                         as test_koblinger,
  (select count(*) from public.issue_ota_svar s join public.issues i on i.id = s.issue_id
    where s.version_noegle = '99.0' and i.title = 'Bilen husker ikke alle indstillinger')     as svar_a,
  (select count(*) from public.issue_ota_svar s join public.issue_ota_naevnt k on k.issue_id = s.issue_id
     join public.software_updates su on su.id = k.update_id
    where s.version_noegle = '99.0' and su.version_noegle = '99.0' and k.linje_nr = 2)       as svar_b,
  exists (select 1 from public.issue_ota_naevnt k join public.software_updates su on su.id = k.update_id
           where su.version = 'OS 3.0.3' and k.linje_nr = 7)                                  as selealarm_urort,
  (select i.title from public.issue_ota_naevnt k join public.issues i on i.id = k.issue_id
     join public.software_updates su on su.id = k.update_id
    where su.version_noegle = '99.0' and k.linje_nr = 2)                                      as melding_b;
