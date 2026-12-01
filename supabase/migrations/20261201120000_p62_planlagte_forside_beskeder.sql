-- Zeekr Garage - P62: planlagte forside-beskeder (1-12-2026)
-- ---------------------------------------------------------------------------
-- Flere forside-beskeder, hver med start og (valgfri) slut, saa forsiden
-- skifter af sig selv. Afklaret med Torben 1-12:
--   - overlap: NYESTE START VINDER (kun een besked vises ad gangen; naar den
--     slutter, kommer en aeldre der stadig koerer frem igen)
--   - dato + klokkeslaet (dansk tid - omregnes i koden, gemmes som timestamptz)
--   - slut er valgfri (en besked uden slut koerer som "standard")
--   - sv/en-felter som U7 (oversaettelser), Torben bruger pt. kun dansk
-- Den aktive besked beregnes ved HVER visning ud fra now() - intet skal ske
-- ved gem, og forsiden er ikke cachet.
--
-- Den gamle singleton `site_announcement` roeres IKKE (bruges af den gamle kode
-- ved tilbagerulning). Er den taendt med tekst, kopieres den ind som een
-- besked der starter nu og ikke har nogen slut - saa intet forsvinder ved
-- skiftet.
--
-- Idempotent: kan koeres flere gange.

create table if not exists public.site_announcements (
  id             uuid primary key default gen_random_uuid(),
  message        text not null,
  oversaettelser jsonb not null default '{}'::jsonb,
  starter        timestamptz not null default now(),
  slutter        timestamptz,
  created_at     timestamptz not null default now(),
  created_by     uuid references public.profiles(id) on delete set null,
  updated_at     timestamptz not null default now(),
  updated_by     uuid references public.profiles(id) on delete set null,
  constraint site_announcements_tekst check (char_length(btrim(message)) between 1 and 4000),
  constraint site_announcements_periode check (slutter is null or slutter > starter),
  constraint site_announcements_oversaettelser_objekt check (jsonb_typeof(oversaettelser) = 'object')
);

create index if not exists site_announcements_starter_idx
  on public.site_announcements (starter desc);

-- RLS: alle (ogsaa anonyme) ser KUN beskeder der koerer lige nu - kommende
-- beskeder er hemmelige til de starter. Admin ser og retter alle.
alter table public.site_announcements enable row level security;

drop policy if exists site_announcements_read on public.site_announcements;
create policy site_announcements_read on public.site_announcements
  for select using (
    public.er_admin()
    or (starter <= now() and (slutter is null or slutter > now()))
  );

drop policy if exists site_announcements_insert_admin on public.site_announcements;
create policy site_announcements_insert_admin on public.site_announcements
  for insert to authenticated with check (public.er_admin());

drop policy if exists site_announcements_update_admin on public.site_announcements;
create policy site_announcements_update_admin on public.site_announcements
  for update to authenticated using (public.er_admin()) with check (public.er_admin());

drop policy if exists site_announcements_delete_admin on public.site_announcements;
create policy site_announcements_delete_admin on public.site_announcements
  for delete to authenticated using (public.er_admin());

-- U7-rensning af sv/en (samme funktion som den gamle forside-besked).
drop trigger if exists forside_beskeder_oversaettelser on public.site_announcements;
create trigger forside_beskeder_oversaettelser
  before insert or update on public.site_announcements
  for each row execute function public.forside_besked_oversaettelser_trg();

-- P32-audit som den gamle forside-besked.
drop trigger if exists zz_audit on public.site_announcements;
create trigger zz_audit after insert or update or delete on public.site_announcements
  for each row execute function public.audit_capture();

-- Kopier den nuvaerende (taendte) besked over - kun hvis tabellen er tom.
insert into public.site_announcements (message, oversaettelser, starter, slutter)
select btrim(a.message), coalesce(a.oversaettelser, '{}'::jsonb), now(), null
  from public.site_announcement a
 where a.id = 1
   and a.active
   and coalesce(btrim(a.message), '') <> ''
   and not exists (select 1 from public.site_announcements);

-- P32-revert: samme liste som P50 + den nye tabels felter.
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
    ('site_announcement','oversaettelser'),
    ('site_announcements','message'), ('site_announcements','oversaettelser'),
    ('site_announcements','starter'), ('site_announcements','slutter')
  );
$$;

-- Verifikation (koer bagefter - forventet: true / true / true / det samme tal
-- som "gammel_taendt" (0 eller 1)):
--   select to_regclass('public.site_announcements') is not null as tabel,
--          exists (select 1 from pg_trigger where tgname = 'zz_audit'
--                   and tgrelid = 'public.site_announcements'::regclass) as audit,
--          public.revert_kolonne_ok('site_announcements', 'slutter') as revert,
--          (select count(*) from public.site_announcements) as beskeder,
--          (select count(*) from public.site_announcement
--            where active and coalesce(btrim(message), '') <> '') as gammel_taendt;
