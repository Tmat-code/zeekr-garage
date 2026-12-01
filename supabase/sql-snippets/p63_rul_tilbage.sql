-- P63: rul migrationen tilbage (KUN hvis noget går helt galt). Sletter alle svar.
-- Kør EFTER at appen er rullet tilbage i Coolify.
drop trigger if exists p63_ota_dublet_vaern on public.software_update_models;
drop function if exists public.p63_ota_dublet_vaern();
drop function if exists public.ota_svar_oversigt();
drop function if exists public.ota_svar_tal(uuid);
drop function if exists public.ota_svar_fjern(uuid, uuid, text);
drop function if exists public.ota_svar_saet(uuid, uuid, text, text);
drop function if exists public.ota_spoergsmaal_aktivt(uuid, uuid);
drop table if exists public.issue_ota_svar;
alter table public.software_updates drop constraint if exists software_updates_version_regel;
drop index if exists public.software_updates_noegle_idx;
alter table public.software_updates drop column if exists version_noegle;
drop function if exists public.ota_version_visning(text);
drop function if exists public.ota_version_noegle(text);
