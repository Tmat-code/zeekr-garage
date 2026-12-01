-- P63b (1-12-2026): rapport-linjen "efter OTA" + P43 flytter OTA-svar med.
--
-- Afklaret med Torben 1-12:
--  - Rapporten viser pr. fejl og model den NYESTE version fra OTA-siden, som
--    ejerne har svaret på ("Efter OS 3.0.5 (7GT): stadig til stede hos 5,
--    rettet hos 2"). Selvskrevne versioner kommer ikke med (som Værkstedets
--    lister). Den nyeste vælges i koden (lib/ota-rapport.ts).
--  - P43: lægges en dublet sammen, flyttes dens OTA-svar med over i
--    originalen. Har samme ejer svaret på samme model + version på begge,
--    gælder ORIGINALENS svar; dublettens gemmes, så "Fortryd" giver det
--    tilbage (samme regel som stemmerne).
--
-- P43-delen er lagt i en BEFORE-trigger på issue_sammenlaegninger, så de lange
-- P43-funktioner (feedback_saml_dublet / feedback_fortryd_sammenlaegning) er
-- URØRTE. Tabellen har ingen skrive-policies, så triggeren kører kun fra de to
-- RPC'er. Flyttelisten lægges i samme `flyttet`-jsonb (nøglerne `ota_svar` og
-- `droppede_ota_svar`), så den ses i Audit som en del af sammenlægningen.
--
-- Idempotent: kan køres flere gange.

-- ===========================================================================
-- 1) Rapporten: OTA-svar på de valgte meldinger (kun versioner fra OTA-siden)
-- ===========================================================================
create or replace function public.rapport_ota_svar(p_issue_ids uuid[])
returns table (
  issue_id        uuid,
  model_id        uuid,
  model_navn      text,
  version_noegle  text,
  version_visning text,
  stadig          int,
  rettet          int
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.er_moderator() then raise exception 'Kun moderator/admin.'; end if;
  return query
  select s.issue_id,
         s.model_id,
         m.name,
         s.version_noegle,
         (select su.version from public.software_updates su
            join public.software_update_models sum on sum.update_id = su.id
           where sum.model_id = s.model_id and su.version_noegle = s.version_noegle
           order by su.released_at desc limit 1),
         (count(*) filter (where s.svar = 'stadig'))::int,
         (count(*) filter (where s.svar = 'rettet'))::int
    from public.issue_ota_svar s
    join public.models m on m.id = s.model_id
   where s.issue_id = any(p_issue_ids)
     and exists (select 1 from public.software_updates su
                   join public.software_update_models sum on sum.update_id = su.id
                  where sum.model_id = s.model_id and su.version_noegle = s.version_noegle)
   group by s.issue_id, s.model_id, m.name, s.version_noegle;
end;
$$;

revoke all on function public.rapport_ota_svar(uuid[]) from public, anon;
grant execute on function public.rapport_ota_svar(uuid[]) to authenticated;

-- ===========================================================================
-- 2) P43: sammenlægning flytter dublettens OTA-svar over i originalen
-- ===========================================================================
create or replace function public.p63b_saml_ota_svar()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_droppede jsonb;
  v_flyttet  jsonb;
begin
  -- Samme ejer + model + version findes allerede på originalen -> originalens
  -- svar gælder; dublettens gemmes til fortryd. (Rækker uden ejer - slettet
  -- konto - støder aldrig sammen og flyttes altid.)
  with drop_raekker as (
    delete from public.issue_ota_svar s
     where s.issue_id = new.dublet_id
       and s.user_id is not null
       and exists (select 1 from public.issue_ota_svar x
                    where x.issue_id = new.original_id
                      and x.user_id = s.user_id
                      and x.model_id = s.model_id
                      and x.version_noegle = s.version_noegle)
    returning to_jsonb(s.*) as r
  )
  select coalesce(jsonb_agg(r), '[]'::jsonb) into v_droppede from drop_raekker;

  with flyt as (
    update public.issue_ota_svar set issue_id = new.original_id
     where issue_id = new.dublet_id
    returning id
  )
  select coalesce(jsonb_agg(id), '[]'::jsonb) into v_flyttet from flyt;

  new.flyttet := coalesce(new.flyttet, '{}'::jsonb)
    || jsonb_build_object('ota_svar', v_flyttet, 'droppede_ota_svar', v_droppede);
  return new;
