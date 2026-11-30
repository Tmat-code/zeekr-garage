-- P54 (30-11-2026): Forlad garagen - brugeren sletter selv sin konto (GDPR).
--
-- Princip (Torben 30-11): tråde, svar, kommentarer, meldinger og "mig med"-
-- stemmer FJERNES IKKE - de bliver stående uden navn (vises som "Ejer").
-- Navn, profilbillede, VIN/noter, sprog og mail fjernes, og kontoen kan ikke
-- logge ind igen. Mailen kan bruges til en ny konto.
--
-- Afklaret med Torben 30-11:
--  (a) private beskeder bliver stående hos modtageren uden navn
--  (b) notifikationer, tråd-følgninger, blokeringer, sprog slettes
--  (c) brugeren logges ud på ALLE enheder (sessioner + refresh-tokens slettes)
--  (d) kontoen scrambles (som anonymisér) - slettes ikke, så bilerne (model,
--      ikke VIN) og stemmerne holder QA-signalet intakt
--  (e) log til staben UDEN navn (moderation_log, handling 'forlad_garagen')
--
-- Huller i admin_anonymiser rettet samtidig (den bruger nu samme oprydning):
--  1) profilbilledet (avatar_path) blev ikke ryddet - filen ryddes nu af appen
--     med det samme (best-effort) og ellers af P9-sweepet
--  2) den gamle mail lå stadig i auth.identities (identity_data->email), så
--     GoTrue så mailen som "allerede registreret" ved ny signup, og mailen var
--     ikke reelt væk
--  3) man kunne logge ind med anonym-<uuid>@slettet.invalid + sit gamle
--     password (uuid'et er offentligt, fx i avatar-stier) - nu tømmes
--     passwordet, og kontoen spærres i GoTrue (banned_until)
--
-- NB: banned_until sættes til år 2999, IKKE 'infinity' - GoTrue (Go) kan ikke
-- læse en uendelig tidsstempel, og så ville selve opslaget af brugeren fejle.
--
-- Idempotent: kan køres flere gange.

-- ===========================================================================
-- 1) Fælles oprydning (intern - kan IKKE kaldes af klienter).
--    Returnerer den gamle avatar-sti, så appen kan slette filen med det samme.
-- ===========================================================================
create or replace function public.p54_ryd_konto(p_user_id uuid)
returns text
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_navn    text;
  v_avatar  text;
  v_mail    text;
  v_ny_mail text := 'anonym-' || p_user_id::text || '@slettet.invalid';
begin
  select nullif(trim(display_name), ''), avatar_path
    into v_navn, v_avatar
    from public.profiles where id = p_user_id;
  select lower(email) into v_mail from auth.users where id = p_user_id;

  -- Profil: navn, billede, sprog væk; permanent skrive-spærre.
  update public.profiles
     set display_name = null,
         avatar_path  = null,
         sprog        = null,
         spaerret_til = 'infinity'
   where id = p_user_id;

  -- Bilerne bliver (model/variant = QA-signal), men VIN + noter væk.
  update public.car_private cp
     set vin = null, notes = null
    from public.cars c
   where c.id = cp.car_id and c.owner_id = p_user_id;

  -- Egne notifikationer væk. Notifikationer ANDRE har fået fra brugeren
  -- ("Torben svarede ...") mister navnet -> "En ejer svarede ...".
  delete from public.notifications where modtager_id = p_user_id;
  update public.notifications
     set params = case when params is null then null else params - 'navn' end,
         tekst  = case
                    when v_navn is not null and left(tekst, length(v_navn)) = v_navn
                      then 'En ejer' || substr(tekst, length(v_navn) + 1)
                    else tekst
                  end
   where aktoer_id = p_user_id;

  -- Følgninger, blokeringer, kommende event-tilmeldinger.
  delete from public.traad_foelgere where user_id = p_user_id;
  delete from public.user_blocks where blocker_id = p_user_id or blocked_id = p_user_id;
  delete from public.event_signups s
   using public.events e
   where s.event_id = e.id
     and s.user_id = p_user_id
     and (e.starts_at is null or e.starts_at > now());
  update public.event_signups set note = null where user_id = p_user_id;

  -- Kontakt-henvendelser: teksten bliver hos staben, navn + svar-mail væk.
  update public.kontakt_beskeder
     set navn = 'Ejer', svar_mail = null
   where user_id = p_user_id;
  if v_mail is not null then
    delete from public.pending_invitations where lower(email) = v_mail;
  end if;

  -- Login: ny meningsløs mail (frigiver den gamle), metadata + password væk,
  -- spærret i GoTrue.
  update auth.users
     set email                      = v_ny_mail,
         raw_user_meta_data         = '{}'::jsonb,
         encrypted_password         = '',
         phone                      = null,
         banned_until               = '2999-12-31 00:00:00+00',
         confirmation_token         = '',
         recovery_token             = '',
         email_change               = '',
         email_change_token_new     = '',
         email_change_token_current = '',
         reauthentication_token     = ''
   where id = p_user_id;

  -- Den gamle mail ud af login-identiteten også (ellers "allerede registreret").
  update auth.identities
     set identity_data = jsonb_build_object(
           'sub', p_user_id::text,
           'email', v_ny_mail,
           'email_verified', false,
           'phone_verified', false)
   where user_id = p_user_id;

  -- Log ud på alle enheder.
  delete from auth.sessions where user_id = p_user_id;
  delete from auth.refresh_tokens where user_id = p_user_id::text;
  if to_regclass('auth.one_time_tokens') is not null then
    execute 'delete from auth.one_time_tokens where user_id = $1' using p_user_id;
  end if;
  if to_regclass('auth.mfa_factors') is not null then
    execute 'delete from auth.mfa_factors where user_id = $1' using p_user_id;
  end if;
  if to_regclass('auth.flow_state') is not null then
    execute 'delete from auth.flow_state where user_id = $1' using p_user_id;
  end if;

  return v_avatar;
