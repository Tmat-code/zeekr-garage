-- P93e live-test: kom push frem efter log ud -> log ind (uden Min garage)? (kun læsning)
-- Forventet: beskeden fra Testbruger 6-12 ca. 10.24 står som 'sendt', og
-- Torbens iPhone ('iphone hjemmeskaerm') har en række igen (oprettet efter log ind).
select n.created_at at time zone 'Europe/Copenhagen' as tid, p.display_name as modtager,
       n.type, left(n.tekst, 60) as tekst, n.push_status
  from public.notifications n
  join public.profiles p on p.id = n.modtager_id
 where n.reference = '8627f669-b9c6-4463-aa53-ca54a1843ac8'
 order by n.created_at;

select p.display_name, a.enhed,
       a.oprettet at time zone 'Europe/Copenhagen' as oprettet,
       a.sidst_brugt at time zone 'Europe/Copenhagen' as sidst_brugt
  from public.push_abonnementer a
  join public.profiles p on p.id = a.user_id
 order by a.oprettet;
