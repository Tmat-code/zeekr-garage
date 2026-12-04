-- P71: ryd testen op (Torben kører i Zeekr-Studio).
-- Fjerner testtråden "P71 test - slettes igen" (oprettet af Claude som
-- Testbruger 4-12 i Fejl og problemer på siden), dens 2 indlæg (åbning + ét svar),
-- evt. notifikationer, svar-mail-tællinger og audit-rækker.
-- Indlæg, link-preview-koblinger og svar_mail_traad ryger med via on delete cascade.
-- Kontrol til sidst - forventet: 0 | 0 | 0

begin;
create temp table p71_ids on commit drop as
  select t.id, array(select p.id from public.forum_posts p where p.thread_id = t.id) as post_ids
    from public.forum_threads t where t.slug = 'p71-test-slettes-igen-llj9kt';

delete from public.notifications n using p71_ids i where n.reference = i.id;
delete from public.svar_mail_log l using p71_ids i where l.post_id = any (i.post_ids);
delete from public.admin_audit a using p71_ids i
 where (a.tabel = 'forum_threads' and a.raekke_id = i.id::text)
    or (a.tabel = 'forum_posts' and a.raekke_id = any (i.post_ids::text[]));
delete from public.forum_posts p using p71_ids i where p.thread_id = i.id;
delete from public.forum_threads t using p71_ids i where t.id = i.id;
commit;

select
  (select count(*) from public.forum_threads where slug = 'p71-test-slettes-igen-llj9kt') as traad,
  (select count(*) from public.forum_posts where body like 'P71 test%')                   as indlaeg,
  (select count(*) from public.notifications where tekst like '%P71 test%')               as notifikationer;
