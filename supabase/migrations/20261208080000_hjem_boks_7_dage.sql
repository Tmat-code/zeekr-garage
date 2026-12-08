-- Hjemmeskærms-boksen hver 7. dag (Torben 8-12-2026, uden for backloggen).
--
-- Boksen "Få garagen på hjemmeskærmen" (P101) kom aldrig igen efter Luk.
-- Nu: Luk = "ikke nu" (kommer igen efter 7 dage), "Vis ikke igen" = aldrig mere,
-- og har man åbnet garagen fra ikonet, er boksen væk for altid for kontoen.
-- Gemmes pr. konto, så Safari, ikonet, iPad og en ny telefon er enige.
-- Logget ud huskes det kun i browseren (som før).
--
--  * har_webapp    : første gang kontoen åbnede garagen fra hjemmeskærms-ikonet.
--  * vis_ikke_igen : brugeren har valgt "Vis ikke igen".
--  * ikke_foer     : "Luk" - boksen vises ikke før dette tidspunkt.

create table if not exists public.hjem_boks (
  user_id       uuid primary key references public.profiles(id) on delete cascade,
  har_webapp    timestamptz,
  vis_ikke_igen boolean not null default false,
  ikke_foer     timestamptz,
  opdateret     timestamptz not null default now()
);

alter table public.hjem_boks enable row level security;

drop policy if exists hjem_boks_egen on public.hjem_boks;
create policy hjem_boks_egen on public.hjem_boks
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke all on public.hjem_boks from anon;
grant select, insert, update on public.hjem_boks to authenticated;

-- Første gang: har man slået notifikationer til fra ikonet på en iPhone/iPad,
-- har man webappen allerede - så skal man ikke have boksen.
insert into public.hjem_boks (user_id, har_webapp)
select a.user_id, min(a.oprettet)
from public.push_abonnementer a
join public.profiles p on p.id = a.user_id
where a.enhed like '% hjemmeskaerm'
group by a.user_id
on conflict (user_id) do nothing;
