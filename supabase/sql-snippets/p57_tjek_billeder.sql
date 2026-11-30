-- P57: Hvor mange billeder ligger der i dag, og hvilke? (kun læsning, ændrer intet)
-- Kør i Zeekr-Studio (SQL Editor). Send resultatet af begge forespørgsler til Claude,
-- som så henter filerne og tjekker dem for GPS.

-- 1) Overblik pr. bucket
select bucket_id                                  as bucket,
       count(*)                                   as antal,
       string_agg(distinct metadata->>'mimetype', ', ') as typer,
       min(created_at)::date                      as foerste,
       max(created_at)::date                      as seneste
from storage.objects
where bucket_id in ('forum', 'meld', 'besked', 'avatar')
group by bucket_id
order by bucket_id;

-- 2) Alle filer (sti), nyeste først
select bucket_id as bucket, name as sti, metadata->>'mimetype' as type, created_at::date as dato
from storage.objects
where bucket_id in ('forum', 'meld', 'besked', 'avatar')
order by bucket_id, created_at desc;
