-- P63 (1-12-2026): "Stadig der / Rettet for mig" efter en OTA.
--
-- Afklaret med Torben 1-12:
--  - Kun FEJL (ikke ønsker), kun åbne (ny/bekraeftet/sendt_til_zeekr), ikke
--    sammenlagte P43-dubletter.
--  - Spørgsmålet styres af OTA-siden: det vises på en fejl, når der er lagt
--    en OTA ind for en af fejlens modeller, som er nyere end meldingen.
--  - Kun ejere af en model, fejlen gælder for (bil i Min garage), kan svare.
--  - Ejeren vælger sin version fra OTA-siden for modellen, eller skriver den
--    selv efter fast regel (ingen fri tekst). Skrevne versioner tælles under
--    nøglen; lægger Torben samme version ind senere, kommer svarene med.
--  - Ét svar pr. ejer pr. melding pr. model pr. version; kan skiftes og fjernes.
--  - Holdes ADSKILT fra "mig med" (confirmations røres ikke).
--  - Svar overlever konto-sletning (user_id -> null), som stemmerne (P44/P54).
--  - OTA-siden: versionen skal følge reglen (nye/rettede opslag), og samme
--    version må ikke ligge to gange på samme model.
--
-- Idempotent: kan køres flere gange.

-- ===========================================================================
-- 1) Versions-reglen (SPEJL af lib/ota-version.ts - ret begge steder)
-- ===========================================================================
create or replace function public.ota_version_noegle(p text)
returns text
language sql
immutable
as $$
  select m[2] || coalesce(m[3], '')
    from (select regexp_match(
            lower(regexp_replace(btrim(coalesce(p, '')), '\s+', ' ', 'g')),
            '^(?:zeekr\s*)?(os|ota)?\s*v?\s*(\d{1,3}(?:\.\d{1,3}){0,3})\s*([a-z])?$'
          ) as m
          where length(btrim(coalesce(p, ''))) between 1 and 40) x;
$$;

create or replace function public.ota_version_visning(p text)
returns text
language sql
immutable
as $$
  select upper(coalesce(m[1], 'os')) || ' ' || m[2] || coalesce(m[3], '')
    from (select regexp_match(
            lower(regexp_replace(btrim(coalesce(p, '')), '\s+', ' ', 'g')),
            '^(?:zeekr\s*)?(os|ota)?\s*v?\s*(\d{1,3}(?:\.\d{1,3}){0,3})\s*([a-z])?$'
          ) as m
          where length(btrim(coalesce(p, ''))) between 1 and 40) x;
$$;

-- ===========================================================================
-- 2) OTA-siden: nøgle-kolonne + regel for nye/rettede opslag
-- ===========================================================================
alter table public.software_updates
  add column if not exists version_noegle text
  generated always as (public.ota_version_noegle(version)) stored;

create index if not exists software_updates_noegle_idx
  on public.software_updates(version_noegle);

