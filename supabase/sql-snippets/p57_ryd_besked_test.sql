-- P57 live-test oprydning, beskeder (30-11-2026).
-- Testbruger (pestell.mathiasen+zeekr) sendte "P57 test-besked - slettes straks" med
-- 2 billeder til Torben. Her slettes samtalen (beskeder, deltagere og billed-rækker
-- følger med via cascade) + Torbens notifikation om den.
-- De 2 billed-filer bliver derefter "forældreløse" og fjernes sammen med de 3 fra
-- forum-testen i Værkstedet -> Feedback -> Forældreløse billed-filer.

begin;

delete from public.notifications
 where type = 'pb_besked'
   and reference = 'd89f4fe1-5976-49c3-b62e-3e7fe08918bc';

delete from public.conversations
 where id = 'd89f4fe1-5976-49c3-b62e-3e7fe08918bc'
   and exists (select 1 from public.messages m
                where m.conversation_id = 'd89f4fe1-5976-49c3-b62e-3e7fe08918bc'
                  and m.body = 'P57 test-besked - slettes straks');

commit;

-- Kontrol: skal give 0 / 0 / 0
select
  (select count(*) from public.conversations where id = 'd89f4fe1-5976-49c3-b62e-3e7fe08918bc') as samtale,
  (select count(*) from public.messages where body = 'P57 test-besked - slettes straks')       as besked,
  (select count(*) from public.notifications where reference = 'd89f4fe1-5976-49c3-b62e-3e7fe08918bc') as notifikation;