end;
$$;

create or replace function public.p63b_fortryd_ota_svar()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Kun når sammenlægningen fortrydes (fortrudt_at sættes).
  if old.fortrudt_at is not null or new.fortrudt_at is null then
    return new;
  end if;

  -- a) Flyttede svar tilbage (dem der stadig ligger på originalen).
  update public.issue_ota_svar s set issue_id = new.dublet_id
   where s.issue_id = new.original_id
     and s.id in (select (x #>> '{}')::uuid
                    from jsonb_array_elements(coalesce(new.flyttet->'ota_svar', '[]'::jsonb)) x)
     and not exists (select 1 from public.issue_ota_svar y
                      where y.issue_id = new.dublet_id
                        and y.user_id is not distinct from s.user_id
                        and y.user_id is not null
                        and y.model_id = s.model_id
                        and y.version_noegle = s.version_noegle);

  -- b) Droppede svar genskabes på dubletten, hvis ejer og model stadig findes.
  insert into public.issue_ota_svar
  select (jsonb_populate_record(null::public.issue_ota_svar, r)).*
    from jsonb_array_elements(coalesce(new.flyttet->'droppede_ota_svar', '[]'::jsonb)) r
   where exists (select 1 from public.profiles p where p.id = (r->>'user_id')::uuid)
     and exists (select 1 from public.models m where m.id = (r->>'model_id')::uuid)
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists p63b_saml_ota_svar on public.issue_sammenlaegninger;
create trigger p63b_saml_ota_svar
  before insert on public.issue_sammenlaegninger
  for each row execute function public.p63b_saml_ota_svar();

drop trigger if exists p63b_fortryd_ota_svar on public.issue_sammenlaegninger;
create trigger p63b_fortryd_ota_svar
  before update on public.issue_sammenlaegninger
  for each row execute function public.p63b_fortryd_ota_svar();

-- ===========================================================================
-- 3) Opsamling: svar, der allerede ligger på en sammenlagt dublet (før denne
--    migration), flyttes efter samme regel. Pr. 1-12 er der ingen.
--    Registreres i den aktive sammenlægnings flyttet-jsonb, så fortryd virker.
-- ===========================================================================
do $$
declare
  s record;
  v_droppede jsonb;
  v_flyttet  jsonb;
begin
  for s in select * from public.issue_sammenlaegninger
            where fortrudt_at is null
              and exists (select 1 from public.issue_ota_svar a where a.issue_id = dublet_id)
  loop
    with drop_raekker as (
      delete from public.issue_ota_svar x
       where x.issue_id = s.dublet_id
         and x.user_id is not null
         and exists (select 1 from public.issue_ota_svar y
                      where y.issue_id = s.original_id and y.user_id = x.user_id
                        and y.model_id = x.model_id and y.version_noegle = x.version_noegle)
      returning to_jsonb(x.*) as r
    )
    select coalesce(jsonb_agg(r), '[]'::jsonb) into v_droppede from drop_raekker;

    with flyt as (
      update public.issue_ota_svar set issue_id = s.original_id
       where issue_id = s.dublet_id
      returning id
    )
    select coalesce(jsonb_agg(id), '[]'::jsonb) into v_flyttet from flyt;

    update public.issue_sammenlaegninger
       set flyttet = flyttet || jsonb_build_object(
             'ota_svar', coalesce(flyttet->'ota_svar', '[]'::jsonb) || v_flyttet,
             'droppede_ota_svar', coalesce(flyttet->'droppede_ota_svar', '[]'::jsonb) || v_droppede)
     where id = s.id;
  end loop;
end $$;
