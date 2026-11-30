-- P55 (30-11-2026): Privatlivssiden lover, at login-loggen slettes, når man
-- forlader garagen. GoTrue skriver kontoens mail (actor_username) i
-- auth.audit_log_entries ved hvert login, og P54 ryddede den ikke - så mailen
-- lå tilbage. (IP-adressen er tom i alle rækker - tjekket af Torben 30-11.)
--
-- Ændring: p54_ryd_konto (bruges af BÅDE forlad_garagen og Værkstedets
-- anonymisér) sletter nu også kontoens rækker i login-loggen. Resten af
-- funktionen er uændret fra P54. Bagefter ryddes loggen for konti, der
-- allerede er forladt/anonymiseret, og for konti der slet ikke findes mere
-- (fx slettede testkonti).
--
-- Idempotent: kan køres flere gange.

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

  -- P55: login-loggen (GoTrue auth.audit_log_entries) gemmer kontoens mail
  -- (actor_username) ved hvert login. Den slettes nu også. Pakket ind, så en
  -- manglende rettighed ALDRIG kan vælte selve "Forlad garagen".
  if to_regclass('auth.audit_log_entries') is not null then
    begin
      delete from auth.audit_log_entries a
       where a.payload->>'actor_id' = p_user_id::text
          or a.payload->'traits'->>'user_id' = p_user_id::text
          or (v_mail is not null
              and (lower(a.payload->>'actor_username') = v_mail
                   or lower(a.payload->'traits'->>'user_email') = v_mail));
    exception when insufficient_privilege then
      raise warning 'P55: ingen ret til at slette i auth.audit_log_entries';
    end;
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
-- Ryd login-loggen for konti der allerede er forladt/anonymiseret, og for
-- konti der ikke findes mere.
-- ===========================================================================
delete from auth.audit_log_entries a
 where a.payload->>'actor_id' in (
         select u.id::text from auth.users u where u.email like 'anonym-%@slettet.invalid')
    or (coalesce(a.payload->>'actor_id', '') <> ''
        and a.payload->>'actor_id' <> '00000000-0000-0000-0000-000000000000'
        and not exists (select 1 from auth.users u where u.id::text = a.payload->>'actor_id'));

-- ===========================================================================
-- Kontrol (skal give: true | true | false | 0 | 0)
-- ===========================================================================
select
  (select pg_get_functiondef('public.p54_ryd_konto(uuid)'::regprocedure) like '%audit_log_entries%') as ryd_sletter_loginlog,
  has_table_privilege(current_user, 'auth.audit_log_entries', 'delete') as ret_til_at_slette,
  has_function_privilege('authenticated', 'public.p54_ryd_konto(uuid)', 'execute') as bruger_kan_kalde_hjaelper,
  (select count(*) from auth.audit_log_entries a
    where a.payload->>'actor_id' in (
      select u.id::text from auth.users u where u.email like 'anonym-%@slettet.invalid')) as log_for_forladte,
  (select count(*) from auth.audit_log_entries a
    where coalesce(a.payload->>'actor_id', '') <> ''
      and a.payload->>'actor_id' <> '00000000-0000-0000-0000-000000000000'
      and not exists (select 1 from auth.users u where u.id::text = a.payload->>'actor_id')) as log_uden_konto;
