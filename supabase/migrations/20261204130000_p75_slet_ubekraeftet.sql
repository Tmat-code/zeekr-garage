-- Zeekr Garage - P75: slet en ubekræftet konto fra Værkstedet
-- ---------------------------------------------------------------------------
-- Aftalt med Torben 4-12-2026:
--  - Mærke "Ikke bekræftet" i Brugere-listen (Adgange) for konti, hvis mail
--    aldrig er bekræftet.
--  - Knap "Slet konto" KUN for admin, og KUN når kontoen aldrig er bekræftet,
--    aldrig har været logget ind, ingen rolle har og intet indhold/stemmer har.
--  - Sletter kontoen HELT (auth.users -> profil, bil fra signup osv. via
--    cascade) - modsat Anonymisér, som efterlader en "Ejer"-skal.
--  - Ingen automatisk oprydning (Torben 4-12: kun knappen).
--
-- "Indhold" findes generelt: ALLE fremmednøgler i public, der peger på
-- profiles/auth.users (eller på brugerens biler), tælles - undtagen de
-- tabeller, signup selv udfylder (profiles, cars, car_private) og
-- mail-indstillingen. Kommer der en ny tabel med en bruger-kolonne, tæller den
-- automatisk med (fejler sikkert: knappen skjules hellere end at slette for
-- meget).
--
-- Idempotent: create or replace / drop if exists.

-- =========================================================================
-- 1) Har kontoen indhold? (intern - ikke til klienter)
-- =========================================================================
create or replace function public.p75_har_indhold(p_user_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  r         record;
  v_fund    boolean;
  v_undtag  oid[] := array_remove(array[
    to_regclass('public.profiles')::oid,
    to_regclass('public.cars')::oid,
    to_regclass('public.car_private')::oid,
    to_regclass('public.svar_mail_indstilling')::oid
  ], null);
begin
  for r in
    select c.conrelid::regclass as tabel,
           a.attname            as kolonne,
           c.confrelid          as maal
      from pg_constraint c
      join pg_class k      on k.oid = c.conrelid
      join pg_namespace n  on n.oid = k.relnamespace
      join pg_attribute a  on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
     where c.contype = 'f'
       and array_length(c.conkey, 1) = 1
       and n.nspname = 'public'
       and c.confrelid in ('public.profiles'::regclass, 'auth.users'::regclass, 'public.cars'::regclass)
       and not (c.conrelid = any (v_undtag))
  loop
    if r.maal = 'public.cars'::regclass then
      execute format(
        'select exists (select 1 from %s t join public.cars b on b.id = t.%I where b.owner_id = $1)',
        r.tabel, r.kolonne)
        into v_fund using p_user_id;
    else
      execute format('select exists (select 1 from %s where %I = $1)', r.tabel, r.kolonne)
        into v_fund using p_user_id;
    end if;
    if v_fund then
      return true;
    end if;
  end loop;

  -- Filer i storage (profilbillede, billeder, video) uden fremmednøgle.
  if exists (select 1 from storage.objects o where o.owner = p_user_id) then
    return true;
  end if;

  return false;
end;
$$;
revoke all on function public.p75_har_indhold(uuid) from public, anon, authenticated;

-- =========================================================================
-- 2) Kan kontoen slettes? (intern - ikke til klienter)
-- =========================================================================
create or replace function public.p75_kan_slettes(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
           select 1
             from auth.users u
             join public.profiles p on p.id = u.id
            where u.id = p_user_id
              and u.email_confirmed_at is null
              and u.last_sign_in_at is null
              and p.role is null
              and coalesce(u.email, '') not like '%@slettet.invalid'
         )
     and not public.p75_har_indhold(p_user_id);
$$;
revoke all on function public.p75_kan_slettes(uuid) from public, anon, authenticated;

