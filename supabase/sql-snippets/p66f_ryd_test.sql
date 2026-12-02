-- P66f oprydning: fjerner de tre TEST-events (og evt. test-tilmeldinger, de følger med).
begin;
set local session_replication_role = replica;
delete from public.event_signups where event_id in (select id from public.events where slug like 'p66f-test-%');
delete from public.notifications where reference in (select id from public.events where slug like 'p66f-test-%');
delete from public.events where slug like 'p66f-test-%';
commit;

-- Kontrol (forventet: 0 | 0)
select (select count(*) from public.events where slug like 'p66f-test-%') as test_events,
       (select count(*) from public.event_signups s where not exists (select 1 from public.events e where e.id = s.event_id)) as loese_tilmeldinger;
