-- Android-runden (7-12-2026): hvad skete der? (KUN LÆSNING - ændrer intet)
-- Kør når du er færdig med Samsung-telefonen, før oprydningen.
-- 1) Klokke/push i "P93d test Android": første svar fra Torben -> push_status 'sendt',
--    svaret efter "slå tråden fra" -> ingen række til Testbruger (tråden er slået fra).
select n.created_at at time zone 'Europe/Copenhagen' as tid, p.display_name as modtager,
       n.type, left(n.tekst, 60) as tekst, n.push_status
  from public.notifications n
  join public.profiles p on p.id = n.modtager_id
 where n.reference in (select t.id from public.forum_threads t
                         join auth.users u on u.id = t.author_id
                        where u.email = 'pestell.mathiasen+zeekr@gmail.com'
                          and t.title in ('P93d test Android', 'P72 test Android'))
 order by n.created_at;

-- 2) Testbrugers tilmeldte enheder (efter "Til sidst" skal der ikke stå en android-række).
select a.enhed, a.sprog, a.oprettet at time zone 'Europe/Copenhagen' as oprettet,
       a.sidst_brugt at time zone 'Europe/Copenhagen' as sidst_brugt
  from public.push_abonnementer a
  join auth.users u on u.id = a.user_id
 where u.email = 'pestell.mathiasen+zeekr@gmail.com';

-- 3) Testbrugers videoer i dag (P72/P59): status 'klar', koblet = true, mime fra telefonen,
--    original- og færdig-størrelse, mål og længde.
select v.created_at at time zone 'Europe/Copenhagen' as tid, v.status, v.post_id is not null as koblet,
       v.mime, v.original_bytes, v.mp4_bytes, v.bredde, v.hoejde, v.varighed, v.fejl
  from public.forum_videoer v
  join auth.users u on u.id = v.user_id
 where u.email = 'pestell.mathiasen+zeekr@gmail.com'
   and v.created_at > now() - interval '24 hours'
 order by v.created_at;
