-- P98 - Meddelelser fra admin (Torben 6-12 + svar 7-12).
-- ---------------------------------------------------------------------------
-- En tråd i "Nyt fra admin" kan vises som en smal linje øverst på alle sider
-- for indloggede medlemmer i en periode, som admin/moderator vælger
-- (Vises fra / Til og med, begge dage med). Linjen forsvinder for den enkelte,
-- når personen har åbnet tråden eller lukket linjen. Der sendes INTET (ingen
-- klokke, mail eller push). To rigtige meddelelser må ikke overlappe i tid.
-- Prøve (kun superadmin): meddelelse_kun_til = én konto (Testbruger), som så er
-- den eneste der ser linjen; en prøve tæller ikke med i overlap-tjekket.
--
-- Idempotent: if-not-exists / create or replace / drop-if-exists.

-- 1) Kolonner på forum_threads ---------------------------------------------
alter table public.forum_threads
  add column if not exists meddelelse_fra     date,
  add column if not exists meddelelse_til     date,
  add column if not exists meddelelse_kun_til uuid references public.profiles(id) on delete set null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'forum_threads_meddelelse_periode') then
    alter table public.forum_threads add constraint forum_threads_meddelelse_periode check (
      (meddelelse_fra is null and meddelelse_til is null and meddelelse_kun_til is null)
      or (meddelelse_fra is not null and meddelelse_til is not null and meddelelse_til >= meddelelse_fra)
    );
  end if;
end $$;

create index if not exists forum_threads_meddelelse_idx
  on public.forum_threads (meddelelse_til)
  where meddelelse_til is not null;

-- 2) Vagt: kun staben, kun i "Nyt fra admin", prøve kun superadmin, intet overlap
create or replace function public.p98_meddelelse_vagt()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_kat   text;
  v_titel text;
  v_fra   date;
  v_til   date;
begin
  if tg_op = 'UPDATE'
     and new.meddelelse_fra is not distinct from old.meddelelse_fra
     and new.meddelelse_til is not distinct from old.meddelelse_til
     and new.meddelelse_kun_til is not distinct from old.meddelelse_kun_til then
    return new;
  end if;
  if tg_op = 'INSERT' and new.meddelelse_fra is null and new.meddelelse_kun_til is null then
    return new;
  end if;

  -- service_role (auth.uid() null, fx oprydning i Studio) må altid.
  if auth.uid() is not null then
    if not public.er_moderator() then
      raise exception 'P98_KUN_STABEN';
    end if;
    if new.meddelelse_kun_til is not null and not public.er_superadmin() then
      raise exception 'P98_KUN_SUPERADMIN';
    end if;
  end if;

  if new.meddelelse_fra is null then
    return new; -- slået fra
  end if;
  if new.meddelelse_til is null or new.meddelelse_til < new.meddelelse_fra then
    raise exception 'forum_threads_meddelelse_periode';
  end if;

  select c.slug into v_kat from public.forum_categories c where c.id = new.category_id;
  if v_kat is distinct from 'nyt-fra-admin' then
    raise exception 'P98_KUN_NYT_FRA_ADMIN';
  end if;

  if new.meddelelse_kun_til is null then
    select t.title, t.meddelelse_fra, t.meddelelse_til
      into v_titel, v_fra, v_til
      from public.forum_threads t
     where t.id <> new.id
       and t.is_removed = false
       and t.meddelelse_fra is not null
       and t.meddelelse_kun_til is null
       and daterange(t.meddelelse_fra, t.meddelelse_til, '[]')
           && daterange(new.meddelelse_fra, new.meddelelse_til, '[]')
     order by t.meddelelse_fra
     limit 1;
    if found then
      raise exception 'P98_OVERLAP|%|%|%', v_fra, v_til, v_titel;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists p98_meddelelse_vagt on public.forum_threads;
create trigger p98_meddelelse_vagt
  before insert or update on public.forum_threads
  for each row execute function public.p98_meddelelse_vagt();

-- 3) Hvem har klaret linjen (åbnet tråden eller lukket linjen) ---------------
create table if not exists public.meddelelse_klaret (
  thread_id  uuid not null references public.forum_threads(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  hvordan    text not null check (hvordan in ('laest', 'lukket')),
  created_at timestamptz not null default now(),
  primary key (thread_id, user_id)
);

alter table public.meddelelse_klaret enable row level security;

drop policy if exists meddelelse_klaret_egen_laes on public.meddelelse_klaret;
create policy meddelelse_klaret_egen_laes on public.meddelelse_klaret
  for select to authenticated using (user_id = auth.uid());

drop policy if exists meddelelse_klaret_egen_skriv on public.meddelelse_klaret;
create policy meddelelse_klaret_egen_skriv on public.meddelelse_klaret
  for insert to authenticated with check (user_id = auth.uid());

revoke all on public.meddelelse_klaret from anon;
grant select, insert on public.meddelelse_klaret to authenticated;

-- 4) Min meddelelse nu (den linje den indloggede skal se, eller ingen) --------
-- p_idag = dagens dato i dansk tid (appen regner den ud). Prøven vinder over
-- den rigtige, så Testbruger kan se prøven, selv om en rigtig ligger samtidig.
create or replace function public.min_meddelelse(p_idag date)
returns table (thread_id uuid, titel text, traad_slug text, kategori_slug text)
language sql
stable
security invoker
set search_path = public
as $$
  select t.id, t.title, t.slug, c.slug
    from public.forum_threads t
    join public.forum_categories c on c.id = t.category_id
   where auth.uid() is not null
     and t.is_removed = false
     and t.meddelelse_fra is not null
     and p_idag between t.meddelelse_fra and t.meddelelse_til
     and (t.meddelelse_kun_til is null or t.meddelelse_kun_til = auth.uid())
     and not exists (select 1 from public.meddelelse_klaret k
                      where k.thread_id = t.id and k.user_id = auth.uid())
   order by (t.meddelelse_kun_til is not null) desc, t.meddelelse_fra desc, t.created_at desc
   limit 1;
$$;

revoke all on function public.min_meddelelse(date) from public, anon;
grant execute on function public.min_meddelelse(date) to authenticated;
