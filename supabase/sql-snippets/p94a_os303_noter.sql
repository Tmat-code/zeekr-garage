-- P94a (6-12-2026): ændringslisten til 7GT OS 3.0.3 (udrullet 29-09-2026).
-- Versionen står allerede på OTA-siden fra P86 (kun navn + dato). Her fyldes
-- noten ind, oversat til dansk fra Zeekrs engelske original (Torben 6-12).
-- Ingen klokke til ejerne (rører kun changelog). Datoen og created_at er urørte,
-- så P63-spørgsmålet ændrer sig ikke. sv/en/nb maskinoversættes af sig selv.
-- Kan fortrydes: sæt changelog tilbage til '' (samme where).

update public.software_updates su
   set changelog = $noter$Forbedret funktion til nem ind- og udstigning (Easy Entry/Exit).
Optimeret visning af startskærmen (HMI).
Rettet oversættelser og tekstvisning på græsk og bulgarsk.
Bedre ydeevne for den automatiske parkeringsassistent (APA), og mindre fejl er rettet.
Bedre reaktion fra adaptiv fartpilot (ACC) og vognbaneassistent (LCC), og bedre overstyring med speederen.
Forbedret genoptagelse af adaptiv fartpilot (ACC) for en blødere og mere komfortabel kørsel.
Selealarm (påmindelse om sikkerhedssele): forbedret, så den giver færre falske advarsler.$noter$
 where su.version = 'OS 3.0.3'
   and exists (select 1
                 from public.software_update_models sum
                 join public.models m on m.id = sum.model_id
                where sum.update_id = su.id and m.slug = 'zeekr-7gt');
