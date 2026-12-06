-- P93d Android-test (6-12-2026): hvad skete der med push? (kun læsning)
-- Forventet: Torbens første svar i test-tråden -> 'sendt' (sønnens Android),
-- svaret efter "slå fra" -> 'ingen_enhed'. Nederst: Testbrugers tilmeldte enheder.
select n.created_at at time zone 'Europe/Copenhagen' as tid, p.display_name as modtager,
       n.type, left(n.tekst, 60) as tekst, n.push_status
  from public.notifications n
  join public.profiles p on p.id = n.modtager_id
 where n.reference = (select id from public.forum_threads where slug = 'p93d-android-test-af-push-ignorer-n0l2c7')
 order by n.created_at;

select a.enhed, a.sprog, a.oprettet at time zone 'Europe/Copenhagen' as oprettet,
       a.sidst_brugt at time zone 'Europe/Copenhagen' as sidst_brugt
  from public.push_abonnementer a
  join public.profiles p on p.id = a.user_id
 where p.display_name = 'Testbruger';
