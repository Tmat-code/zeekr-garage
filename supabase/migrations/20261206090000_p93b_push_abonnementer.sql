-- Zeekr Garage - P93b: push-notifikationer (Web Push) - abonnementer
-- ---------------------------------------------------------------------------
-- Aftalt med Torben 6-12-2026 (forslag A på lærredet):
--  - Én række pr. enhed (browser), der har slået notifikationer til i Min garage.
--  - Brugeren må LÆSE sine egne rækker. Oprettelse og sletning KUN via de to
--    RPC'er nedenfor, så en enhed altid knyttes til den indloggede bruger.
--  - Højst 20 enheder pr. bruger (de ældste ryddes), så tabellen ikke vokser.
--  - Forlad garagen / anonymisér (spaerret_til = infinity) fjerner alle
--    brugerens enheder med det samme.
--  - P93b sender KUN en test-besked til brugerens egne enheder. Klokke -> push
--    for alle typer kommer i P93c.
--
-- Idempotent: if-not-exists + create or replace + drop-if-exists.

-- =========================================================================
-- 1) Tabellen
-- =========================================================================
create table if not exists public.push_abonnementer (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  sprog       text,
  enhed       text,
  oprettet    timestamptz not null default now(),
  sidst_brugt timestamptz not null default now()
);
create index if not exists push_abonnementer_user_idx on public.push_abonnementer (user_id);

alter table public.push_abonnementer enable row level security;
revoke all on public.push_abonnementer from anon, authenticated;
grant select on public.push_abonnementer to authenticated;

drop policy if exists push_abonnementer_select_egen on public.push_abonnementer;
create policy push_abonnementer_select_egen on public.push_abonnementer
  for select to authenticated using (user_id = auth.uid());

-- =========================================================================
-- 2) push_gem_abonnement - kaldes fra Min garage, når kontakten slås til.
--    Samme enhed igen (samme endpoint) -> opdateres og knyttes til den, der
--    er logget ind nu (fx en delt computer).
-- =========================================================================
create or replace function public.push_gem_abonnement(
  p_endpoint text,
  p_p256dh   text,
  p_auth     text,
  p_sprog    text,
  p_enhed    text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    return false;
  end if;
  if p_endpoint is null or p_endpoint !~ '^https://' or length(p_endpoint) > 1000
     or coalesce(length(p_p256dh), 0) not between 1 and 200
     or coalesce(length(p_auth), 0) not between 1 and 100 then
    return false;
  end if;

  insert into public.push_abonnementer (user_id, endpoint, p256dh, auth, sprog, enhed)
  values (
    v_uid,
    p_endpoint,
    p_p256dh,
    p_auth,
    case when p_sprog in ('da', 'sv', 'en', 'nb') then p_sprog else null end,
    left(nullif(trim(p_enhed), ''), 80)
  )
  on conflict (endpoint) do update
     set user_id     = excluded.user_id,
         p256dh      = excluded.p256dh,
         auth        = excluded.auth,
         sprog       = excluded.sprog,
         enhed       = excluded.enhed,
         sidst_brugt = now();

  -- Højst 20 enheder pr. bruger: de ældste ud.
  delete from public.push_abonnementer
   where user_id = v_uid
     and id in (
       select id from public.push_abonnementer
        where user_id = v_uid
        order by sidst_brugt desc
        offset 20
     );

  return true;
end;
$$;

-- =========================================================================
-- 3) push_slet_abonnement - kontakten slås fra, eller enheden findes ikke
--    længere hos Apple/Google (404/410). Kun egne rækker.
-- =========================================================================
create or replace function public.push_slet_abonnement(p_endpoint text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or p_endpoint is null then
    return false;
  end if;
  delete from public.push_abonnementer
   where endpoint = p_endpoint and user_id = v_uid;
  return true;
end;
$$;

revoke all on function public.push_gem_abonnement(text, text, text, text, text) from public, anon;
revoke all on function public.push_slet_abonnement(text) from public, anon;
grant execute on function public.push_gem_abonnement(text, text, text, text, text) to authenticated;
grant execute on function public.push_slet_abonnement(text) to authenticated;

-- =========================================================================
-- 4) Forlad garagen / anonymisér -> ingen push til den konto mere.
--    (p54_ryd_konto sætter spaerret_til = 'infinity'.)
-- =========================================================================
create or replace function public.p93_push_ryd_slettet()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.push_abonnementer where user_id = new.id;
  return new;
end;
$$;
revoke all on function public.p93_push_ryd_slettet() from public, anon, authenticated;

drop trigger if exists p93_push_ryd_slettet on public.profiles;
create trigger p93_push_ryd_slettet
  after update of spaerret_til on public.profiles
  for each row
  when (new.spaerret_til = 'infinity'::timestamptz
        and old.spaerret_til is distinct from new.spaerret_til)
  execute function public.p93_push_ryd_slettet();
