-- P59 (30-11-2026): små videoer i forummet (tråde + svar).
--
-- Flow:
--   1) Browseren beder appen om en upload (video_opret). Appen tjekker grænserne
--      her i databasen og giver en kortlivet, signeret upload-adresse til den
--      PRIVATE R2-spand (zeekr-video-upload). Originalen går direkte fra
--      telefonen til Cloudflare - aldrig gennem tunnelen.
--   2) Når indlægget gemmes, kobles videoen på (video_koble) -> status 'venter'.
--   3) Video-arbejderen på Pixa (service-rollen) tager ét job ad gangen
--      (video_tag_job), omkoder til 720p MP4 uden GPS/metadata, lægger MP4 +
--      stillbillede i den OFFENTLIGE spand (zeekr-video, video.zeekr-garage.dk)
--      og sletter originalen -> status 'klar'.
--   4) Slettes en video-række (forfatter/moderator fjerner videoen, eller
--      indlægget slettes helt), lægger en trigger filerne i video_sletninger,
--      som arbejderen tømmer i R2.
--
-- Grænser (Torben 30-11): max 300 MB original, max 5 videoer pr. bruger pr.
-- døgn, 1 video pr. indlæg, samlet loft 8 GB færdige videoer (Cloudflare har
-- ingen hård udgiftsgrænse for R2, så loftet ligger her). Længden (max 60 s)
-- tjekkes i browseren, og arbejderen klipper altid efter 60 s.
--
-- Fejltekster er faste nøgler ('video:...'), som appen oversætter (da/sv/en).
--
-- Idempotent: kan køres flere gange.

-- ===========================================================================
-- 1) Tabellen
-- ===========================================================================
create table if not exists public.forum_videoer (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid references public.profiles(id) on delete set null,
  post_id        uuid references public.forum_posts(id) on delete cascade,
  status         text not null default 'uploader'
                   check (status in ('uploader', 'venter', 'behandles', 'klar', 'fejl')),
  original_key   text not null,
  original_bytes bigint not null check (original_bytes > 0),
  mime           text,
  mp4_key        text,
  still_key      text,
  mp4_bytes      bigint,
  still_bytes    bigint,
  bredde         int,
  hoejde         int,
  varighed       numeric(6, 2),
  fejl           text,
  forsoeg        int not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Én video pr. indlæg.
create unique index if not exists forum_videoer_post_uniq
  on public.forum_videoer (post_id) where post_id is not null;
-- Køen + døgn-tælleren.
create index if not exists forum_videoer_status_idx
  on public.forum_videoer (status, created_at);
create index if not exists forum_videoer_user_idx
  on public.forum_videoer (user_id, created_at);

alter table public.forum_videoer enable row level security;

-- Læs: videoer på indlæg er offentlige (som forum-billeder). En upload der
-- endnu ikke er koblet på et indlæg ser kun ejeren (og staben).
drop policy if exists forum_videoer_read on public.forum_videoer;
create policy forum_videoer_read on public.forum_videoer
  for select using (
    post_id is not null
    or user_id = auth.uid()
    or public.er_moderator()
  );

-- Ingen direkte insert/update fra klienter: kun via RPC'erne nedenfor
-- (og arbejderen, som bruger service-rollen).

-- Slet: egen video eller moderator (fjern video fra et indlæg). Filerne i R2
-- ryddes af arbejderen via triggeren nedenfor.
drop policy if exists forum_videoer_delete on public.forum_videoer;
create policy forum_videoer_delete on public.forum_videoer
  for delete to authenticated
  using (user_id = auth.uid() or public.er_moderator());

-- P54b-værnet: en slettet konto kan intet skrive her heller.
drop policy if exists p54b_ikke_slettet_insert on public.forum_videoer;
create policy p54b_ikke_slettet_insert on public.forum_videoer as restrictive
  for insert to authenticated with check (not public.er_slettet_konto());
drop policy if exists p54b_ikke_slettet_update on public.forum_videoer;
create policy p54b_ikke_slettet_update on public.forum_videoer as restrictive
  for update to authenticated using (not public.er_slettet_konto())
  with check (not public.er_slettet_konto());
drop policy if exists p54b_ikke_slettet_delete on public.forum_videoer;
create policy p54b_ikke_slettet_delete on public.forum_videoer as restrictive
  for delete to authenticated using (not public.er_slettet_konto());

-- ===========================================================================
-- 2) Sletteliste (filer i R2 der skal fjernes). Kun service-rollen.
-- ===========================================================================
create table if not exists public.video_sletninger (
  id         bigserial primary key,
  spand      text not null check (spand in ('upload', 'offentlig')),
  noegle     text not null,
  created_at timestamptz not null default now()
);
alter table public.video_sletninger enable row level security;
-- Bevidst ingen policies: kun service-rollen (arbejderen) læser/sletter.

