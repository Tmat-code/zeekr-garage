-- P51 klokke-test - oprydning (Torben kører i Zeekr-Studio).
-- Fjerner testtråden "P51-TEST klokke" (oprettet af Torben 30-11), de 3 test-svar
-- fra testkontoen, de 3 notifikationer de gav Torben, og audit-rækkerne.
-- traad_foelgere ryger med via on delete cascade.

-- 1) Forhåndsvisning (forventet: 1 tråd, 4 indlæg, 3 notifikationer)
select (select count(*) from public.forum_threads where title = 'P51-TEST klokke') as traade,
       (select count(*) from public.forum_posts p join public.forum_threads t on t.id = p.thread_id
         where t.title = 'P51-TEST klokke') as indlaeg,
       (select count(*) from public.notifications n join public.forum_threads t on t.id = n.reference
         where t.title = 'P51-TEST klokke') as notifikationer;

-- 2) Slet
begin;
create temp table p51_ids on commit drop as
  select t.id, array(select p.id::text from public.forum_posts p where p.thread_id = t.id) as post_ids
    from public.forum_threads t where t.title = 'P51-TEST klokke';

delete from public.notifications n using p51_ids i where n.reference = i.id;
delete from public.admin_audit a using p51_ids i
 where (a.tabel = 'forum_threads' and a.raekke_id = i.id::text)
    or (a.tabel = 'forum_posts' and a.raekke_id = any (i.post_ids));
delete from public.forum_posts p using p51_ids i where p.thread_id = i.id;
delete from public.forum_threads t using p51_ids i where t.id = i.id;
commit;

-- 3) Kontrol (forventet: 0 / 0)
select (select count(*) from public.forum_threads where title = 'P51-TEST klokke') as traade,
       (select count(*) from public.notifications where tekst like '%"P51-TEST klokke"%') as notifikationer;
