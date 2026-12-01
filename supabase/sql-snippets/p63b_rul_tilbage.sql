-- P63b: rul migrationen tilbage (kun hvis noget går helt galt).
-- Den gamle kode (før P63b) bruger ikke noget herfra. Svar, der allerede er
-- flyttet ved en sammenlægning, bliver liggende på originalen.
drop trigger if exists p63b_saml_ota_svar on public.issue_sammenlaegninger;
drop trigger if exists p63b_fortryd_ota_svar on public.issue_sammenlaegninger;
drop function if exists public.p63b_saml_ota_svar();
drop function if exists public.p63b_fortryd_ota_svar();
drop function if exists public.rapport_ota_svar(uuid[]);
