-- Værkstedet: Feedback-tallet viser kun nye punkter (Torben 8-12-2026, uden for backloggen).
--
-- Punkter på listerne efter OTA ("Mange melder rettet", "Stadig der",
-- "Versioner ejere har meldt"), som den enkelte i staben har set, ved at åbne
-- Feedback-siden. Tallet på fanen tæller kun punkter, man ikke har set.
-- Pr. bruger, så det gælder på alle enheder og for hver moderator for sig.
-- noegle = fx 'stadig|<issue-id>|Zeekr 7GT|OS 3.0.4' (se lib/ota-svar-lister.ts).

create table if not exists public.vaerksted_ota_set (
  user_id uuid not null references public.profiles(id) on delete cascade,
  noegle  text not null check (char_length(noegle) <= 300),
  set_tid timestamptz not null default now(),
  primary key (user_id, noegle)
);

alter table public.vaerksted_ota_set enable row level security;

drop policy if exists vaerksted_ota_set_egen on public.vaerksted_ota_set;
create policy vaerksted_ota_set_egen on public.vaerksted_ota_set
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke all on public.vaerksted_ota_set from anon;
grant select, insert on public.vaerksted_ota_set to authenticated;
