-- P47g live-test oprydning (29-11-2026).
-- Fjerner den ene rapport-log-række, som Claudes CSV-forhåndsvisning lavede
-- som kendt tidspunkt: Torben, csv, fejl, top 20, 29-11 kl. 12.33 dansk tid
-- (11.33 UTC). Rapport-markeringen blev fortrudt straks i UI'et - den
-- fortrudte rapport_markering-række og audit-rækkerne bliver liggende
-- (append-only, som ved P47b).

-- Forhåndsvisning: skal vise præcis 1 række
select id, navn, format, type, antal, created_at
  from public.rapport_log
 where created_at >= '2026-11-29 11:33:00+00'
   and created_at <  '2026-11-29 11:34:00+00'
   and format = 'csv' and type = 'fejl' and antal = '20';

begin;

delete from public.rapport_log
 where created_at >= '2026-11-29 11:33:00+00'
   and created_at <  '2026-11-29 11:34:00+00'
   and format = 'csv' and type = 'fejl' and antal = '20';

commit;

-- Kontrol: skal give 0
select count(*) as tilbage
  from public.rapport_log
 where created_at >= '2026-11-29 11:33:00+00'
   and created_at <  '2026-11-29 11:34:00+00'
   and format = 'csv' and type = 'fejl' and antal = '20';
