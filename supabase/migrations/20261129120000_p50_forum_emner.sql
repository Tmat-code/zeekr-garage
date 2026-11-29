-- Zeekr Garage - P50: emner i modelfora (Torben 29-11)
--
-- Hvert modelforum deles i 10 faste emner (samme for alle modeller, også
-- fremtidige). En tråd i et modelforum har ALTID ét emne; en tråd i et
-- generelt rum har ALDRIG et emne. Emnerne er bevidst IKKE koblet til
-- feedback-kategorierne (forum og feedback holdes adskilt i data).
--
--   1) forum_threads.emne text null + check mod de 10 slugs. Nyt/omdøbt emne
--      senere = ny migration (bevidst). Samme liste som FORUM_EMNE_SLUGS i
--      lib/config.ts.
--   2) Backfill: eksisterende tråde i modelfora -> 'andet', generelle rum ->
--      null. Uden updated_at-touch og uden P32-audit (en engangs-udfyldning
--      er ikke en stab-handling - samme hensyn som U3b/U7).
--   3) Værn-trigger på forum_threads (BEFORE INSERT OR UPDATE OF emne,
--      category_id): slår kategoriens model_id op. Nødvendig fordi forfatteren
--      kan opdatere sin egen række direkte (forum_threads_update_own), og
--      check'en alene kan ikke se kategorien. Forfatteren kan altså IKKE
--      fjerne emnet i et modelforum. Flyttes en tråd mellem kategorier uden at
--      emnet røres, rettes emnet til ('andet' / null) i stedet for at fejle.
--      Fyrer kun på emne/category_id - reply_count/last_post_at-opdateringerne
--      ved nye svar rører den aldrig.
--   4) Værn-trigger på forum_categories (AFTER UPDATE OF model_id): bliver et
--      rum et modelforum (eller omvendt), følger trådenes emne med, så
--      reglen i 3) altid holder.
--   5) Index (category_id, emne, is_pinned desc, last_post_at desc) til
--      emnesiden og emne-gitteret.
--   6) P32-revert: emne må fortrydes som titel/fastgjort/låst.
--
-- Tråd-URL'er ændres IKKE (indekseret i Google). Idempotent.

-- ===========================================================================
-- 1) Kolonne + check
-- ===========================================================================
alter table public.forum_threads add column if not exists emne text;

alter table public.forum_threads drop constraint if exists forum_threads_emne_check;
alter table public.forum_threads add constraint forum_threads_emne_check check (
  emne is null or emne in (
    'opladning-raekkevidde',
    'skaerm-infotainment',
    'koerehjaelp-adas',
    'levering-udstyr-ejerskab',
    'app-laas-forbindelse',
    'klima-saeder-kabine',
    'koersel-bremser-understel',
    'hjul-daek-tpms',
    'lys-ruder-udsyn',
    'andet'
  )
);

-- ===========================================================================
-- 2) Backfill (uden touch + audit)
-- ===========================================================================
alter table public.forum_threads disable trigger forum_threads_touch;
do $$ begin
  if exists (select 1 from pg_trigger where tgname = 'zz_audit' and tgrelid = 'public.forum_threads'::regclass) then
    alter table public.forum_threads disable trigger zz_audit;
  end if;
end $$;

update public.forum_threads t
   set emne = 'andet'
  from public.forum_categories c
 where c.id = t.category_id
   and c.model_id is not null
   and t.emne is null;

update public.forum_threads t
   set emne = null
  from public.forum_categories c
 where c.id = t.category_id
   and c.model_id is null
   and t.emne is not null;

alter table public.forum_threads enable trigger forum_threads_touch;
do $$ begin
  if exists (select 1 from pg_trigger where tgname = 'zz_audit' and tgrelid = 'public.forum_threads'::regclass) then
    alter table public.forum_threads enable trigger zz_audit;
  end if;
end $$;

-- ===========================================================================
-- 3) Værn på tråden
-- ===========================================================================
create or replace function public.forum_traad_emne_vaern()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_model uuid;
  v_flyttet boolean := TG_OP = 'UPDATE' and NEW.category_id is distinct from OLD.category_id;
  v_emne_roert boolean := TG_OP = 'INSERT' or NEW.emne is distinct from OLD.emne;
