-- Zeekr Garage - P75b: ubekræftede konti fjernes automatisk efter 7 dage
-- ---------------------------------------------------------------------------
-- Aftalt med Torben 4-12-2026: en konto, der aldrig bliver bekræftet, fjernes
-- automatisk efter 7 dage. Samme kontrol som knappen "Slet konto" (P75):
-- aldrig bekræftet, aldrig logget ind, ingen rolle, intet indhold.
--
-- Kaldes af video-arbejderen (service-rollen) i dens faste oprydning.
-- Sikring: finder den flere end p_loft konti på én gang, slettes INTET.
--
-- Idempotent: create or replace.

-- =========================================================================
-- 1) Fælles sletning (intern): bruges af knappen og af den automatiske.
-- =========================================================================
create or replace function public.p75_slet_konto(p_user_id uuid, p_handling text, p_aktoer uuid)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_mail text;
  v_navn text;
begin
  -- Lås rækken, så en samtidig bekræftelse/login ikke smutter igennem.
  select lower(u.email) into v_mail from auth.users u where u.id = p_user_id for update;
  if not found then
    return false;
  end if;
  if not public.p75_kan_slettes(p_user_id) then
    return false;
  end if;

  select p.display_name into v_navn from public.profiles p where p.id = p_user_id;

  -- Spor til staben (kun navnet, ikke mailen). Automatisk = ingen aktør.
  insert into public.moderation_log (handling, maal_type, maal_id, grund, snapshot, udfoert_af)
  values (p_handling, 'user', p_user_id, null, v_navn, p_aktoer);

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
  return true;
end;
$$;
revoke all on function public.p75_slet_konto(uuid, text, uuid) from public, anon, authenticated;

-- =========================================================================
-- 2) Knappen (P75) bruger nu den fælles sletning. Samme fejltekster.
-- =========================================================================
create or replace function public.admin_slet_ubekraeftet(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.er_admin() then
    raise exception 'P75: kun admin kan slette konti';
  end if;
  if p_user_id is null or p_user_id = auth.uid() then
    raise exception 'P75: kontoen kan ikke slettes';
  end if;
  if not exists (select 1 from auth.users u where u.id = p_user_id) then
    raise exception 'P75: kontoen findes ikke';
  end if;
  if not public.p75_slet_konto(p_user_id, 'slet_ubekraeftet', auth.uid()) then
    raise exception 'P75: kontoen kan ikke slettes';
  end if;
end;
$$;
revoke all on function public.admin_slet_ubekraeftet(uuid) from public, anon;
grant execute on function public.admin_slet_ubekraeftet(uuid) to authenticated;

-- =========================================================================
-- 3) Automatisk oprydning (kun service-rollen = video-arbejderen)
-- =========================================================================
create or replace function public.p75_auto_ryd_ubekraeftede(p_dage int default 7, p_loft int default 20)
returns table (fundet int, slettet int, stoppet boolean)
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_ids  uuid[];
  v_id   uuid;
  v_dage int := greatest(coalesce(p_dage, 7), 2);   -- aldrig under 2 dage
  v_loft int := greatest(coalesce(p_loft, 20), 1);
begin
  select coalesce(array_agg(u.id), '{}') into v_ids
    from auth.users u
   where u.created_at < now() - make_interval(days => v_dage)
     and u.email_confirmed_at is null
     and u.last_sign_in_at is null
     and public.p75_kan_slettes(u.id);

  fundet  := coalesce(array_length(v_ids, 1), 0);
  slettet := 0;
  stoppet := fundet > v_loft;

  if not stoppet then
    foreach v_id in array v_ids loop
      if public.p75_slet_konto(v_id, 'auto_slet_ubekraeftet', null) then
        slettet := slettet + 1;
      end if;
    end loop;
  end if;

  return next;
end;
$$;
revoke all on function public.p75_auto_ryd_ubekraeftede(int, int) from public, anon, authenticated;
grant execute on function public.p75_auto_ryd_ubekraeftede(int, int) to service_role;
