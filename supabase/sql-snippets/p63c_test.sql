-- P63c: TEST-data til live-testen af "Sammenlagte dubletter" (samme opsætning
-- som p63b_test.sql - ingen klokke, ingen mail).
--  - Test-OTA "OS 99.0" på Zeekr 7GT (hvis den ikke allerede findes).
--  - På den rigtige melding "Bilen husker ikke alle indstillinger":
--    1 x stadig der fra Testbruger på OS 99.0.
--  - En TEST-dublet "TEST P63c - slettes igen" (7GT) med 2 x stadig (uden ejer)
--    + 1 x rettet fra Testbruger på OS 99.0.
--  Når Claude lægger dubletten ind under originalen, skal Værkstedet vise
--  "2 OTA-svar (1 fra samme ejer fjernet)".
-- Alt fjernes med p63c_ryd_test.sql.
do $$
declare
  v_model uuid;
  v_orig  uuid;
  v_dub   uuid;
  v_ota   uuid;
  v_test  uuid;
  n       int;
begin
  select id into v_model from public.models where slug = 'zeekr-7gt';
  select u.id into v_test from auth.users u where u.email = 'pestell.mathiasen+zeekr@gmail.com';
  if v_test is null then raise exception 'Fandt ikke Testbruger - stop'; end if;

  select count(*) into n from public.issues
   where title = 'Bilen husker ikke alle indstillinger' and sammenlagt_i is null;
  if n <> 1 then raise exception 'Fandt % meldinger med titlen - stop', n; end if;
  select id into v_orig from public.issues
   where title = 'Bilen husker ikke alle indstillinger' and sammenlagt_i is null;

  select su.id into v_ota from public.software_updates su
   where su.version_noegle = '99.0';
  if v_ota is null then
    insert into public.software_updates (version, released_at, changelog, note)
    values ('OS 99.0', current_date, 'TEST - P63c, fjernes igen', 'TEST - P63c')
    returning id into v_ota;
    insert into public.software_update_models (update_id, model_id) values (v_ota, v_model);
  end if;

  insert into public.issue_ota_svar (issue_id, user_id, model_id, version_noegle, version_visning, svar)
  values (v_orig, v_test, v_model, '99.0', 'OS 99.0', 'stadig');

  insert into public.issues (title, description, type, status, sprog)
  values ('TEST P63c - slettes igen', 'Test-melding til P63c. Slettes igen.', 'fejl', 'ny', 'da')
  returning id into v_dub;
  insert into public.issue_models (issue_id, model_id) values (v_dub, v_model);
  insert into public.issue_ota_svar (issue_id, user_id, model_id, version_noegle, version_visning, svar)
  values (v_dub, null, v_model, '99.0', 'OS 99.0', 'stadig'),
         (v_dub, null, v_model, '99.0', 'OS 99.0', 'stadig'),
         (v_dub, v_test, v_model, '99.0', 'OS 99.0', 'rettet');
end $$;

-- Kontrol: skal give 1 | 1 | 3
select
  (select count(*) from public.software_updates where version_noegle = '99.0') as test_ota,
  (select count(*) from public.issue_ota_svar s join public.issues i on i.id = s.issue_id
    where s.version_noegle = '99.0' and i.title = 'Bilen husker ikke alle indstillinger') as svar_original,
  (select count(*) from public.issue_ota_svar s join public.issues i on i.id = s.issue_id
    where s.version_noegle = '99.0' and i.title = 'TEST P63c - slettes igen') as svar_dublet;
