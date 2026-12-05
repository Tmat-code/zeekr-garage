-- P86 tilbagerulning (kun hvis noget går helt galt). Kør EFTER Coolify er rullet
-- tilbage til koden før P86 - den gamle kode kender ikke de nye kolonner.
-- Fjerner de 9 ældre versioner, kolonnerne og sætter admin_ret_ota tilbage til P27.
-- NB: versioner pr. model på meldinger, der er sendt efter P86, forsvinder
-- (den samlede tekst på meldingen, fx "7GT OS 3.0.4 · 7X OS 2.3", bliver stående).
begin;

delete from public.software_updates
 where changelog = '' and created_by is null
   and version in ('OS 3.0.3', 'OS 3.0.2', 'OS 3.0.1', 'OS 2.2a', 'OS 2.1.2', 'OS 2.1', 'OS 1.4.2', 'OS 1.4');

alter table public.issue_models drop constraint if exists issue_models_version_regel;
alter table public.issue_models drop column if exists software_version;
alter table public.software_updates drop constraint if exists software_updates_dato_praecision_check;
alter table public.software_updates drop column if exists dato_praecision;

create or replace function public.admin_ret_ota(
  p_id uuid, p_version text, p_released_at date, p_changelog text, p_note text, p_model_ids uuid[]
)
returns void language plpgsql security definer set search_path = public
as $$
declare v_version text; v_changelog text; n_modeller int;
begin
  if not public.er_admin() then raise exception 'Kun admin kan rette OTA-opslag.'; end if;
  if not exists (select 1 from public.software_updates where id = p_id) then
    raise exception 'OTA-opslaget findes ikke.';
  end if;
  v_version   := btrim(p_version);
  v_changelog := btrim(p_changelog);
  if v_version   = '' then raise exception 'Giv opslaget en version.'; end if;
  if v_changelog = '' then raise exception 'Changeloggen maa ikke vaere tom.'; end if;
  select count(*) into n_modeller
  from unnest(coalesce(p_model_ids, '{}'::uuid[])) as mid
  where exists (select 1 from public.models m where m.id = mid);
  if n_modeller = 0 then raise exception 'Vaelg mindst een model.'; end if;
  update public.software_updates
     set version = v_version, released_at = coalesce(p_released_at, current_date),
         changelog = v_changelog, note = nullif(btrim(p_note), '')
   where id = p_id;
  perform public.saet_ota_modeller(p_id, p_model_ids);
end;
$$;

commit;
