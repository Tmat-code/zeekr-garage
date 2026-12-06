-- P94b oprydning efter live-testen: fjerner alle koblinger UNDTAGEN den rigtige
-- selealarm-kobling (OS 3.0.3 på 7GT, linje 7 <-> "Sikkerhedssele advarsel er
-- der stadig efter opdatering til 3.0.3"), som Torben må beholde.
-- Skal den også væk, så kør i stedet linjen nederst (fjern "--").
-- Rører kun issue_ota_naevnt (ingen meldinger, ingen status, ingen OTA'er).
delete from public.issue_ota_naevnt n
 where not (
   n.linje_nr = 7
   and n.issue_id in (select id from public.issues
                       where title = 'Sikkerhedssele advarsel er der stadig efter opdatering til 3.0.3')
   and n.update_id in (select su.id from public.software_updates su
                         join public.software_update_models sum on sum.update_id = su.id
                         join public.models m on m.id = sum.model_id
                        where su.version = 'OS 3.0.3' and m.slug = 'zeekr-7gt')
 );

-- Kontrol. Forventet: 1 (selealarmen blev stående) eller 0 (hvis den også er fjernet).
select count(*) as koblinger_tilbage from public.issue_ota_naevnt;

-- Fjern ALT (også selealarmen):
-- delete from public.issue_ota_naevnt;
