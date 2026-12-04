-- P81 test - oprydning (Torben kører i Zeekr-Studio).
-- Fjerner test-tråden (Testbruger, Fejl og problemer på siden, adresse
-- p81-test-slettes-igen-wu56l2), dens indlæg og audit-rækkerne fra testen.
-- Oversættelser og traad_foelgere ryger med via cascade.

begin;
create temp table p81_ids on commit drop as
  select t.id, array(select p.id::text from public.forum_posts p where p.thread_id = t.id) as post_ids
    from public.forum_threads t where t.slug = 'p81-test-slettes-igen-wu56l2';

delete from public.notifications n using p81_ids i where n.reference = i.id;
delete from public.moderation_log m using p81_ids i where m.maal_id = i.id;
delete from public.admin_audit a using p81_ids i
 where (a.tabel = 'forum_threads' and a.raekke_id = i.id::text)
    or (a.tabel = 'forum_posts' and a.raekke_id = any (i.post_ids));
delete from public.forum_posts p using p81_ids i where p.thread_id = i.id;
delete from public.forum_threads t using p81_ids i where t.id = i.id;
commit;

-- Kontrol (forventet: 0 | 0)
select (select count(*) from public.forum_threads where slug = 'p81-test-slettes-igen-wu56l2') as traade,
       (select count(*) from public.forum_threads where title like 'P81 test%') as p81_titler;