-- =========================================================================
-- 3) Brugere-listen: + ubekraeftet + kan_slettes (kun sand for admin)
--    Returtypen ændres -> drop + create (samme signatur, samme grants).
-- =========================================================================
drop function if exists public.admin_alle_brugere(text, text, text, text, int, int);
create function public.admin_alle_brugere(
  p_soeg   text default '',
  p_rolle  text default null,
  p_status text default null,
  p_sort   text default 'nyeste',
  p_limit  int  default 25,
  p_offset int  default 0
)
returns table (
  id            uuid,
  email         text,
  display_name  text,
  role          text,
  sidst_logget  timestamptz,
  oprettet      timestamptz,
  spaerret_til  timestamptz,
  status        text,
  total         bigint,
  ubekraeftet   boolean,
  kan_slettes   boolean
)
language sql
security definer
set search_path = public, auth
as $$
  with base as (
    select
      p.id,
      u.email,
      p.display_name,
      p.role,
      u.last_sign_in_at as sidst_logget,
      u.created_at      as oprettet,
      p.spaerret_til,
      case
        when p.spaerret_til is null        then 'aktiv'
        when p.spaerret_til <= now()       then 'aktiv'        -- udloebet suspension = fri
        when p.spaerret_til = 'infinity'   then 'bannet'
        else                                    'suspenderet'
      end as status,
      (u.email_confirmed_at is null) as ubekraeftet
    from public.profiles p
    join auth.users u on u.id = p.id
    where public.er_moderator()
      and (
        coalesce(btrim(p_soeg), '') = ''
        or u.email ilike '%' || p_soeg || '%'
        or coalesce(p.display_name, '') ilike '%' || p_soeg || '%'
      )
      and (
        p_rolle is null
        or (p_rolle = 'ingen' and p.role is null)
        or p.role = p_rolle
      )
  ),
  filtreret as (
    select * from base
    where p_status is null or status = p_status
  ),
  side as (
    select
      f.*,
      count(*) over () as total
    from filtreret f
    order by
      case when p_sort = 'navn'  then lower(coalesce(f.display_name, f.email)) end asc,
      case when p_sort = 'aktiv' then f.sidst_logget end desc nulls last,
      f.oprettet desc
    limit  greatest(1, least(coalesce(p_limit, 25), 100))
    offset greatest(0, coalesce(p_offset, 0))
  )
  select
    s.id, s.email, s.display_name, s.role, s.sidst_logget, s.oprettet,
    s.spaerret_til, s.status, s.total, s.ubekraeftet,
    -- P75: kun beregnet for ubekræftede, og kun når den der spørger er admin.
    case when s.ubekraeftet and public.er_admin() then public.p75_kan_slettes(s.id) else false end
      as kan_slettes
  from side s
  order by
    case when p_sort = 'navn'  then lower(coalesce(s.display_name, s.email)) end asc,
    case when p_sort = 'aktiv' then s.sidst_logget end desc nulls last,
    s.oprettet desc;
$$;
revoke all on function public.admin_alle_brugere(text, text, text, text, int, int) from public;
grant execute on function public.admin_alle_brugere(text, text, text, text, int, int) to authenticated;

-- =========================================================================
-- 4) Slet kontoen (kun admin)
-- =========================================================================
create or replace function public.admin_slet_ubekraeftet(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_mail text;
  v_navn text;
begin
  if not public.er_admin() then
    raise exception 'P75: kun admin kan slette konti';
  end if;
  if p_user_id is null or p_user_id = auth.uid() then
    raise exception 'P75: kontoen kan ikke slettes';
  end if;

  -- Lås rækken, så en samtidig bekræftelse/login ikke smutter igennem.
  select lower(u.email) into v_mail from auth.users u where u.id = p_user_id for update;
  if not found then
    raise exception 'P75: kontoen findes ikke';
  end if;
  if not public.p75_kan_slettes(p_user_id) then
    raise exception 'P75: kontoen kan ikke slettes';
  end if;

  select p.display_name into v_navn from public.profiles p where p.id = p_user_id;

  -- Spor til staben: hvem slettede hvad (kun navnet, ikke mailen).
  insert into public.moderation_log (handling, maal_type, maal_id, grund, snapshot, udfoert_af)
  values ('slet_ubekraeftet', 'user', p_user_id, null, v_navn, auth.uid());

  if v_mail is not null then
    delete from public.pending_invitations where lower(email) = v_mail;
  end if;

  -- Login-loggen gemmer mailen (som P55). Må aldrig vælte sletningen.
  if to_regclass('auth.audit_log_entries') is not null then
    begin
      delete from auth.audit_log_entries a
       where a.payload->>'actor_id' = p_user_id::text
          or a.payload->'traits'->>'user_id' = p_user_id::text
          or (v_mail is not null
              and (lower(a.payload->>'actor_username') = v_mail
                   or lower(a.payload->'traits'->>'user_email') = v_mail));
    exception when insufficient_privilege then
      raise warning 'P75: ingen ret til at slette i auth.audit_log_entries';
    end;
  end if;

  -- Selve kontoen. Cascade tager profil, bil fra signup, identiteter, sessioner.
  delete from auth.users where id = p_user_id;
end;
$$;
revoke all on function public.admin_slet_ubekraeftet(uuid) from public, anon;
grant execute on function public.admin_slet_ubekraeftet(uuid) to authenticated;
