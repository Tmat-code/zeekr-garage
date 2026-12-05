-- Zeekr Garage - P86: softwareversion som dropdown i feedback-formularen
-- ---------------------------------------------------------------------------
-- Afklaret med Torben 5-12-2026:
--  - Feltet "Softwareversion" bliver en dropdown pr. valgt model, hentet fra
--    garagens OTA-side (software_updates), sidste ca. 12 måneder, nyeste først,
--    intet forvalgt, "Min version står ikke her" -> skriv efter P63-reglen.
--  - Ældre versioner lægges ind på /software KUN som navn + dato (ingen
--    ændringsliste). Nogle datoer kendes kun cirka -> dato_praecision.
--  - Gamle meldinger røres ikke (issues.software_version er urørt).
--
-- 1) software_updates.dato_praecision: 'dag' (som hidtil), 'maaned' eller
--    'kvartal'. released_at er så den første dag i måneden/kvartalet, og siden
--    viser "sep. 2026" / "Q1 2026" i stedet for en dato.
-- 2) issue_models.software_version: versionen PR. MODEL på en melding, altid
--    skrevet efter P63-reglen (= ota_version_visning af sig selv; tekst der
--    slet ikke er en version, fx "nyeste", afvises). Null er
--    tilladt (ønsker, gamle meldinger, bugherrer-synken).
-- 3) admin_ret_ota: en ændringsliste må nu være tom (de ældre opslag har
--    ingen), og retter man datoen, bliver den en præcis dato. admin_opret_ota
--    er URØRT (en ny OTA skal stadig have en ændringsliste + klokken virker).
-- 4) De ældre versioner fra det seneste år lægges ind. created_at sættes til
--    udgivelsesdatoen, så de IKKE starter P63's "Stadig der"-spørgsmål på
--    meldinger, der er nyere end versionen. De oprettes uden om admin_opret_ota,
--    så ejerne får INGEN klokke. En version, der allerede står på modellen,
--    springes over (P63's dublet-værn).
--
-- Idempotent: kan køres flere gange.

-- ===========================================================================
-- 1) Datoens præcision på OTA-opslag
-- ===========================================================================
alter table public.software_updates
  add column if not exists dato_praecision text not null default 'dag';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'software_updates_dato_praecision_check') then
    alter table public.software_updates
      add constraint software_updates_dato_praecision_check
      check (dato_praecision in ('dag', 'maaned', 'kvartal'));
  end if;
end $$;

-- ===========================================================================
-- 2) Version pr. model på en melding
-- ===========================================================================
alter table public.issue_models
  add column if not exists software_version text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'issue_models_version_regel') then
    alter table public.issue_models
      add constraint issue_models_version_regel
      check (software_version is null
             or software_version = coalesce(public.ota_version_visning(software_version), '#'));
  end if;
end $$;

-- ===========================================================================
-- 3) admin_ret_ota: tom ændringsliste tilladt; ny dato = præcis dato
--    (samme signatur og grants som P27; kun de to linjer er nye)
-- ===========================================================================
create or replace function public.admin_ret_ota(
  p_id          uuid,
  p_version     text,
  p_released_at date,
  p_changelog   text,
  p_note        text,
  p_model_ids   uuid[]
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare v_version text; v_changelog text; n_modeller int;
begin
  if not public.er_admin() then raise exception 'Kun admin kan rette OTA-opslag.'; end if;
  if not exists (select 1 from public.software_updates where id = p_id) then
    raise exception 'OTA-opslaget findes ikke.';
  end if;
  v_version   := btrim(p_version);
  v_changelog := btrim(coalesce(p_changelog, ''));
  if v_version   = '' then raise exception 'Giv opslaget en version.'; end if;
  -- P86: tom ændringsliste er tilladt (ældre versioner står kun med navn + dato)
  select count(*) into n_modeller
  from unnest(coalesce(p_model_ids, '{}'::uuid[])) as mid
  where exists (select 1 from public.models m where m.id = mid);
  if n_modeller = 0 then raise exception 'Vaelg mindst een model.'; end if;

  update public.software_updates
     set version         = v_version,
         dato_praecision = case when released_at is distinct from coalesce(p_released_at, current_date)
                                then 'dag' else dato_praecision end,
         released_at     = coalesce(p_released_at, current_date),
         changelog       = v_changelog,
         note            = nullif(btrim(p_note), '')
   where id = p_id;
  perform public.saet_ota_modeller(p_id, p_model_ids);
end;
$$;

revoke all on function public.admin_ret_ota(uuid, text, date, text, text, uuid[]) from public;
grant execute on function public.admin_ret_ota(uuid, text, date, text, text, uuid[]) to authenticated;

-- ===========================================================================
-- 4) Ældre versioner fra det seneste år (kun navn + dato)
--    Kilder 5-12: zeekrstats.nl, zeekr.eu, zeekr-forum.de, Torben.
-- ===========================================================================
do $$
declare
  r record;
  v_model uuid;
  v_id uuid;
begin
  for r in
    select * from (values
      ('zeekr-7gt', 'OS 3.0.3', date '2026-09-29', 'dag'),
      ('zeekr-7gt', 'OS 3.0.2', date '2026-09-01', 'maaned'),
      ('zeekr-7gt', 'OS 3.0.1', date '2026-07-01', 'maaned'),
      ('zeekr-7x',  'OS 2.2a',  date '2026-08-22', 'dag'),
      ('zeekr-7x',  'OS 2.1.2', date '2026-04-01', 'maaned'),
      ('zeekr-7x',  'OS 2.1',   date '2026-01-01', 'maaned'),
      ('zeekr-001', 'OS 1.4.2', date '2026-01-01', 'kvartal'),
      ('zeekr-001', 'OS 1.4',   date '2025-12-01', 'maaned'),
      ('zeekr-x',   'OS 1.4',   date '2026-01-01', 'maaned')
    ) as t(slug, version, dato, praecision)
  loop
    select id into v_model from public.models where slug = r.slug;
    continue when v_model is null;
    -- står versionen allerede på modellen (samme nøgle), springes den over
    continue when exists (
      select 1
        from public.software_update_models sm
        join public.software_updates su on su.id = sm.update_id
       where sm.model_id = v_model
         and su.version_noegle = public.ota_version_noegle(r.version)
    );
    insert into public.software_updates (version, released_at, dato_praecision, changelog, note, created_by, created_at)
    values (r.version, r.dato, r.praecision, '', null, null, r.dato::timestamptz)
    returning id into v_id;
    insert into public.software_update_models (update_id, model_id) values (v_id, v_model);
  end loop;
end $$;
