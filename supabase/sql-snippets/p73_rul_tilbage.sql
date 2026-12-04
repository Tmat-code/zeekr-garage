-- P73: rul migrationen tilbage (kun hvis noget går helt galt - og først efter
-- appen er rullet tilbage i Coolify, ellers fejler Min garage-feltet stille).
drop function if exists public.p73_svar_mail_klar(uuid);
drop function if exists public.p73_svar_mail_fejlet(uuid, uuid, uuid);
drop function if exists public.p73_traad_laest(uuid);
drop function if exists public.p73_saet_svar_mail(boolean);
drop function if exists public.p73_afmeld(uuid);
drop table if exists public.svar_mail_traad;
drop table if exists public.svar_mail_log;
drop table if exists public.svar_mail_indstilling;
