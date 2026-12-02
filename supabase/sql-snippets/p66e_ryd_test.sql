-- P66e forside-test - oprydning (Torben kører i Zeekr-Studio).
-- Fjerner testtråden "P66E-TEST forside (slettes igen)" (oprettet af Claude som
-- Torben 2-12 i Fejl og problemer på siden), dens 2 indlæg, Torbens "din tråd blev
-- fjernet"-notifikation, moderations-loggen (fastgør/løsn/fjern) og audit-rækkerne.
-- traad_foelgere ryger med via on delete cascade.

-- 1) Forhåndsvisning (forventet: 1 tråd, 2 indlæg, 1 notifikation)
select (select count(*) from public.forum_threads where title = 'P66E-TEST forside (slettes igen)') as traade,
       (select count(*) from public.forum_posts p join public.forum_threads t on t.id = p.thread_id
         where t.title = 'P66E-TEST forside (slettes igen)') as indlaeg,
       (select count(*) from public.notifications n join public.forum_threads t on t.id = n.reference
         where t.title = 'P66E-TEST forside (slettes igen)') as notifikationer;

-- 2) Slet
begin;
create temp table p66e_ids on commit drop as
  select t.id, array(select p.id::text from public.forum_posts p where p.thread_id = t.id) as post_ids
    from public.forum_threads t where t.title = 'P66E-TEST forside (slettes igen)';

delete from public.notifications n using p66e_ids i where n.reference = i.id;
delete from public.moderation_log m using p66e_ids i where m.maal_id = i.id;
delete from public.admin_audit a using p66e_ids i
 where (a.tabel = 'forum_threads' and a.raekke_id = i.id::text)
    or (a.tabel = 'forum_posts' and a.raekke_id = any (i.post_ids));
delete from public.forum_posts p using p66e_ids i where p.thread_id = i.id;
delete from public.forum_threads t using p66e_ids i where t.id = i.id;
commit;

-- 3) Kontrol (forventet: 0 | 0 | 0)
select (select count(*) from public.forum_threads where title = 'P66E-TEST forside (slettes igen)') as traade,
       (select count(*) from public.notifications where tekst like '%P66E-TEST%') as notifikationer,
       (select count(*) from public.moderation_log where snapshot like '%P66E-TEST%') as modlog;
