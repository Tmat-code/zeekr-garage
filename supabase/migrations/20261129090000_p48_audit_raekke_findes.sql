-- P48: audit-loggen skjuler "Fortryd" paa haendelser, hvor raekken ikke findes mere.
--
-- Hvorfor: superadmin_revert afviser korrekt med "Raekken findes ikke laengere"
-- (fx et forum-indlaeg der er slettet siden), men knappen stod der indtil man
-- klikkede. Nu giver audit-RPC'erne et felt `raekke_findes`:
--   true  = raekken findes (Fortryd vises, hvis kan_fortrydes)
--   false = raekken er vaek (Fortryd skjules, "Raekken findes ikke laengere")
--   null  = ikke tjekket (op <> 'UPDATE', intet raekke_id, eller tabellen har
--           ingen id-kolonne) - UI'et opfoerer sig som foer.
-- Kun UPDATE-haendelser tjekkes (det er kun dem der kan fortrydes), saa
-- opslagene holdes til hoejst een pr. synlig UPDATE-raekke (sidestoerrelse 50).
--
-- Returtypen aendres -> drop + create (create or replace kan ikke tilfoeje en
-- OUT-kolonne). Grants genskabes som i P32. Idempotent.

-- ---------------------------------------------------------------------------
-- 1) Hjaelper: findes raekken? Security definer (ser forbi RLS), men INGEN
--    execute til klienter - den kaldes kun inde fra de superadmin-gatede RPC'er.
-- ---------------------------------------------------------------------------
create or replace function public.audit_raekke_findes(p_tabel text, p_id text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_findes boolean;
begin
  if p_tabel is null or p_id is null then
    return null;
  end if;
  -- Tabellen er droppet -> raekken kan ikke findes.
  if to_regclass(format('public.%I', p_tabel)) is null then
    return false;
  end if;
  -- Ingen id-kolonne -> vi kan ikke afgoere det (superadmin_revert bruger
  -- ogsaa id); lad UI'et vise knappen som foer.
  if not exists (
    select 1 from information_schema.columns c
    where c.table_schema = 'public' and c.table_name = p_tabel and c.column_name = 'id'
  ) then
    return null;
  end if;
  execute format('select exists (select 1 from public.%I t where t.id::text = $1)', p_tabel)
    into v_findes using p_id;
  return v_findes;
end;
$$;

revoke all on function public.audit_raekke_findes(text, text) from public;
revoke all on function public.audit_raekke_findes(text, text) from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2) superadmin_audit_spor + raekke_findes
-- ---------------------------------------------------------------------------
drop function if exists public.superadmin_audit_spor(uuid, int, int);
create function public.superadmin_audit_spor(
  p_aktoer uuid,
  p_limit  int default 50,
  p_offset int default 0
)
returns table (
  id          bigint,
  op          text,
  tabel       text,
  raekke_id   text,
  old_data    jsonb,
  new_data    jsonb,
  created_at  timestamptz,
  kan_fortrydes boolean,
  raekke_findes boolean,
  total       bigint
)
language sql
security definer
set search_path = public
as $$
  select s.id, s.op, s.tabel, s.raekke_id, s.old_data, s.new_data, s.created_at,
         s.kan_fortrydes,
         case when s.op = 'UPDATE'
              then public.audit_raekke_findes(s.tabel, s.raekke_id) end as raekke_findes,
         s.total
  from (
    select a.id, a.op, a.tabel, a.raekke_id, a.old_data, a.new_data, a.created_at,
           (a.op = 'UPDATE' and public.revert_muligt(a.tabel, a.old_data, a.new_data)) as kan_fortrydes,
           count(*) over () as total
    from public.admin_audit a
    where public.er_superadmin()
      and a.aktoer is not distinct from p_aktoer
    order by a.created_at desc
    limit  greatest(1, least(coalesce(p_limit, 50), 200))
    offset greatest(0, coalesce(p_offset, 0))
  ) s
  order by s.created_at desc;
$$;

-- ---------------------------------------------------------------------------
-- 3) superadmin_audit_seneste + raekke_findes
-- ---------------------------------------------------------------------------
drop function if exists public.superadmin_audit_seneste(int, int);
create function public.superadmin_audit_seneste(
  p_limit  int default 50,
  p_offset int default 0
)
returns table (
  id          bigint,
  op          text,
  tabel       text,
  raekke_id   text,
  old_data    jsonb,
  new_data    jsonb,
  created_at  timestamptz,
  aktoer      uuid,
  aktoer_navn text,
  kan_fortrydes boolean,
  raekke_findes boolean,
  total       bigint
)
language sql
security definer
set search_path = public, auth
as $$
  select s.id, s.op, s.tabel, s.raekke_id, s.old_data, s.new_data, s.created_at,
         s.aktoer, s.aktoer_navn, s.kan_fortrydes,
         case when s.op = 'UPDATE'
              then public.audit_raekke_findes(s.tabel, s.raekke_id) end as raekke_findes,
         s.total
  from (
    select a.id, a.op, a.tabel, a.raekke_id, a.old_data, a.new_data, a.created_at,
           a.aktoer,
           coalesce(nullif(trim(p.display_name), ''), u.email, 'Ukendt') as aktoer_navn,
           (a.op = 'UPDATE' and public.revert_muligt(a.tabel, a.old_data, a.new_data)) as kan_fortrydes,
           count(*) over () as total
    from public.admin_audit a
    left join public.profiles p on p.id = a.aktoer
    left join auth.users u      on u.id = a.aktoer
    where public.er_superadmin()
    order by a.created_at desc
    limit  greatest(1, least(coalesce(p_limit, 50), 200))
    offset greatest(0, coalesce(p_offset, 0))
  ) s
  order by s.created_at desc;
$$;

-- ---------------------------------------------------------------------------
-- 4) Grants som i P32 (gater selv internt paa er_superadmin) + anon ud.
-- ---------------------------------------------------------------------------
revoke all on function public.superadmin_audit_spor(uuid, int, int) from public;
revoke all on function public.superadmin_audit_spor(uuid, int, int) from anon;
grant execute on function public.superadmin_audit_spor(uuid, int, int) to authenticated;

revoke all on function public.superadmin_audit_seneste(int, int) from public;
revoke all on function public.superadmin_audit_seneste(int, int) from anon;
grant execute on function public.superadmin_audit_seneste(int, int) to authenticated;

-- PostgREST: kend den nye returtype med det samme.
notify pgrst, 'reload schema';

-- Verifikation (koer bagefter i Studio - begge skal give true):
--   select
--     exists (select 1 from pg_proc where proname = 'audit_raekke_findes') as hjaelper,
--     pg_get_function_result('public.superadmin_audit_seneste(int,int)'::regprocedure)
--       like '%raekke_findes%' as seneste_har_felt;
