-- P90 tilbagerulning: admin_alle_brugere tilbage til P75-versionen (uden 'ubekraeftet'-filter og uden paamindet).
-- Kør KUN efter appen er rullet tilbage i Coolify (til 86a25e6 eller tidligere).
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
