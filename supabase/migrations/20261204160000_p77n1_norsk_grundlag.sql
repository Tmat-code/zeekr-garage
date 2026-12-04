-- P77 N1: norsk (bokmål, kode nb) som 4. sprog - GRUNDLAG (skjult).
-- Alle DB-steder der kun tillod da/sv/en, tillader nu også nb. INGEN data
-- ændres: ingen rækker har nb i dag, og appen sætter aldrig nb før N4.
-- issues.sprog (meldingers kildesprog) og Zeekr-rapporten røres IKKE.
-- Norske tekster (kategorier, regler, links, forside-besked, model-forum-
-- skabelonen) kommer i N4 (migration 2).
-- Funktionerne er genskabt ORDRET fra deres seneste migration, kun med nb
-- tilføjet. De tre hjælpefunktioner får igen fast search_path = public
-- (create or replace nulstiller den - se 20261203190000).
-- Idempotent. Kontrol: supabase/sql-snippets/p77n1_kontrol.sql (EFTER).

-- 1) profiles.sprog
alter table public.profiles drop constraint if exists profiles_sprog_check;
alter table public.profiles
  add constraint profiles_sprog_check check (sprog is null or sprog in ('da', 'sv', 'en', 'nb'));

-- 2) Oversættelses-caches (OTA-noter + feedback-titler). Check-navnet findes
--    via pg_constraint (det blev auto-navngivet ved create table).
do $$
declare r record;
begin
  for r in
    select c.conrelid::regclass as tbl, c.conname
      from pg_constraint c
     where c.contype = 'c'
       and c.conrelid in ('public.ota_oversaettelser'::regclass, 'public.issue_titel_oversaettelser'::regclass)
       and pg_get_constraintdef(c.oid) ilike '%sprog%'
  loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
  end loop;
end $$;
alter table public.ota_oversaettelser
  add constraint ota_oversaettelser_sprog_check check (sprog in ('sv', 'en', 'nb'));
alter table public.issue_titel_oversaettelser
  add constraint issue_titel_oversaettelser_sprog_check check (sprog in ('da', 'sv', 'en', 'nb'));

-- 3) Rense-funktionerne (U1b links + U7 kategorier/regler/forside-beskeder):
--    behold nu sv/en/nb.
create or replace function public.rens_oversaettelser(p jsonb, p_felter text[])
returns jsonb
language plpgsql
immutable
set search_path = public
as $$
declare
  ud jsonb := '{}'::jsonb;
  s text;
  f text;
  v text;
  sprog_obj jsonb;
begin
  if p is null or jsonb_typeof(p) <> 'object' then
    return '{}'::jsonb;
  end if;
  foreach s in array array['sv', 'en', 'nb'] loop
    sprog_obj := '{}'::jsonb;
    if jsonb_typeof(p -> s) = 'object' then
      foreach f in array p_felter loop
        if jsonb_typeof(p -> s -> f) = 'string' then
          v := left(btrim(p -> s ->> f), 300);
          if v <> '' then
            sprog_obj := sprog_obj || jsonb_build_object(f, v);
          end if;
        end if;
      end loop;
    end if;
    if sprog_obj <> '{}'::jsonb then
      ud := ud || jsonb_build_object(s, sprog_obj);
    end if;
  end loop;
  return ud;
end;
$$;

create or replace function public.rens_oversaettelser_maks(p jsonb, p_felter text[], p_maks int)
returns jsonb
language plpgsql
immutable
set search_path = public
as $$
declare
  ud jsonb := '{}'::jsonb;
  s text;
  f text;
  v text;
  sprog_obj jsonb;
begin
  if p is null or jsonb_typeof(p) <> 'object' then
    return '{}'::jsonb;
  end if;
  foreach s in array array['sv', 'en', 'nb'] loop
    sprog_obj := '{}'::jsonb;
    if jsonb_typeof(p -> s) = 'object' then
      foreach f in array p_felter loop
        if jsonb_typeof(p -> s -> f) = 'string' then
          v := left(btrim(p -> s ->> f), p_maks);
          if v <> '' then
            sprog_obj := sprog_obj || jsonb_build_object(f, v);
          end if;
        end if;
      end loop;
    end if;
    if sprog_obj <> '{}'::jsonb then
      ud := ud || jsonb_build_object(s, sprog_obj);
    end if;
  end loop;
  return ud;
end;
$$;

-- 4) Kategori-triggeren: gruppe-arv også for nb. (Den norske model-forum-
--    skabelon kommer i N4.)
create or replace function public.forum_kategori_oversaettelser_trg()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  ov jsonb := coalesce(new.oversaettelser, '{}'::jsonb);
  soester jsonb;
  s text;
  gruppe_skift boolean;
