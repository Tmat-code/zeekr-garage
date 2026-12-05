-- Zeekr Garage - P85: klokke-besked (ikke mail) når der sker noget på en melding
-- ---------------------------------------------------------------------------
-- Aftalt med Torben 5-12-2026 (mockup "P85 - Notifikationer på meldinger"):
--  - Melderen + dem der har kommenteret får besked ved: ny kommentar, status
--    rykker frem, løsning markeret.
--  - Dem med "mig med" får KUN besked ved status rykker frem + løsning markeret.
--  - Ingen besked ved dublet-sammenlægning (P43).
--  - Man kan slå beskeder fra pr. melding (og pr. forumtråd - forummet havde
--    et muted-felt i traad_foelgere, men ingen knap).
--  - Aldrig besked om det, man selv gør. Én besked pr. hændelse pr. person,
--    selv om man både har meldt, kommenteret og trykket "mig med".
--  - Ingen besked til slettede konti (P54: anonym-...@slettet.invalid).
--  - Eksisterende meldinger/kommentarer/"mig med" følger automatisk: følgerne
--    udregnes ved hændelsen (ingen følger-tabel at fylde op). Kun "slået fra"
--    gemmes.
--
-- Status "rykker frem": ny < bekræftet < sendt til Zeekr < løst i OTA. Skift
-- TIL "afklaret" giver altid besked (fra en anden status); fra "afklaret"
-- tæller den som "bekræftet". Et skift tilbage
-- (fx en fejl-klikket status rettes) giver ingen besked.
--
-- Den natlige bugherrer-synk (til 31-12) genindsætter importerede kommentarer
-- med author_id = null -> giver ALDRIG besked. Synkens status-opdatering følger
-- samme "rykker frem"-regel (ingen aktør -> ingen undtaget).
--
-- Notifikations-typer (klokken renderer på læserens sprog, lib/notif-tekst.ts):
--   melding_kommentar  {navn, titel, din:bool}   din = modtageren er melderen
--   melding_status     {titel, status}
--   melding_loesning   {titel}
-- reference = issue_id (bruges af "læst ved åbning" på /melding/<id>).
-- `tekst` = den danske fallback (ordret som da.ts).
--
-- Idempotent: if-not-exists + create or replace + drop-if-exists.

-- =========================================================================
-- 1) "Slået fra" pr. (melding, bruger). Række findes = ingen beskeder.
-- =========================================================================
create table if not exists public.melding_slaaet_fra (
  issue_id   uuid not null references public.issues(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (issue_id, user_id)
);
alter table public.melding_slaaet_fra enable row level security;
drop policy if exists melding_slaaet_fra_select_egen on public.melding_slaaet_fra;
create policy melding_slaaet_fra_select_egen on public.melding_slaaet_fra
  for select to authenticated using (user_id = auth.uid());
revoke all on public.melding_slaaet_fra from anon, authenticated;
grant select on public.melding_slaaet_fra to authenticated;
-- Skrivning kun via p85_saet_slaaet_fra (security definer).

-- =========================================================================
-- 2) Hjælpere (interne - kan ikke kaldes af klienter)
-- =========================================================================

-- Er kontoen slettet (P54 scrambler mailen)?
create or replace function public.p85_er_slettet(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from auth.users u
     where u.id = p_user and u.email ilike '%@slettet.invalid'
  );
$$;

-- Følgerne af en melding. p_med_migmed = også dem med "mig med".
-- Returnerer (user_id, er_melder). Uden: slået fra, slettede, null.
create or replace function public.p85_melding_foelgere(p_issue uuid, p_med_migmed boolean)
returns table (user_id uuid, er_melder boolean)
language sql
stable
security definer
set search_path = public
as $$
  with alle as (
    select i.created_by as uid from public.issues i where i.id = p_issue
    union
    select c.author_id from public.comments c where c.issue_id = p_issue
    union
    select k.user_id from public.confirmations k
     where k.issue_id = p_issue and p_med_migmed
  )
  select a.uid, a.uid = (select created_by from public.issues where id = p_issue)
    from alle a
   where a.uid is not null
     and exists (select 1 from public.profiles p where p.id = a.uid)
     and not exists (
       select 1 from public.melding_slaaet_fra s
        where s.issue_id = p_issue and s.user_id = a.uid
     )
     and not public.p85_er_slettet(a.uid);
$$;

