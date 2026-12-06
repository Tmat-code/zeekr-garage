-- P93e live-test oprydning (6-12-2026): test-tråden "P93e test af push - ignorer",
-- test-samtalen Testbruger -> Torben ("P93e test - push efter log ind (ignorer)"),
-- test-meldingen "P93e testmelding ... - ignorer" (f7fdf3c1-...) og klokke-beskederne om dem. Testbrugers push i Chrome slås fra i Min garage (UI).
-- Kontrol til sidst - forventet: 0 | 0 | 0 | 0 | 0
begin;

delete from public.notifications
 where reference in (
   '8627f669-b9c6-4463-aa53-ca54a1843ac8',
   'f7fdf3c1-e6dd-4dba-ab93-d87a28fbf3cf',
   (select id from public.forum_threads where slug = 'p93e-test-af-push-ignorer-ewtovi')
 );

delete from public.svar_mail_log
 where post_id in (select fp.id from public.forum_posts fp
                    where fp.thread_id = (select id from public.forum_threads where slug = 'p93e-test-af-push-ignorer-ewtovi'));

delete from public.forum_threads where slug = 'p93e-test-af-push-ignorer-ewtovi';

delete from public.conversations
 where id = '8627f669-b9c6-4463-aa53-ca54a1843ac8'
   and exists (select 1 from public.messages m
                where m.conversation_id = '8627f669-b9c6-4463-aa53-ca54a1843ac8'
                  and m.body like 'P93e test%');

delete from public.issues
 where id = 'f7fdf3c1-e6dd-4dba-ab93-d87a28fbf3cf'
   and title like 'P93e testmelding%';

commit;

select
  (select count(*) from public.forum_threads where slug like 'p93e-test%')                          as test_traad,
  (select count(*) from public.conversations where id = '8627f669-b9c6-4463-aa53-ca54a1843ac8')      as samtale,
  (select count(*) from public.messages where body like 'P93e test%')                               as besked,
  (select count(*) from public.notifications where reference in ('8627f669-b9c6-4463-aa53-ca54a1843ac8', 'f7fdf3c1-e6dd-4dba-ab93-d87a28fbf3cf')) as beskeder,
  (select count(*) from public.issues where title like 'P93e testmelding%')                          as test_melding;
