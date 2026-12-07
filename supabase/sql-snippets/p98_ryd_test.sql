-- P98 live-test - oprydning (Torben kører i Zeekr-Studio).
-- Fjerner de to test-tråde i Nyt fra admin ("P98 test - slettes igen om lidt" og
-- "P98 test 2 - slettes igen om lidt", oprettet af Claude som Torben 7-12), deres
-- indlæg, evt. notifikationer, audit-rækker og Testbrugers læst/lukket-rækker.
-- traad_foelgere og meddelelse_klaret ryger med via on delete cascade.

begin;
create temp table p98_ids on commit drop as
  select t.id, array(select p.id::text from public.forum_posts p where p.thread_id = t.id) as post_ids
    from public.forum_threads t
    join public.forum_categories c on c.id = t.category_id
   where c.slug = 'nyt-fra-admin'
     and t.title in ('P98 test - slettes igen om lidt', 'P98 test 2 - slettes igen om lidt');

delete from public.meddelelse_klaret k using p98_ids i where k.thread_id = i.id;
delete from public.notifications n using p98_ids i where n.reference = i.id;
delete from public.moderation_log m using p98_ids i where m.maal_id = i.id;
delete from public.admin_audit a using p98_ids i
 where (a.tabel = 'forum_threads' and a.raekke_id = i.id::text)
    or (a.tabel = 'forum_posts' and a.raekke_id = any (i.post_ids));
delete from public.forum_posts p using p98_ids i where p.thread_id = i.id;
delete from public.forum_threads t using p98_ids i where t.id = i.id;
commit;

-- Kontrol (forventet: 0 | 0 | 0)
select (select count(*) from public.forum_threads where title like 'P98 test%')      as traade,
       (select count(*) from public.forum_threads where meddelelse_fra is not null)  as meddelelser,
       (select count(*) from public.meddelelse_klaret)                               as klaret;
