-- P102: Ulæst/nyt i forummet (Torben 7-12-2026, forslag A).
--
-- Gemmes pr. konto (ikke i browseren), så Safari, ikonet og computeren er enige.
--  * forum_laest      : hvor langt man har læst i den enkelte tråd (åbnet / markeret).
--  * forum_laest_alt  : "Markér alt som læst" - alt før dette tidspunkt er læst.
-- Første dag: alle eksisterende konti får forum_laest_alt = nu, så alt, der
-- findes i dag, tæller som læst. Nye konti: alt før kontoen blev oprettet er læst.
-- Egne opslag tæller aldrig; fjernet indhold tæller ikke.
-- Ingen push, mail eller klokke - kun tal på siden.

-- 1) Tabeller -----------------------------------------------------------------
create table if not exists public.forum_laest (
  user_id   uuid not null references public.profiles(id) on delete cascade,
  thread_id uuid not null references public.forum_threads(id) on delete cascade,
  laest_til timestamptz not null default now(),
  primary key (user_id, thread_id)
);

create table if not exists public.forum_laest_alt (
  user_id    uuid primary key references public.profiles(id) on delete cascade,
  laest_foer timestamptz not null default now()
);

alter table public.forum_laest enable row level security;
alter table public.forum_laest_alt enable row level security;

drop policy if exists forum_laest_egen on public.forum_laest;
create policy forum_laest_egen on public.forum_laest
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists forum_laest_alt_egen on public.forum_laest_alt;
create policy forum_laest_alt_egen on public.forum_laest_alt
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke all on public.forum_laest, public.forum_laest_alt from anon;
grant select, insert, update on public.forum_laest, public.forum_laest_alt to authenticated;

-- 2) Første dag: alt eksisterende er læst for alle eksisterende konti ---------
insert into public.forum_laest_alt (user_id, laest_foer)
select p.id, now() from public.profiles p
on conflict (user_id) do nothing;

-- 3) Hvad er nyt for mig? (én række pr. tråd med nyt) -------------------------
-- ny        = tråden er oprettet af en anden efter "alt læst", og jeg har ikke åbnet den.
-- nye_svar  = svar fra andre efter det, jeg har læst til.
create or replace function public.p102_ulaest()
returns table (thread_id uuid, category_id uuid, emne text, ny boolean, nye_svar int)
language sql
stable
security invoker
set search_path = public
as $$
  with b as (
    select greatest(
             coalesce((select a.laest_foer from public.forum_laest_alt a where a.user_id = auth.uid()), '-infinity'::timestamptz),
             coalesce((select p.created_at from public.profiles p where p.id = auth.uid()), now())
           ) as base
  ),
  kand as (
    select t.id, t.category_id, t.emne, t.created_at, t.author_id,
           l.laest_til,
           greatest(b.base, coalesce(l.laest_til, b.base)) as mrk,
           b.base
      from public.forum_threads t
      cross join b
      left join public.forum_laest l on l.thread_id = t.id and l.user_id = auth.uid()
     where auth.uid() is not null
       and t.is_removed = false
       and t.last_post_at > greatest(b.base, coalesce(l.laest_til, b.base))
  ),
  res as (
    select k.id, k.category_id, k.emne,
           (k.created_at > k.base and k.laest_til is null
              and k.author_id is distinct from auth.uid()) as ny,
           (select count(*)::int from public.forum_posts p
             where p.thread_id = k.id
               and p.is_opening = false
               and p.is_removed = false
               and p.author_id is distinct from auth.uid()
               and p.created_at > k.mrk) as nye_svar
      from kand k
  )
  select r.id, r.category_id, r.emne, r.ny, r.nye_svar
    from res r
   where r.ny or r.nye_svar > 0;
$$;

-- 4) Tråden er åbnet: læst til nu. Svarer om der var noget nyt (så siden kan
--    opfriske tallene). Egne tråde/svar tæller ikke, så de giver false.
create or replace function public.p102_laest_traad(p_thread uuid)
returns boolean
language plpgsql
volatile
security invoker
set search_path = public
as $$
declare
  v_var boolean;
begin
  if auth.uid() is null then
    return false;
  end if;
  select exists (select 1 from public.p102_ulaest() u where u.thread_id = p_thread) into v_var;
  insert into public.forum_laest (user_id, thread_id, laest_til)
  values (auth.uid(), p_thread, now())
  on conflict (user_id, thread_id) do update set laest_til = now();
  return v_var;
end;
$$;

-- 5) "Markér som læst" i et rum (og evt. kun ét emne i et modelforum) --------
create or replace function public.p102_markeer_rum(p_kategori uuid, p_emne text default null)
returns int
language plpgsql
volatile
security invoker
set search_path = public
as $$
declare
  v_antal int;
begin
  if auth.uid() is null then
    return 0;
  end if;
  insert into public.forum_laest (user_id, thread_id, laest_til)
  select auth.uid(), u.thread_id, now()
    from public.p102_ulaest() u
   where u.category_id = p_kategori
     and (p_emne is null or coalesce(u.emne, 'andet') = p_emne)
  on conflict (user_id, thread_id) do update set laest_til = now();
  get diagnostics v_antal = row_count;
  return v_antal;
end;
$$;

-- 6) "Markér alt som læst" ----------------------------------------------------
create or replace function public.p102_markeer_alt()
returns void
language sql
volatile
security invoker
set search_path = public
as $$
  insert into public.forum_laest_alt (user_id, laest_foer)
  select auth.uid(), now() where auth.uid() is not null
  on conflict (user_id) do update set laest_foer = now();
$$;

revoke all on function public.p102_ulaest() from public, anon;
revoke all on function public.p102_laest_traad(uuid) from public, anon;
revoke all on function public.p102_markeer_rum(uuid, text) from public, anon;
revoke all on function public.p102_markeer_alt() from public, anon;
grant execute on function public.p102_ulaest() to authenticated;
grant execute on function public.p102_laest_traad(uuid) to authenticated;
grant execute on function public.p102_markeer_rum(uuid, text) to authenticated;
grant execute on function public.p102_markeer_alt() to authenticated;

notify pgrst, 'reload schema';
