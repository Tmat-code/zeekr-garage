-- P93c live-test: hvad skete der med push for test-beskederne? (kun læsning)
-- Forventet: Torbens beskeder fra tråden og meldingen står som 'sendt',
-- undtagen den sidste kommentar (skrevet mens han var logget ud på iPhonen),
-- der skal stå som 'ingen_enhed'. "Testsvar 4" (tråden slået fra) har ingen række.
select n.created_at at time zone 'Europe/Copenhagen' as tid, p.display_name as modtager,
       n.type, left(n.tekst, 60) as tekst, n.push_status
  from public.notifications n
  join public.profiles p on p.id = n.modtager_id
 where n.reference in (
   '371f60dd-c9b5-4489-ab67-f4b637ed03be',
   (select id from public.forum_threads where slug = 'p93c-test-af-push-ignorer-3vagfd')
 )
 order by n.created_at;
