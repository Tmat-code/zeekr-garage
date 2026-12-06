-- P94c TRIN 2: melding A over 3-svars-grænsen. Kør EFTER p94c_test_under.sql.
-- Lægger 1 x rettet på "Bilen husker ikke alle indstillinger" (OS 99.0):
-- 2 x stadig + 1 x rettet = 3 svar og flere stadig der -> "ejerne siger nej (2 af 3)"
-- og linjen kommer med i rapporten. Ingen klokke, ingen mail, ingen status ændres.
insert into public.issue_ota_svar (issue_id, user_id, model_id, version_noegle, version_visning, svar)
select i.id, null, m.id, '99.0', 'OS 99.0', 'rettet'
  from public.issues i, public.models m
 where i.title = 'Bilen husker ikke alle indstillinger' and i.sammenlagt_i is null
   and m.slug = 'zeekr-7gt'
   and exists (select 1 from public.software_updates where version_noegle = '99.0');

-- Kontrol: skal give 2 | 1
select
  count(*) filter (where s.svar = 'stadig') as stadig,
  count(*) filter (where s.svar = 'rettet') as rettet
  from public.issue_ota_svar s join public.issues i on i.id = s.issue_id
 where s.version_noegle = '99.0' and i.title = 'Bilen husker ikke alle indstillinger';
