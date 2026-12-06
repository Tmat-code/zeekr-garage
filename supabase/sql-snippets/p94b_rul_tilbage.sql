-- P94b tilbagerulning: fjerner koblingen helt (tabel + funktioner).
-- Rører ikke meldinger, OTA'er eller P63-svar. Den gamle kode (før P94b)
-- virker både med og uden migrationen; den nye kode viser blot ingen mærker
-- uden tabellen.
drop function if exists public.ota_kobling_soeg(uuid, text);
drop function if exists public.ota_kobling_fjern(uuid);
drop function if exists public.ota_kobling_saet(uuid, uuid, int);
drop table if exists public.issue_ota_naevnt;
drop function if exists public.ota_note_linjer(text);