-- NOT VALID: gamle opslag tjekkes ikke (kontrol-SQL'en viser dem), men alle
-- nye og rettede skal følge reglen.
do $$
begin
  if not exists (select 1 from pg_constraint
                  where conname = 'software_updates_version_regel'
                    and conrelid = 'public.software_updates'::regclass) then
    alter table public.software_updates
      add constraint software_updates_version_regel
      check (version_noegle is not null) not valid;
  end if;
end $$;

-- Samme version må ikke ligge to gange på samme model. Tjekkes når en model
-- kobles på et opslag (både opret og ret går gennem saet_ota_modeller).
create or replace function public.p63_ota_dublet_vaern()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare v_noegle text;
begin
  select version_noegle into v_noegle from public.software_updates where id = new.update_id;
  if v_noegle is null then return new; end if;
  if exists (
    select 1
      from public.software_update_models sum
      join public.software_updates su on su.id = sum.update_id
     where sum.model_id = new.model_id
       and sum.update_id <> new.update_id
       and su.version_noegle = v_noegle
  ) then
    raise exception 'Versionen findes allerede for den model.';
  end if;
  return new;
end;
$$;

drop trigger if exists p63_ota_dublet_vaern on public.software_update_models;
create trigger p63_ota_dublet_vaern
  before insert or update on public.software_update_models
  for each row execute function public.p63_ota_dublet_vaern();

-- ===========================================================================
-- 3) Svar-tabellen
-- ===========================================================================
create table if not exists public.issue_ota_svar (
  id              uuid primary key default gen_random_uuid(),
  issue_id        uuid not null references public.issues(id) on delete cascade,
  user_id         uuid references public.profiles(id) on delete set null,
  model_id        uuid not null references public.models(id) on delete cascade,
  version_noegle  text not null,
  version_visning text not null,
  svar            text not null check (svar in ('stadig', 'rettet')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (issue_id, user_id, model_id, version_noegle)
);
create index if not exists issue_ota_svar_issue_idx on public.issue_ota_svar(issue_id);
create index if not exists issue_ota_svar_user_idx on public.issue_ota_svar(user_id);

alter table public.issue_ota_svar enable row level security;

-- Man ser kun sine egne rækker. Tallene for alle hentes via ota_svar_tal().
-- Ingen skrive-policies: skrivning kun via RPC'erne nedenfor.
drop policy if exists issue_ota_svar_egne on public.issue_ota_svar;
create policy issue_ota_svar_egne on public.issue_ota_svar
  for select to authenticated using (user_id = auth.uid());

revoke all on public.issue_ota_svar from anon;
grant select on public.issue_ota_svar to authenticated;

-- ===========================================================================
-- 4) Er spørgsmålet aktivt for (melding, model)?
--    Åben fejl, ikke sammenlagt, modellen hører til fejlen, og der er lagt en
--    OTA ind for modellen, som er nyere end meldingen (udgivet efter meldingens
--    danske dato ELLER lagt ind efter meldingen).
-- ===========================================================================
create or replace function public.ota_spoergsmaal_aktivt(p_issue_id uuid, p_model_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.issues i
      join public.issue_models im on im.issue_id = i.id and im.model_id = p_model_id
     where i.id = p_issue_id
       and i.type = 'fejl'
       and i.status::text in ('ny', 'bekraeftet', 'sendt_til_zeekr')
       and i.sammenlagt_i is null
       and exists (
         select 1
           from public.software_update_models sum
           join public.software_updates su on su.id = sum.update_id
          where sum.model_id = p_model_id
            and (su.released_at > (i.created_at at time zone 'Europe/Copenhagen')::date
                 or su.created_at > i.created_at)
       )
  );
$$;

grant execute on function public.ota_spoergsmaal_aktivt(uuid, uuid) to anon, authenticated;

