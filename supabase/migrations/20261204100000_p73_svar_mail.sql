-- Zeekr Garage - P73: mail når nogen svarer i din tråd
-- ---------------------------------------------------------------------------
-- Aftalt med Torben 4-12-2026:
--  - Slået TIL for alle (også eksisterende brugere). Ingen række = til.
--  - Kun svar i ens EGEN tråd (trådens forfatter), ikke direkte svar andre steder.
--  - Højst én mail pr. tråd, indtil modtageren har åbnet tråden igen.
--  - Aldrig mail for egne svar, til slettede eller spærrede konti, eller hvis
--    modtageren har blokeret den, der svarer.
--  - Eget værn: højst 50 svar-mails pr. døgn (UTC, som Resends gratis-loft på
--    100), så der altid er plads til bekræft-konto/glemt password.
--
-- Selve mailen sendes af appen (Resend-nøglen ligger der). Appen kalder
-- p73_svar_mail_klar(post) med service-rollen lige efter et svar; funktionen
-- afgør ALT og markerer atomisk, så 5 samtidige svar giver én mail.
--
-- Idempotent: if-not-exists + create or replace + drop-if-exists foran policies.

-- =========================================================================
-- 1) Indstilling pr. bruger (til/fra + token til "Slå disse mails fra")
-- =========================================================================
create table if not exists public.svar_mail_indstilling (
  user_id      uuid primary key references public.profiles(id) on delete cascade,
  til          boolean not null default true,
  afmeld_token uuid not null unique default gen_random_uuid(),
  opdateret    timestamptz not null default now()
);
alter table public.svar_mail_indstilling enable row level security;
-- Brugeren må LÆSE sin egen række (Min garage). Skrivning kun via RPC'erne.
drop policy if exists svar_mail_indstilling_select_egen on public.svar_mail_indstilling;
create policy svar_mail_indstilling_select_egen on public.svar_mail_indstilling
  for select to authenticated using (user_id = auth.uid());
revoke all on public.svar_mail_indstilling from anon, authenticated;
grant select on public.svar_mail_indstilling to authenticated;

-- =========================================================================
-- 2) "Mailet og ikke læst endnu" pr. (tråd, modtager)
--    Række findes = der er sendt en mail, og tråden er ikke åbnet siden.
--    Slettes når modtageren åbner tråden (p73_traad_laest).
-- =========================================================================
create table if not exists public.svar_mail_traad (
  thread_id uuid not null references public.forum_threads(id) on delete cascade,
  user_id   uuid not null references public.profiles(id) on delete cascade,
  mailet_at timestamptz not null default now(),
  primary key (thread_id, user_id)
);
alter table public.svar_mail_traad enable row level security;
revoke all on public.svar_mail_traad from anon, authenticated;
-- Bevidst ingen policies: kun security definer-funktionerne + service-rollen.

-- =========================================================================
-- 3) Tæller til døgn-værnet (ingen navne eller mails - kun tid + indlæg)
-- =========================================================================
create table if not exists public.svar_mail_log (
  id       bigserial primary key,
  sendt_at timestamptz not null default now(),
  post_id  uuid
);
create index if not exists svar_mail_log_sendt_idx on public.svar_mail_log (sendt_at);
alter table public.svar_mail_log enable row level security;
revoke all on public.svar_mail_log from anon, authenticated;
-- Bevidst ingen policies.

-- =========================================================================
-- 4) p73_svar_mail_klar(post) - kaldes KUN af appen med service-rollen.
--    Returnerer én række (modtagerens mail + det mailen skal vise), eller
--    ingen række = der skal ikke sendes. Markerer tråden + tæller op.
-- =========================================================================
create or replace function public.p73_svar_mail_klar(p_post uuid)
returns table (
  email       text,
  sprog       text,
  navn        text,
  titel       text,
  href        text,
  tekst       text,
  har_billede boolean,
  har_video   boolean,
  token       uuid,
  thread_id   uuid,
  user_id     uuid
)
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_post   record;
  v_traad  record;
  v_modt   uuid;
  v_email  text;
  v_bekr   timestamptz;
  v_meta   jsonb;
  v_sprog  text;
  v_til    boolean;
  v_token  uuid;
  v_idag   int;