-- Danske status-navne (fallback-teksten; ordret som da.ts config.status).
create or replace function public.p85_status_navn(p_status text)
returns text
language sql
immutable
set search_path = public
as $$
  select case p_status
    when 'ny' then 'Ny'
    when 'bekraeftet' then 'Bekræftet'
    when 'sendt_til_zeekr' then 'Sendt til Zeekr'
    when 'afklaret' then 'Afklaret'
    when 'loest_i_ota' then 'Løst i OTA'
    else p_status
  end;
$$;

-- Rækkefølgen "frem". Skift TIL afklaret håndteres særskilt (altid besked);
-- FRA afklaret tæller den som bekræftet (afklaret -> bekræftet = ingen besked,
-- afklaret -> sendt til Zeekr / løst i OTA = besked).
create or replace function public.p85_status_rang(p_status text)
returns int
language sql
immutable
set search_path = public
as $$
  select case p_status
    when 'ny' then 0
    when 'bekraeftet' then 1
    when 'sendt_til_zeekr' then 2
    when 'loest_i_ota' then 3
    when 'afklaret' then 1
    else 0
  end;
$$;

revoke all on function public.p85_er_slettet(uuid) from public, anon, authenticated;
revoke all on function public.p85_melding_foelgere(uuid, boolean) from public, anon, authenticated;

-- =========================================================================
-- 3) Ny kommentar -> melderen + andre kommentatorer (ikke "mig med")
-- =========================================================================
create or replace function public.p85_kommentar_notify()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_titel text;
  v_sammen uuid;
  v_raa   text;
  v_navn  text;
  v_href  text;
begin
  -- Importerede (bugherrer-synk) og anonyme kommentarer: ingen besked.
  if new.author_id is null then
    return new;
  end if;
  select i.title, i.sammenlagt_i into v_titel, v_sammen
    from public.issues i where i.id = new.issue_id;
  if v_titel is null or v_sammen is not null then
    return new;
  end if;

  select nullif(trim(p.display_name), '') into v_raa
    from public.profiles p where p.id = new.author_id;
  v_navn := coalesce(v_raa, 'En ejer');
  v_href := '/melding/' || new.issue_id::text || '#kommentar-' || new.id::text;

  insert into public.notifications (modtager_id, type, aktoer_id, reference, tekst, href, params)
  select f.user_id, 'melding_kommentar', new.author_id, new.issue_id,
         case when f.er_melder
              then v_navn || ' kommenterede din melding "' || v_titel || '"'
              else v_navn || ' kommenterede "' || v_titel || '"' end,
         v_href,
         jsonb_strip_nulls(jsonb_build_object('navn', v_raa, 'titel', v_titel, 'din', f.er_melder))
    from public.p85_melding_foelgere(new.issue_id, false) f
   where f.user_id <> new.author_id;

  return new;
end;
$$;

drop trigger if exists comments_p85_notify on public.comments;
create trigger comments_p85_notify
  after insert on public.comments
  for each row execute function public.p85_kommentar_notify();

-- =========================================================================
-- 4) Løsning markeret -> alle følgere (inkl. "mig med")
-- =========================================================================
create or replace function public.p85_loesning_notify()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_titel  text;
  v_sammen uuid;
  v_aktoer uuid := auth.uid();
begin
  if not (new.is_solution and not coalesce(old.is_solution, false)) then
    return new;
  end if;
  select i.title, i.sammenlagt_i into v_titel, v_sammen
    from public.issues i where i.id = new.issue_id;
  if v_titel is null or v_sammen is not null then
    return new;
  end if;

  insert into public.notifications (modtager_id, type, aktoer_id, reference, tekst, href, params)
  select f.user_id, 'melding_loesning', v_aktoer, new.issue_id,
         'Der er markeret en løsning på "' || v_titel || '"',
         '/melding/' || new.issue_id::text || '#kommentar-' || new.id::text,
         jsonb_build_object('titel', v_titel)
    from public.p85_melding_foelgere(new.issue_id, true) f
   where v_aktoer is null or f.user_id <> v_aktoer;

  return new;
end;
$$;

drop trigger if exists comments_p85_loesning on public.comments;
create trigger comments_p85_loesning
  after update of is_solution on public.comments
  for each row execute function public.p85_loesning_notify();

-- =========================================================================
-- 5) Status rykker frem -> alle følgere (inkl. "mig med")
-- =========================================================================
create or replace function public.p85_status_notify()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ny     text := new.status::text;
  v_gl     text := old.status::text;
  v_aktoer uuid := auth.uid();
