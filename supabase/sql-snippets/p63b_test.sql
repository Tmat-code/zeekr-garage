-- P63b: TEST-data til live-testen. Ingen klokke, ingen mail.
--  - Test-OTA "OS 99.0" på Zeekr 7GT (hvis den ikke allerede findes).
--  - På den rigtige melding "Bilen husker ikke alle indstillinger":
--    5 x stadig der + 2 x rettet på OS 99.0 (test-svar uden ejer).
--  - En TEST-dublet "TEST P63b - slettes igen" (7GT) med 2 x stadig + 1 x
--    rettet på OS 99.0, så Claude kan prøve sammenlægning + fortryd.
-- Alt fjernes med p63b_ryd_test.sql.
do $$
declare
  v_model uuid;
  v_orig  uuid;
  v_dub   uuid;
  v_ota   uuid;
  n       int;
begin
  select id into v_model from public.models where slug = 'zeekr-7gt';
  select count(*) into n from public.issues
   where title = 'Bilen husker ikke alle indstillinger' and sammenlagt_i is null;
  if n <> 1 then raise exception 'Fandt % meldinger med titlen - stop', n; end if;
  select id into v_orig from public.issues
   where title = 'Bilen husker ikke alle indstillinger' and sammenlagt_i is null;

  select su.id into v_ota from public.software_updates su
   where su.version_noegle = '99.0';
  if v_ota is null then
    insert into public.software_updates (version, released_at, changelog, note)
    values ('OS 99.0', current_date, 'TEST - P63b, fjernes igen', 'TEST - P63b')
    returning id into v_ota;
    insert into public.software_update_models (update_id, model_id) values (v_ota, v_model);
  end if;

  insert into public.issue_ota_svar (issue_id, user_id, model_id, version_noegle, version_visning, svar)
  select v_orig, null, v_model, '99.0', 'OS 99.0', s
    from unnest(array['stadig','stadig','stadig','stadig','stadig','rettet','rettet']) s;

  insert into public.issues (title, description, type, status, sprog)
  values ('TEST P63b - slettes igen', 'Test-melding til P63b. Slettes igen.', 'fejl', 'ny', 'da')
  returning id into v_dub;
  insert into public.issue_models (issue_id, model_id) values (v_dub, v_model);
  insert into public.issue_ota_svar (issue_id, user_id, model_id, version_noegle, version_visning, svar)
  select v_dub, null, v_model, '99.0', 'OS 99.0', s
    from unnest(array['stadig','stadig','rettet']) s;
end $$;

-- Kontrol: skal give 1 | 7 | 3
select
  (select count(*) from public.software_updates where version_noegle = '99.0') as test_ota,
  (select count(*) from public.issue_ota_svar s join public.issues i on i.id = s.issue_id
    where s.version_noegle = '99.0' and i.title = 'Bilen husker ikke alle indstillinger') as svar_original,
  (select count(*) from public.issue_ota_svar s join public.issues i on i.id = s.issue_id
    where s.version_noegle = '99.0' and i.title = 'TEST P63b - slettes igen') as svar_dublet;