begin
  select model_id into v_model from public.forum_categories where id = NEW.category_id;

  if v_model is not null then
    if NEW.emne is null then
      -- Flyttet ind i et modelforum uden at emnet blev sat: læg den i "Andet".
      if v_flyttet and not v_emne_roert then
        NEW.emne := 'andet';
      else
        raise exception 'p50_emne_paakraevet: en traad i et modelforum skal have et emne'
          using errcode = 'check_violation';
      end if;
    end if;
  else
    if NEW.emne is not null then
      -- Flyttet ud i et generelt rum: emnet følger ikke med.
      if v_flyttet and not v_emne_roert then
        NEW.emne := null;
      else
        raise exception 'p50_emne_ikke_tilladt: en traad i et generelt rum har intet emne'
          using errcode = 'check_violation';
      end if;
    end if;
  end if;

  return NEW;
end;
$$;

drop trigger if exists forum_threads_emne_vaern on public.forum_threads;
create trigger forum_threads_emne_vaern
  before insert or update of emne, category_id on public.forum_threads
  for each row execute function public.forum_traad_emne_vaern();

-- ===========================================================================
-- 4) Værn på kategorien (bliver/ophører med at være modelforum)
-- ===========================================================================
create or replace function public.forum_kategori_emne_foelg()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if OLD.model_id is null and NEW.model_id is not null then
    update public.forum_threads set emne = 'andet'
     where category_id = NEW.id and emne is null;
  elsif OLD.model_id is not null and NEW.model_id is null then
    update public.forum_threads set emne = null
     where category_id = NEW.id and emne is not null;
  end if;
  return NEW;
end;
$$;

drop trigger if exists forum_categories_emne_foelg on public.forum_categories;
create trigger forum_categories_emne_foelg
  after update of model_id on public.forum_categories
  for each row execute function public.forum_kategori_emne_foelg();

-- ===========================================================================
-- 5) Index
-- ===========================================================================
create index if not exists forum_threads_emne_idx
  on public.forum_threads (category_id, emne, is_pinned desc, last_post_at desc);

-- ===========================================================================
-- 6) P32-revert: samme liste som U7 + ('forum_threads','emne').
-- ===========================================================================
create or replace function public.revert_kolonne_ok(p_tabel text, p_kol text)
returns boolean
language sql
immutable
as $$
  select (p_tabel, p_kol) in (
    ('issues','status'), ('issues','severity'), ('issues','title'),
    ('issues','description'), ('issues','category'), ('issues','sprog'),
    ('forum_threads','title'), ('forum_threads','is_pinned'),
    ('forum_threads','is_locked'), ('forum_threads','is_removed'),
    ('forum_threads','emne'),
    ('forum_posts','body'), ('forum_posts','is_removed'),
    ('forum_categories','name'), ('forum_categories','description'),
    ('forum_categories','icon'), ('forum_categories','group_label'),
    ('forum_categories','group_order'), ('forum_categories','display_order'),
    ('forum_categories','is_locked'), ('forum_categories','model_id'),
    ('forum_categories','slug'), ('forum_categories','oversaettelser'),
    ('software_updates','version'), ('software_updates','released_at'),
    ('software_updates','changelog'), ('software_updates','note'),
    ('links','navn'), ('links','kilde'), ('links','url'),
    ('links','display_order'), ('links','group_id'), ('links','oversaettelser'),
    ('link_groups','titel'), ('link_groups','display_order'), ('link_groups','oversaettelser'),
    ('site_announcement','message'), ('site_announcement','active'),
    ('site_announcement','oversaettelser')
  );
$$;

-- Verifikation (kør bagefter i Studio - forventet: true / true / 0 / 0):
--   select exists (select 1 from information_schema.columns
--                   where table_name = 'forum_threads' and column_name = 'emne') as p50_kolonne,
--          exists (select 1 from pg_trigger where tgname = 'forum_threads_emne_vaern') as p50_vaern,
--          (select count(*) from public.forum_threads t join public.forum_categories c on c.id = t.category_id
--            where c.model_id is not null and t.emne is null) as model_uden_emne,
--          (select count(*) from public.forum_threads t join public.forum_categories c on c.id = t.category_id
--            where c.model_id is null and t.emne is not null) as generel_med_emne;
