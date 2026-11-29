-- P47c: visningstallet paa forum-traade taeller ikke forfatterens egne visninger.
--
-- Hvorfor: en forfatter der genindlaeser sin egen traad (fx efter et svar eller
-- en redigering) pustede view_count op. Valgt af Torben 29-11 (DB-varianten):
--   * bump_thread_view springer over, naar den indloggede bruger (auth.uid())
--     er traadens forfatter.
--   * anonyme taeller som foer (auth.uid() er null). Ogsaa paa traade hvor
--     forfatteren er slettet (author_id null) - derfor det eksplicitte
--     "auth.uid() is null or ..." og ikke kun "is distinct from", som ellers
--     ville goere null = null til "samme" og springe anonyme over.
--   * klienten (components/forum/VisningPing.tsx) sender desuden hoejst een
--     visning pr. traad pr. browser-session (sessionStorage).
--
-- Signatur, returtype og grants er uaendrede -> create or replace. Idempotent.

create or replace function public.bump_thread_view(t uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.forum_threads set view_count = view_count + 1
   where id = t
     and is_removed = false
     and (auth.uid() is null or author_id is distinct from auth.uid());
$$;

grant execute on function public.bump_thread_view(uuid) to anon, authenticated;

notify pgrst, 'reload schema';

-- Verifikation (koer bagefter i Studio - skal give true):
--   select pg_get_functiondef('public.bump_thread_view(uuid)'::regprocedure)
--          like '%auth.uid()%' as p47c_koert;
