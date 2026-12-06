-- Zeekr Garage - P93c: klokke -> push (kø til push-afsenderen)
-- ---------------------------------------------------------------------------
-- Aftalt med Torben 6-12-2026:
--  - Alt, der kommer under klokken (en ny række i notifications), sendes også
--    som push til modtagerens tilmeldte enheder (push_abonnementer, P93b).
--  - Slå fra pr. tråd og pr. melding (P85) gælder automatisk: er en tråd eller
--    melding slået fra, laver triggerne slet ingen række - og så heller ingen push.
--  - Afsenderen er appen selv (en lille løkke i Next-serveren, startet fra
--    instrumentation.ts). Den henter nye rækker hvert par sekunder via
--    push_hent_koe() med service-nøglen. Rækker, der venter, når appen er nede,
--    sendes, når den kommer op igen (dog ikke hvis de er over 60 min gamle).
--
-- Kolonnen push_status:
--   null          = venter på at blive sendt
--   'foer_p93c'   = fandtes før P93c (sendes aldrig - ingen bølge af gamle beskeder)
--   'ingen_enhed' = modtageren har ingen enheder med notifikationer slået til
--   'for_gammel'  = over 60 min gammel, da den blev hentet (fx efter nedetid)
--   'sendes'      = hentet af afsenderen
--   'sendt' / 'udloebet' / 'fejl' = sat af afsenderen bagefter
--
-- Idempotent: if-not-exists + create or replace.

-- =========================================================================
-- 1) Kolonnen. Tilføjes med en fast standardværdi (ingen omskrivning af
--    tabellen - alle eksisterende rækker får 'foer_p93c'), og derefter sættes
--    standarden til null, så NYE rækker står som "venter".
-- =========================================================================
alter table public.notifications
  add column if not exists push_status text default 'foer_p93c';
alter table public.notifications
  alter column push_status set default null;

-- Hurtigt opslag af de ventende (indekset er næsten altid tomt).
create index if not exists notifications_push_koe_idx
  on public.notifications (created_at)
  where push_status is null;

-- =========================================================================
-- 2) push_hent_koe - KUN service-rollen (appens afsender).
--    Tager op til p_max ventende rækker (skip locked: to afsendere kan aldrig
--    tage den samme), markerer dem og returnerer dem, der skal sendes, med
--    modtagerens sprog, antal ulæste (til prikken på ikonet) og enheder.
-- =========================================================================
create or replace function public.push_hent_koe(p_max integer default 50)
returns table (
  id          uuid,
  modtager_id uuid,
  type        text,
  tekst       text,
  params      jsonb,
  href        text,
  sprog       text,
  ulaest      integer,
  enheder     jsonb
)
language sql
security definer
set search_path = public
as $$
  with valgt as (
    select n.id
      from public.notifications n
     where n.push_status is null
     order by n.created_at
     limit greatest(1, least(coalesce(p_max, 50), 200))
     for update skip locked
  ),
  markeret as (
    update public.notifications n
       set push_status = case
             when n.created_at < now() - interval '60 minutes' then 'for_gammel'
             when not exists (select 1 from public.push_abonnementer a where a.user_id = n.modtager_id)
               then 'ingen_enhed'
             else 'sendes'
           end
      from valgt v
     where n.id = v.id
    returning n.id, n.modtager_id, n.type, n.tekst, n.params, n.href, n.push_status
  )
  select m.id,
         m.modtager_id,
         m.type,
         m.tekst,
         m.params,
         m.href,
         coalesce(
           p.sprog,
           (select a.sprog from public.push_abonnementer a
             where a.user_id = m.modtager_id and a.sprog is not null
             order by a.sidst_brugt desc limit 1),
           'da'
         ),
         (select count(*)::integer from public.notifications u
           where u.modtager_id = m.modtager_id and u.er_laest = false),
         (select jsonb_agg(jsonb_build_object('endpoint', a.endpoint, 'p256dh', a.p256dh, 'auth', a.auth))
            from public.push_abonnementer a
           where a.user_id = m.modtager_id)
    from markeret m
    left join public.profiles p on p.id = m.modtager_id
   where m.push_status = 'sendes';
$$;

revoke all on function public.push_hent_koe(integer) from public, anon, authenticated;
grant execute on function public.push_hent_koe(integer) to service_role;
