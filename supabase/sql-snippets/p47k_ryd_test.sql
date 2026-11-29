-- P47k live-test oprydning (29-11-2026).
-- Fjerner de to rapport-log-rækker, som Claudes CSV-forhåndsvisninger lavede
-- (fetch, ingen fil gemt): Torben, csv, fejl, top 20, 29-11 kl. 14.12 dansk tid
-- (13.12 UTC). Der var to kald, fordi Chrome-værktøjet blokerede svaret på det
-- første (forespørgsels-strengen i resultatet) - begge lavede en række.

-- Forhåndsvisning: skal vise præcis 2 rækker
select id, navn, format, type, antal, created_at
  from public.rapport_log
 where created_at >= '2026-11-29 13:12:00+00'
   and created_at <  '2026-11-29 13:13:00+00'
   and format = 'csv' and type = 'fejl' and antal = '20';

begin;

delete from public.rapport_log
 where created_at >= '2026-11-29 13:12:00+00'
   and created_at <  '2026-11-29 13:13:00+00'
   and format = 'csv' and type = 'fejl' and antal = '20';

commit;

-- Kontrol: skal give 0
select count(*) as tilbage
  from public.rapport_log
 where created_at >= '2026-11-29 13:12:00+00'
   and created_at <  '2026-11-29 13:13:00+00'
   and format = 'csv' and type = 'fejl' and antal = '20';