begin
  if jsonb_typeof(ov) <> 'object' then ov := '{}'::jsonb; end if;

  gruppe_skift := tg_op = 'INSERT' or new.group_label is distinct from old.group_label;

  if gruppe_skift then
    -- Gruppens oversaettelse fra en anden raekke i (maal)gruppen.
    select c.oversaettelser into soester
      from public.forum_categories c
     where c.group_label = new.group_label
       and c.id is distinct from new.id
       and (c.oversaettelser -> 'sv' ? 'group_label' or c.oversaettelser -> 'en' ? 'group_label'
            or c.oversaettelser -> 'nb' ? 'group_label')
     order by c.display_order, c.id
     limit 1;
    foreach s in array array['sv', 'en', 'nb'] loop
      -- INSERT med eksplicit gruppe-oversaettelse beholder den; ellers arv.
      if tg_op = 'INSERT' and jsonb_typeof(ov -> s) = 'object' and ov -> s ? 'group_label' then
        continue;
      end if;
      if jsonb_typeof(ov -> s) = 'object' then
        ov := jsonb_set(ov, array[s], (ov -> s) - 'group_label');
      end if;
      if soester is not null and soester -> s ? 'group_label' then
        ov := jsonb_set(ov, array[s],
          coalesce(case when jsonb_typeof(ov -> s) = 'object' then ov -> s end, '{}'::jsonb)
          || jsonb_build_object('group_label', soester -> s -> 'group_label'));
      end if;
    end loop;
  end if;

  -- Model-fora med standard-beskrivelsen faar den paa sv/en (hvis ikke skrevet).
  if new.model_id is not null
     and new.description = 'Alt om ' || new.name || ' - snak, spørgsmål og erfaringer.' then
    if not (coalesce(ov -> 'sv', '{}'::jsonb) ? 'description') then
      ov := jsonb_set(ov, array['sv'],
        coalesce(case when jsonb_typeof(ov -> 'sv') = 'object' then ov -> 'sv' end, '{}'::jsonb)
        || jsonb_build_object('description', 'Allt om ' || new.name || ' - prat, frågor och erfarenheter.'));
    end if;
    if not (coalesce(ov -> 'en', '{}'::jsonb) ? 'description') then
      ov := jsonb_set(ov, array['en'],
        coalesce(case when jsonb_typeof(ov -> 'en') = 'object' then ov -> 'en' end, '{}'::jsonb)
        || jsonb_build_object('description', 'All about ' || new.name || ' - chat, questions and experiences.'));
    end if;
  end if;

  new.oversaettelser := public.rens_oversaettelser_maks(ov, array['name', 'description', 'group_label'], 1000);
  return new;
end;
$$;

-- 5) Gruppe-RPC'en: nb med i sprog-listen.
create or replace function public.forum_saet_gruppe_oversaettelser(
  p_label          text,
  p_oversaettelser jsonb
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare v jsonb; n int;
begin
  if not public.er_moderator() then raise exception 'Kun moderator/admin.'; end if;
  v := public.rens_oversaettelser_maks(p_oversaettelser, array['group_label'], 1000);
  update public.forum_categories c
     set oversaettelser = (
       select coalesce(jsonb_object_agg(x.s, x.obj), '{}'::jsonb)
         from (
           select s,
                  (case when jsonb_typeof(c.oversaettelser -> s) = 'object'
                        then c.oversaettelser -> s else '{}'::jsonb end - 'group_label')
                  || coalesce(v -> s, '{}'::jsonb) as obj
             from unnest(array['sv', 'en', 'nb']) s
         ) x
        where x.obj <> '{}'::jsonb)
   where c.group_label = p_label;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Gruppen findes ikke.'; end if;
  return n;
end;
$$;

revoke all on function public.forum_saet_gruppe_oversaettelser(text, jsonb) from public, anon;
grant execute on function public.forum_saet_gruppe_oversaettelser(text, jsonb) to authenticated;

-- 6) Mail-sprog: event-mail (U8) + svar-mail (P73) godtager nb fra user_metadata.
create or replace function public.event_deltager_modtagere(e_id uuid)
returns table (email text, sprog text)
language sql
security definer
set search_path = public
as $$
  select u.email::text,
         coalesce(
           p.sprog,
           case when u.raw_user_meta_data->>'sprog' in ('da', 'sv', 'en', 'nb')
                then u.raw_user_meta_data->>'sprog' end,
           'da'
         )
  from public.event_signups s
  join auth.users u on u.id = s.user_id
  left join public.profiles p on p.id = s.user_id
  where s.event_id = e_id
    and u.email is not null
    and public.er_moderator();
$$;

revoke all on function public.event_deltager_modtagere(uuid) from public;
grant execute on function public.event_deltager_modtagere(uuid) to authenticated;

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
           case when v_meta->>'sprog' in ('da', 'sv', 'en', 'nb') then v_meta->>'sprog' end,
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