begin
  select fp.id, fp.thread_id, fp.author_id, fp.body, fp.is_opening, fp.is_removed
    into v_post
    from public.forum_posts fp
   where fp.id = p_post;
  if not found or v_post.is_opening or v_post.is_removed or v_post.author_id is null then
    return;
  end if;

  select th.id, th.author_id, th.title, th.slug, th.is_removed, c.slug as kat
    into v_traad
    from public.forum_threads th
    join public.forum_categories c on c.id = th.category_id
   where th.id = v_post.thread_id;
  if not found or v_traad.is_removed then
    return;
  end if;

  -- Kun trådens forfatter, og aldrig for egne svar.
  v_modt := v_traad.author_id;
  if v_modt is null or v_modt = v_post.author_id then
    return;
  end if;

  -- Slettet eller spærret konto (forlad garagen sætter spaerret_til = infinity).
  if exists (
    select 1 from public.profiles p
     where p.id = v_modt
       and p.spaerret_til is not null
       and p.spaerret_til > now()
  ) then
    return;
  end if;

  select u.email::text, u.email_confirmed_at, u.raw_user_meta_data
    into v_email, v_bekr, v_meta
    from auth.users u
   where u.id = v_modt;
  if v_email is null or v_bekr is null or v_email ilike '%@slettet.invalid' then
    return;
  end if;

  -- Har modtageren blokeret den, der svarer? Så ingen mail.
  if exists (
    select 1 from public.user_blocks b
     where b.blocker_id = v_modt and b.blocked_id = v_post.author_id
  ) then
    return;
  end if;

  -- Til/fra (ingen række = til).
  select s.til into v_til from public.svar_mail_indstilling s where s.user_id = v_modt;
  if v_til is false then
    return;
  end if;

  -- Døgn-værn: højst 50 pr. UTC-døgn (Resends loft nulstilles ved UTC-midnat).
  select count(*) into v_idag
    from public.svar_mail_log l
   where l.sendt_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc';
  if v_idag >= 50 then
    return;
  end if;

  -- Højst én mail pr. tråd, indtil tråden er åbnet. Atomisk: kun ét af flere
  -- samtidige svar får indsat rækken.
  insert into public.svar_mail_traad (thread_id, user_id)
  values (v_traad.id, v_modt)
  on conflict do nothing;
  if not found then
    return;
  end if;

  -- Token til "Slå disse mails fra" (opret rækken første gang).
  insert into public.svar_mail_indstilling (user_id) values (v_modt)
  on conflict on constraint svar_mail_indstilling_pkey do nothing;
  select s.afmeld_token into v_token from public.svar_mail_indstilling s where s.user_id = v_modt;

  insert into public.svar_mail_log (post_id) values (v_post.id);
  -- Hold tælleren lille.
  delete from public.svar_mail_log where sendt_at < now() - interval '30 days';

  select coalesce(
           p.sprog,
           case when v_meta->>'sprog' in ('da', 'sv', 'en') then v_meta->>'sprog' end,
           'da'
         )
    into v_sprog
    from public.profiles p where p.id = v_modt;

  email       := v_email;
  sprog       := coalesce(v_sprog, 'da');
  navn        := (select nullif(trim(p.display_name), '') from public.profiles p where p.id = v_post.author_id);
  titel       := v_traad.title;
  href        := '/forum/' || v_traad.kat || '/' || v_traad.slug || '#post-' || v_post.id::text;
  tekst       := v_post.body;
  har_billede := exists (select 1 from public.forum_post_images i where i.post_id = v_post.id);
  har_video   := exists (select 1 from public.forum_videoer v where v.post_id = v_post.id);
  token       := v_token;
  thread_id   := v_traad.id;
  user_id     := v_modt;
  return next;
end;
$$;
revoke all on function public.p73_svar_mail_klar(uuid) from public, anon, authenticated;
grant execute on function public.p73_svar_mail_klar(uuid) to service_role;

-- Gik afsendelsen galt, fjernes markeringen igen, så næste svar kan prøve.
create or replace function public.p73_svar_mail_fejlet(p_thread uuid, p_user uuid, p_post uuid)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.svar_mail_traad where thread_id = p_thread and user_id = p_user;
  delete from public.svar_mail_log where post_id = p_post;
$$;
revoke all on function public.p73_svar_mail_fejlet(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.p73_svar_mail_fejlet(uuid, uuid, uuid) to service_role;

-- =========================================================================
-- 5) Læst: modtageren har åbnet tråden -> næste svar må give en ny mail.
-- =========================================================================
create or replace function public.p73_traad_laest(t uuid)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.svar_mail_traad where thread_id = t and user_id = auth.uid();
$$;
revoke all on function public.p73_traad_laest(uuid) from public, anon;
grant execute on function public.p73_traad_laest(uuid) to authenticated;

-- =========================================================================
-- 6) Til/fra fra Min garage
-- =========================================================================
create or replace function public.p73_saet_svar_mail(p_til boolean)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return false;
  end if;
  insert into public.svar_mail_indstilling (user_id, til, opdateret)
  values (auth.uid(), coalesce(p_til, true), now())
  on conflict on constraint svar_mail_indstilling_pkey
  do update set til = excluded.til, opdateret = now();
  return true;
end;
$$;
revoke all on function public.p73_saet_svar_mail(boolean) from public, anon;
grant execute on function public.p73_saet_svar_mail(boolean) to authenticated;

-- =========================================================================
-- 7) "Slå disse mails fra" fra mailen - virker uden login (tokenet er nøglen).
-- =========================================================================
create or replace function public.p73_afmeld(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.svar_mail_indstilling
     set til = false, opdateret = now()
   where afmeld_token = p_token;
  return found;
end;
$$;
revoke all on function public.p73_afmeld(uuid) from public;
grant execute on function public.p73_afmeld(uuid) to anon, authenticated;