create or replace function public.p59_video_slettet()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.video_sletninger (spand, noegle)
  select x.spand, x.noegle
    from (values ('upload', old.original_key),
                 ('offentlig', old.mp4_key),
                 ('offentlig', old.still_key)) as x(spand, noegle)
   where x.noegle is not null;
  return old;
end;
$$;
revoke all on function public.p59_video_slettet() from public, anon, authenticated;

drop trigger if exists p59_video_slettet on public.forum_videoer;
create trigger p59_video_slettet
  after delete on public.forum_videoer
  for each row execute function public.p59_video_slettet();

-- ===========================================================================
-- 3) Start en upload (appen kalder med brugerens login)
-- ===========================================================================
create or replace function public.video_opret(p_bytes bigint, p_mime text)
returns table (id uuid, original_key text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_id    uuid := gen_random_uuid();
  v_key   text;
  v_antal int;
  v_brugt bigint;
begin
  if v_uid is null then
    raise exception 'video:log-ind';
  end if;
  if public.er_slettet_konto() or public.er_bruger_spaerret() then
    raise exception 'video:spaerret';
  end if;
  if p_bytes is null or p_bytes <= 0 then
    raise exception 'video:ugyldig';
  end if;
  if p_bytes > 300 * 1024 * 1024 then
    raise exception 'video:for-stor';
  end if;
  if p_mime is not null and p_mime <> '' and p_mime not like 'video/%' then
    raise exception 'video:ikke-video';
  end if;

  select count(*) into v_antal
    from public.forum_videoer v
   where v.user_id = v_uid
     and v.created_at > now() - interval '24 hours';
  if v_antal >= 5 then
    raise exception 'video:for-mange';
  end if;

  select coalesce(sum(coalesce(v.mp4_bytes, 0) + coalesce(v.still_bytes, 0)), 0)
    into v_brugt
    from public.forum_videoer v;
  if v_brugt >= 8::bigint * 1024 * 1024 * 1024 then
    raise exception 'video:plads-fuld';
  end if;

  v_key := 'orig/' || v_uid::text || '/' || v_id::text;
  insert into public.forum_videoer (id, user_id, status, original_key, original_bytes, mime)
  values (v_id, v_uid, 'uploader', v_key, p_bytes, nullif(p_mime, ''));

  return query select v_id, v_key;
end;
$$;
revoke all on function public.video_opret(bigint, text) from public, anon;
grant execute on function public.video_opret(bigint, text) to authenticated;

-- ===========================================================================
-- 4) Kobl en uploadet video på et indlæg (efter indlægget er gemt)
-- ===========================================================================
create or replace function public.video_koble(p_video uuid, p_post uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'video:log-ind';
  end if;
  if public.er_slettet_konto() or public.er_bruger_spaerret() then
    raise exception 'video:spaerret';
  end if;
  if not exists (
    select 1 from public.forum_posts p
     where p.id = p_post and p.author_id = v_uid and not p.is_removed
  ) then
    raise exception 'video:ikke-dit-indlaeg';
  end if;
  if exists (select 1 from public.forum_videoer v where v.post_id = p_post) then
    raise exception 'video:har-allerede';
  end if;

  update public.forum_videoer v
     set post_id = p_post, status = 'venter', updated_at = now()
   where v.id = p_video
     and v.user_id = v_uid
     and v.status = 'uploader'
     and v.post_id is null;
  if not found then
    raise exception 'video:findes-ikke';
  end if;
end;
$$;
revoke all on function public.video_koble(uuid, uuid) from public, anon;
grant execute on function public.video_koble(uuid, uuid) to authenticated;

-- ===========================================================================
-- 5) Arbejderen: tag næste job (ét ad gangen, sikkert ved genstart)
-- ===========================================================================
-- Et job der har stået i 'behandles' i over 20 min (arbejderen genstartet midt
-- i et job) tages igen, højst 3 forsøg i alt.
create or replace function public.video_tag_job()
returns setof public.forum_videoer
language sql
security definer
set search_path = public
as $$
  update public.forum_videoer v
     set status = 'behandles', forsoeg = v.forsoeg + 1, updated_at = now()
   where v.id = (
     select x.id from public.forum_videoer x
      where x.post_id is not null
        and x.forsoeg < 3
        and (x.status = 'venter'
             or (x.status = 'behandles' and x.updated_at < now() - interval '20 minutes'))
      order by x.created_at
      for update skip locked
      limit 1
   )
  returning v.*;
