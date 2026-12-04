-- P80 test - oprydning (Torben kører i Zeekr-Studio).
-- Fjerner test-tråden "P80 test - slettes igen" (oprettet af Claude som Testbruger
-- 4-12 i Fejl og problemer på siden), dens indlæg og evt. notifikationer/audit.
-- Oversættelser (forum_post_translations) og traad_foelgere ryger med via cascade.

-- 1) Forhåndsvisning (forventet: 1 | 1)
select (select count(*) from public.forum_threads where title = 'P80 test - slettes igen') as traade,
       (select count(*) from public.forum_posts p join public.forum_threads t on t.id = p.thread_id
         where t.title = 'P80 test - slettes igen') as indlaeg;

-- 2) Slet
begin;
create temp table p80_ids on commit drop as
  select t.id, array(select p.id::text from public.forum_posts p where p.thread_id = t.id) as post_ids
    from public.forum_threads t where t.title = 'P80 test - slettes igen';

delete from public.notifications n using p80_ids i where n.reference = i.id;
delete from public.moderation_log m using p80_ids i where m.maal_id = i.id;
delete from public.admin_audit a using p80_ids i
 where (a.tabel = 'forum_threads' and a.raekke_id = i.id::text)
    or (a.tabel = 'forum_posts' and a.raekke_id = any (i.post_ids));
delete from public.forum_posts p using p80_ids i where p.thread_id = i.id;
delete from public.forum_threads t using p80_ids i where t.id = i.id;
commit;

-- 3) Kontrol (forventet: 0 | 0)
select (select count(*) from public.forum_threads where title = 'P80 test - slettes igen') as traade,
       (select count(*) from public.notifications where tekst like '%P80 test - slettes igen%') as notifikationer;
