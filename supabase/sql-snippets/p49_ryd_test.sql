-- P49 live-test - oprydning (Torben kører i Zeekr-Studio). Fjerner testtrådene
-- og test-svarene fra 29-11 (titel/tekst starter med "P49-TEST") + audit-rækkerne
-- for dem (Torben er stab, så zz_audit loggede oprettelse/emneskift).

-- 1) Forhåndsvisning
select 'traad' as hvad, t.slug, t.title from public.forum_threads t where t.title like 'P49-TEST %'
union all
select 'svar', p.thread_id::text, left(p.body, 60) from public.forum_posts p
 where p.body like 'P49-TEST %' and not p.is_opening;

-- 2) Slet
begin;
create temp table p49_ids on commit drop as
  select t.id, array(select p.id::text from public.forum_posts p where p.thread_id = t.id) as post_ids
    from public.forum_threads t where t.title like 'P49-TEST %';
create temp table p49_svar on commit drop as
  select p.id from public.forum_posts p where p.body like 'P49-TEST %' and not p.is_opening;

delete from public.admin_audit a using p49_ids i
 where (a.tabel = 'forum_threads' and a.raekke_id = i.id::text)
    or (a.tabel = 'forum_posts' and a.raekke_id = any (i.post_ids));
delete from public.admin_audit a using p49_svar s
 where a.tabel = 'forum_posts' and a.raekke_id = s.id::text;
delete from public.forum_posts p using p49_svar s where p.id = s.id;
delete from public.forum_threads t using p49_ids i where t.id = i.id;
commit;

-- 3) Kontrol (forventet: 0 / 0)
select (select count(*) from public.forum_threads where title like 'P49-TEST %') as traade,
       (select count(*) from public.forum_posts where body like 'P49-TEST %') as indlaeg;