$$;
revoke all on function public.video_tag_job() from public, anon, authenticated;
grant execute on function public.video_tag_job() to service_role;

-- Arbejderen: oprydning (kaldes ca. hvert 10. min).
--  - uploads der aldrig blev koblet på et indlæg inden for et døgn slettes
--    (triggeren lægger originalen på slettelisten)
--  - jobs der har brugt alle 3 forsøg markeres som fejlet
create or replace function public.video_oprydning()
returns table (slettede_uploads int, opgivne int)
language plpgsql
security definer
set search_path = public
as $$
declare
  a int;
  b int;
begin
  delete from public.forum_videoer v
   where v.status = 'uploader'
     and v.post_id is null
     and v.created_at < now() - interval '24 hours';
  get diagnostics a = row_count;

  update public.forum_videoer v
     set status = 'fejl', fejl = coalesce(v.fejl, 'opgivet'), updated_at = now()
   where v.status in ('venter', 'behandles')
     and v.forsoeg >= 3
     and v.updated_at < now() - interval '20 minutes';
  get diagnostics b = row_count;

  return query select a, b;
end;
$$;
revoke all on function public.video_oprydning() from public, anon, authenticated;
grant execute on function public.video_oprydning() to service_role;

-- Staben: hvor meget plads bruger videoerne (til Værkstedet).
create or replace function public.video_forbrug()
returns table (antal int, bytes bigint, loft bigint, i_koe int, fejlede int)
language sql
security definer
stable
set search_path = public
as $$
  select
    count(*) filter (where v.status = 'klar')::int,
    coalesce(sum(coalesce(v.mp4_bytes, 0) + coalesce(v.still_bytes, 0)), 0)::bigint,
    8::bigint * 1024 * 1024 * 1024,
    count(*) filter (where v.status in ('venter', 'behandles'))::int,
    count(*) filter (where v.status = 'fejl')::int
  from public.forum_videoer v
  where public.er_moderator();
$$;
revoke all on function public.video_forbrug() from public, anon;
grant execute on function public.video_forbrug() to authenticated;

-- ===========================================================================
-- Kontrol (kør efter migrationen) - skal give: true | true | true | 0
-- ===========================================================================
-- select
--   to_regclass('public.forum_videoer') is not null as tabel,
--   to_regclass('public.video_sletninger') is not null as sletteliste,
--   has_function_privilege('service_role', 'public.video_tag_job()', 'execute') as arbejder,
--   (select count(*) from public.forum_videoer) as videoer;