-- ===========================================================================
-- 5) Svar / skift svar
-- ===========================================================================
create or replace function public.ota_svar_saet(
  p_issue_id uuid,
  p_model_id uuid,
  p_version  text,
  p_svar     text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_mig     uuid := auth.uid();
  v_noegle  text;
  v_visning text;
  n_egne    int;
begin
  if v_mig is null then raise exception 'P63: log ind'; end if;
  if public.er_slettet_konto() or public.er_bruger_spaerret() then
    raise exception 'P63: spaerret';
  end if;
  if p_svar is null or p_svar not in ('stadig', 'rettet') then
    raise exception 'P63: ugyldigt svar';
  end if;
  if not public.ota_spoergsmaal_aktivt(p_issue_id, p_model_id) then
    raise exception 'P63: ikke aktivt';
  end if;
  if not exists (select 1 from public.cars
                  where owner_id = v_mig and model_id = p_model_id) then
    raise exception 'P63: ikke ejer';
  end if;

  v_noegle := public.ota_version_noegle(p_version);
  if v_noegle is null then raise exception 'P63: ugyldig version'; end if;

  -- Står versionen på OTA-siden for modellen, bruges dens skrivemåde.
  select su.version into v_visning
    from public.software_updates su
    join public.software_update_models sum on sum.update_id = su.id
   where sum.model_id = p_model_id and su.version_noegle = v_noegle
   order by su.released_at desc
   limit 1;
  v_visning := coalesce(v_visning, public.ota_version_visning(p_version));

  -- Loft mod fejltastninger: højst 10 versioner pr. ejer pr. melding.
  select count(*) into n_egne from public.issue_ota_svar
   where issue_id = p_issue_id and user_id = v_mig
     and not (model_id = p_model_id and version_noegle = v_noegle);
  if n_egne >= 10 then raise exception 'P63: for mange'; end if;

  insert into public.issue_ota_svar
    (issue_id, user_id, model_id, version_noegle, version_visning, svar)
  values (p_issue_id, v_mig, p_model_id, v_noegle, v_visning, p_svar)
  on conflict (issue_id, user_id, model_id, version_noegle)
  do update set svar = excluded.svar,
                version_visning = excluded.version_visning,
                updated_at = now();

  return jsonb_build_object('noegle', v_noegle, 'visning', v_visning);
end;
$$;

revoke all on function public.ota_svar_saet(uuid, uuid, text, text) from public, anon;
grant execute on function public.ota_svar_saet(uuid, uuid, text, text) to authenticated;

-- ===========================================================================
-- 6) Fjern eget svar
-- ===========================================================================
create or replace function public.ota_svar_fjern(
  p_issue_id uuid,
  p_model_id uuid,
  p_noegle   text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'P63: log ind'; end if;
  if public.er_slettet_konto() then raise exception 'P63: spaerret'; end if;
  delete from public.issue_ota_svar
   where issue_id = p_issue_id and model_id = p_model_id
     and version_noegle = p_noegle and user_id = auth.uid();
end;
$$;

revoke all on function public.ota_svar_fjern(uuid, uuid, text) from public, anon;
grant execute on function public.ota_svar_fjern(uuid, uuid, text) to authenticated;

-- ===========================================================================
-- 7) Tallene på én melding (alle, også anonyme, kan se dem - ingen navne)
--    lagt_ind = versionen står på OTA-siden for modellen.
-- ===========================================================================
create or replace function public.ota_svar_tal(p_issue_id uuid)
returns table (
  model_id        uuid,
  version_noegle  text,
  version_visning text,
  stadig          int,
  rettet          int,
  lagt_ind        boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select s.model_id,
         s.version_noegle,
         coalesce(
           (select su.version from public.software_updates su
              join public.software_update_models sum on sum.update_id = su.id
             where sum.model_id = s.model_id and su.version_noegle = s.version_noegle
             order by su.released_at desc limit 1),
           min(s.version_visning)
         ),
         count(*) filter (where s.svar = 'stadig')::int,
         count(*) filter (where s.svar = 'rettet')::int,
         exists (select 1 from public.software_updates su
                   join public.software_update_models sum on sum.update_id = su.id
                  where sum.model_id = s.model_id and su.version_noegle = s.version_noegle)
    from public.issue_ota_svar s
   where s.issue_id = p_issue_id
   group by s.model_id, s.version_noegle;
$$;

grant execute on function public.ota_svar_tal(uuid) to anon, authenticated;

-- ===========================================================================
-- 8) Værkstedet: tallene på alle åbne fejl (kun moderator/admin)
-- ===========================================================================
create or replace function public.ota_svar_oversigt()
returns table (
  issue_id        uuid,
  titel           text,
  status          text,
  model_id        uuid,
  model_navn      text,
  version_noegle  text,
  version_visning text,
  stadig          int,
  rettet          int,
  lagt_ind        boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.er_moderator() then raise exception 'Kun moderator/admin.'; end if;
  return query
  select i.id,
         i.title,
         i.status::text,
         s.model_id,
         m.name,
         s.version_noegle,
         coalesce(
           (select su.version from public.software_updates su
              join public.software_update_models sum on sum.update_id = su.id
             where sum.model_id = s.model_id and su.version_noegle = s.version_noegle
             order by su.released_at desc limit 1),
           min(s.version_visning)
         ),
         (count(*) filter (where s.svar = 'stadig'))::int,
         (count(*) filter (where s.svar = 'rettet'))::int,
         exists (select 1 from public.software_updates su
                   join public.software_update_models sum on sum.update_id = su.id
                  where sum.model_id = s.model_id and su.version_noegle = s.version_noegle)
    from public.issue_ota_svar s
    join public.issues i on i.id = s.issue_id
    join public.models m on m.id = s.model_id
   where i.type = 'fejl'
     and i.status::text in ('ny', 'bekraeftet', 'sendt_til_zeekr')
     and i.sammenlagt_i is null
   group by i.id, i.title, i.status, s.model_id, m.name, s.version_noegle;
end;
$$;

revoke all on function public.ota_svar_oversigt() from public, anon;
grant execute on function public.ota_svar_oversigt() to authenticated;