begin
  if v_ny = v_gl or new.sammenlagt_i is not null then
    return new;
  end if;
  if v_ny = 'afklaret' then
    null; -- skift TIL afklaret giver altid besked
  elsif v_ny = 'ny' or public.p85_status_rang(v_ny) <= public.p85_status_rang(v_gl) then
    return new; -- tilbage eller sidelæns: ingen besked
  end if;

  insert into public.notifications (modtager_id, type, aktoer_id, reference, tekst, href, params)
  select f.user_id, 'melding_status', v_aktoer, new.id,
         '"' || new.title || '" har fået ny status: ' || public.p85_status_navn(v_ny),
         '/melding/' || new.id::text,
         jsonb_build_object('titel', new.title, 'status', v_ny)
    from public.p85_melding_foelgere(new.id, true) f
   where v_aktoer is null or f.user_id <> v_aktoer;

  return new;
end;
$$;

drop trigger if exists issues_p85_status on public.issues;
create trigger issues_p85_status
  after update of status on public.issues
  for each row execute function public.p85_status_notify();

-- =========================================================================
-- 6) Klientens RPC'er: "følger jeg?" + slå fra/til (melding og forumtråd)
-- =========================================================================
-- p_hvad = 'melding' | 'traad'. Returnerer {foelger, slaaet_fra}.
create or replace function public.p85_notif_status(p_hvad text, p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_foelger boolean := false;
  v_fra boolean := false;
begin
  if v_uid is null then
    return jsonb_build_object('foelger', false, 'slaaet_fra', false);
  end if;
  if p_hvad = 'melding' then
    v_foelger := exists (select 1 from public.issues where id = p_id and created_by = v_uid)
              or exists (select 1 from public.comments where issue_id = p_id and author_id = v_uid)
              or exists (select 1 from public.confirmations where issue_id = p_id and user_id = v_uid);
    v_fra := exists (select 1 from public.melding_slaaet_fra where issue_id = p_id and user_id = v_uid);
  elsif p_hvad = 'traad' then
    select true, f.muted into v_foelger, v_fra
      from public.traad_foelgere f where f.thread_id = p_id and f.user_id = v_uid;
    v_foelger := coalesce(v_foelger, false);
    v_fra := coalesce(v_fra, false);
  end if;
  return jsonb_build_object('foelger', v_foelger, 'slaaet_fra', v_fra);
end;
$$;

-- Slå fra (p_fra = true) eller til igen. Returnerer den nye status.
create or replace function public.p85_saet_slaaet_fra(p_hvad text, p_id uuid, p_fra boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Log ind først';
  end if;
  if p_hvad = 'melding' then
    if p_fra then
      insert into public.melding_slaaet_fra (issue_id, user_id)
      values (p_id, v_uid) on conflict do nothing;
    else
      delete from public.melding_slaaet_fra where issue_id = p_id and user_id = v_uid;
    end if;
  elsif p_hvad = 'traad' then
    update public.traad_foelgere set muted = p_fra
     where thread_id = p_id and user_id = v_uid;
  else
    raise exception 'Ukendt';
  end if;
  return public.p85_notif_status(p_hvad, p_id);
end;
$$;

revoke all on function public.p85_notif_status(text, uuid) from public, anon;
revoke all on function public.p85_saet_slaaet_fra(text, uuid, boolean) from public, anon;
grant execute on function public.p85_notif_status(text, uuid) to authenticated;
grant execute on function public.p85_saet_slaaet_fra(text, uuid, boolean) to authenticated;
revoke all on function public.p85_kommentar_notify() from public, anon, authenticated;
revoke all on function public.p85_loesning_notify() from public, anon, authenticated;
revoke all on function public.p85_status_notify() from public, anon, authenticated;

-- =========================================================================
-- 7) Forlad garagen (P54): "slået fra"-rækkerne slettes med de andre
--    følgninger (/privatliv lover det). p54_ryd_konto skifter mailen til
--    anonym-...@slettet.invalid - det skift fanges her, så P54-funktionen
--    ikke skal kopieres og ændres.
-- =========================================================================
create or replace function public.p85_ryd_ved_sletning()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email ilike '%@slettet.invalid'
     and (old.email is null or old.email not ilike '%@slettet.invalid') then
    delete from public.melding_slaaet_fra where user_id = new.id;
  end if;
  return new;
end;
$$;
revoke all on function public.p85_ryd_ved_sletning() from public, anon, authenticated;

drop trigger if exists p85_ryd_ved_sletning on auth.users;
create trigger p85_ryd_ved_sletning
  after update of email on auth.users
  for each row execute function public.p85_ryd_ved_sletning();
