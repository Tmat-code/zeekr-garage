-- Zeekr Garage - P79: én påmindelse til ubekræftede konti
-- ---------------------------------------------------------------------------
-- Aftalt med Torben 4-12-2026: ca. 2 døgn efter oprettelsen får en konto, der
-- ikke er bekræftet, ÉN påmindelse (samme bekræftelsesmail med nyt link + en
-- linje om at det er en påmindelse, og at kontoen slettes efter 7 dage).
-- Aldrig mere end én pr. konto.
--
-- Hvem der har fået påmindelsen huskes i kontoens app_metadata
-- (`p79_paamindelse` = tidspunkt). Ingen ny tabel: en tabel med bruger-kolonne
-- ville tælle som "indhold" i P75 og stoppe den automatiske sletning, og
-- app_metadata forsvinder af sig selv med kontoen. Brugeren kan ikke selv
-- rette app_metadata.
--
-- Kaldes kun af video-arbejderen (service-rollen). Idempotent: create or replace.

-- =========================================================================
-- 1) Hvem skal have en påmindelse nu? (kun læsning)
--    Samme gruppe som P75b sletter (p75_kan_slettes), mellem p_timer og
--    p_max_dage gammel, og ikke allerede påmindet.
-- =========================================================================
create or replace function public.p79_paamindelse_kandidater(
  p_timer    int default 48,
  p_max_dage int default 6
)
returns table (id uuid, email text, oprettet timestamptz)
language sql
stable
security definer
set search_path = public, auth
as $$
  select u.id, u.email, u.created_at
    from auth.users u
   where u.created_at < now() - make_interval(hours => greatest(coalesce(p_timer, 48), 24))
     and u.created_at > now() - make_interval(days => least(coalesce(p_max_dage, 6), 6))
     and u.email_confirmed_at is null
     and u.last_sign_in_at is null
     and not (coalesce(u.raw_app_meta_data, '{}'::jsonb) ? 'p79_paamindelse')
     and public.p75_kan_slettes(u.id)
   order by u.created_at;
$$;
revoke all on function public.p79_paamindelse_kandidater(int, int) from public, anon, authenticated;
grant execute on function public.p79_paamindelse_kandidater(int, int) to service_role;

-- =========================================================================
-- 2) Tag påmindelsen (atomisk). Sand = denne kørsel må sende ÉN mail.
--    Sætter samtidig `paamindelse: true` i user_metadata, så bekræft-mailens
--    skabelon viser påmindelses-linjen. Markeringen sker FØR mailen sendes:
--    går afsendelsen galt, prøves der ikke igen (aldrig mere end én).
-- =========================================================================
create or replace function public.p79_tag_paamindelse(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_id uuid;
begin
  update auth.users u
     set raw_app_meta_data  = coalesce(u.raw_app_meta_data, '{}'::jsonb)
                              || jsonb_build_object('p79_paamindelse', now()),
         raw_user_meta_data = coalesce(u.raw_user_meta_data, '{}'::jsonb)
                              || jsonb_build_object('paamindelse', true)
   where u.id = p_user_id
     and u.email_confirmed_at is null
     and u.last_sign_in_at is null
     and not (coalesce(u.raw_app_meta_data, '{}'::jsonb) ? 'p79_paamindelse')
  returning u.id into v_id;
  return v_id is not null;
end;
$$;
revoke all on function public.p79_tag_paamindelse(uuid) from public, anon, authenticated;
grant execute on function public.p79_tag_paamindelse(uuid) to service_role;

-- =========================================================================
-- 3) Fjern skabelon-flaget igen (efter afsendelsen). app_metadata bliver.
--    Uden argument: rydder flaget hos alle (hvis arbejderen døde midt i).
-- =========================================================================
create or replace function public.p79_fjern_flag(p_user_id uuid default null)
returns int
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_antal int;
begin
  update auth.users u
     set raw_user_meta_data = u.raw_user_meta_data - 'paamindelse'
   where (p_user_id is null or u.id = p_user_id)
     and u.raw_user_meta_data ? 'paamindelse';
  get diagnostics v_antal = row_count;
  return v_antal;
end;
$$;
revoke all on function public.p79_fjern_flag(uuid) from public, anon, authenticated;
grant execute on function public.p79_fjern_flag(uuid) to service_role;
