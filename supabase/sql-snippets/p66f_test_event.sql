-- P66f live-test: tre TEST-events til forsidens "Næste event" (kør i Zeekr-Studio, 8002).
-- Ryd op bagefter med p66f_ryd_test.sql.
--
-- Notifikationen "nyt event" til alle brugere er slået fra i denne ene kørsel
-- (session_replication_role = replica gælder kun transaktionen). Ingen mail.
--   1) "P66F-TEST - slettes igen"      om 3 dage kl. 10.00 dansk tid -> SKAL vises
--   2) "P66F-TEST aflyst (skjult)"     i morgen, aflyst               -> må IKKE vises
--   3) "P66F-TEST uden dato (skjult)"  ingen dato                     -> må IKKE vises

begin;
set local session_replication_role = replica;
insert into public.events (title, slug, description, location, starts_at, is_cancelled)
values
  ('P66F-TEST - slettes igen', 'p66f-test-vises', 'Test af forsiden - slettes igen om lidt.', 'Roskilde (test)',
   ((current_date + 3)::timestamp + time '10:00') at time zone 'Europe/Copenhagen', false),
  ('P66F-TEST aflyst (skjult)', 'p66f-test-aflyst', null, null,
   ((current_date + 1)::timestamp + time '10:00') at time zone 'Europe/Copenhagen', true),
  ('P66F-TEST uden dato (skjult)', 'p66f-test-uden-dato', null, null, null, false);
commit;

-- Kontrol (forventet: 3 | 0)
select (select count(*) from public.events where slug like 'p66f-test-%') as test_events,
       (select count(*) from public.notifications n
          join public.events e on e.id = n.reference
         where e.slug like 'p66f-test-%') as notifikationer;