end;
$$;

revoke all on function public.p54_ryd_konto(uuid) from public, anon, authenticated;

-- ===========================================================================
-- 2) forlad_garagen() - brugerens EGEN konto (kun auth.uid(), ingen parametre).
--    Stab (moderator/admin/superadmin) skal først af med rollen.
-- ===========================================================================
create or replace function public.forlad_garagen()
returns text
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_mig    uuid := auth.uid();
  v_rolle  text;
  v_mail   text;
  v_avatar text;
begin
  if v_mig is null then
    raise exception 'Ikke logget ind.';
  end if;

  select role into v_rolle from public.profiles where id = v_mig;
  if not found then
    raise exception 'Brugeren findes ikke.';
  end if;
  if v_rolle is not null then
    raise exception 'Stab kan ikke forlade garagen - fjern rollen foerst.';
  end if;

  select email into v_mail from auth.users where id = v_mig;
  if v_mail like 'anonym-%@slettet.invalid' then
    raise exception 'Kontoen er allerede slettet.';
  end if;

  v_avatar := public.p54_ryd_konto(v_mig);

  -- Log til staben UDEN navn (Torben 30-11): kun at det skete og hvornår.
  insert into public.moderation_log
    (handling, maal_type, maal_id, grund, fritekst, snapshot, udfoert_af)
  values
    ('forlad_garagen', 'user', v_mig, null, null, null, v_mig);

  return v_avatar;
end;
$$;

revoke all on function public.forlad_garagen() from public, anon;
grant execute on function public.forlad_garagen() to authenticated;

-- ===========================================================================
-- 3) admin_anonymiser - samme signatur og regler som P32, men bruger nu den
--    fælles oprydning (avatar, identities, password, spærre, sessioner).
-- ===========================================================================
create or replace function public.admin_anonymiser(
  p_user_id  uuid,
  p_grund    text default 'andet',
  p_fritekst text default null
)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_navn  text;
  v_rolle text;
  v_mig   uuid := auth.uid();
begin
  if not public.er_admin() then
    raise exception 'Kun admin.';
  end if;
  if not public.mod_gyldig_grund(p_grund) then
    raise exception 'Ugyldig grund.';
  end if;
  if p_user_id = v_mig then
    raise exception 'Du kan ikke anonymisere din egen konto.';
  end if;

  select coalesce(nullif(trim(display_name), ''), 'Ejer'), role
    into v_navn, v_rolle
    from public.profiles where id = p_user_id;
  if not found then
    raise exception 'Brugeren findes ikke.';
  end if;
  if v_rolle in ('admin', 'superadmin') then
    raise exception 'En admin/superadmin kan ikke anonymiseres - fjern rollen foerst.';
  end if;

  perform public.p54_ryd_konto(p_user_id);

  insert into public.user_sanctions
    (bruger_id, type, grund, fritekst, udloeber_at, udfoert_af)
  values
    (p_user_id, 'anonymiser', p_grund, p_fritekst, null, v_mig);

  insert into public.moderation_log
    (handling, maal_type, maal_id, grund, fritekst, snapshot, udfoert_af)
  values
    ('anonymiser', 'user', p_user_id, p_grund, p_fritekst, v_navn, v_mig);
end;
$$;

-- ===========================================================================
-- 4) Ret evt. konti der allerede er anonymiseret med den gamle version
--    (mail i identities, password, ingen GoTrue-spærre, avatar).
-- ===========================================================================
select public.p54_ryd_konto(u.id)
  from auth.users u
 where u.email like 'anonym-%@slettet.invalid'
   and (u.banned_until is null or u.banned_until < '2999-01-01');

-- ===========================================================================
-- Kontrol (skal give: 2 | true | false | true | 0)
-- ===========================================================================
select
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('forlad_garagen', 'p54_ryd_konto')) as funktioner,
  has_function_privilege('authenticated', 'public.forlad_garagen()', 'execute') as bruger_kan_forlade,
  has_function_privilege('authenticated', 'public.p54_ryd_konto(uuid)', 'execute') as bruger_kan_kalde_hjaelper,
  (has_table_privilege(current_user, 'auth.sessions', 'delete')
   and has_table_privilege(current_user, 'auth.refresh_tokens', 'delete')
   and has_table_privilege(current_user, 'auth.identities', 'update')
   and has_table_privilege(current_user, 'auth.users', 'update')) as auth_rettigheder,
  (select count(*) from auth.users
    where email like 'anonym-%@slettet.invalid'
      and (banned_until is null or banned_until < '2999-01-01')) as gamle_anonyme_uden_spaerre;
