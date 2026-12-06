-- P93c tilbagerulning - KUN efter at appen er rullet tilbage i Coolify (til
-- commit 1c79da2), ellers fejler push-afsenderen hvert par sekunder (harmløst,
-- men støjende i loggen).
-- Fjerner køen; klokken og P93b (kortet + test-besked) virker som før.
drop function if exists public.push_hent_koe(integer);
drop index if exists public.notifications_push_koe_idx;
alter table public.notifications drop column if exists push_status;
-- Kontrol: false | false
select
  exists (select 1 from information_schema.columns
           where table_schema = 'public' and table_name = 'notifications' and column_name = 'push_status') as kolonne_findes,
  to_regprocedure('public.push_hent_koe(integer)') is not null                                            as funktion_findes;
