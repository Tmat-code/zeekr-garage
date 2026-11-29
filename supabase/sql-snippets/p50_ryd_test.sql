-- P50 live-test - oprydning (Torben kører i Zeekr-Studio). Fjerner de tre
-- testtråde fra 29-11 (da/sv/en + audit-fortryd-tråden, alle i Zeekr 7GT, oprettet af Torben) +
-- deres indlæg (cascade) og audit-rækkerne for dem (oprettelse, emneskift,
-- fastgør/frigør - Torben er stab, så zz_audit loggede dem).
-- De to API-forsøg (p50-test-api-x1/x2) blev afvist af værnet og findes ikke.

-- 1) Forhåndsvisning (forventet: 3 rækker, alle titler starter med "P50-TEST")
select t.slug, t.title, t.emne, t.is_pinned,
       (select count(*) from public.forum_posts p where p.thread_id = t.id) as indlaeg
  from public.forum_threads t
 where t.title like 'P50-TEST %' and t.slug like 'p50-test-%';

-- 2) Slet (kun tråde med titel "P50-TEST ..." OG slug "p50-test-...", for en sikkerheds skyld)
begin;
create temp table p50_ids on commit drop as
  select t.id, array(select p.id::text from public.forum_posts p where p.thread_id = t.id) as post_ids
    from public.forum_threads t
   where t.title like 'P50-TEST %' and t.slug like 'p50-test-%';

delete from public.admin_audit a
 using p50_ids i
 where (a.tabel = 'forum_threads' and a.raekke_id = i.id::text)
    or (a.tabel = 'forum_posts' and a.raekke_id = any (i.post_ids));

delete from public.forum_threads t using p50_ids i where t.id = i.id;
commit;

-- 3) Kontrol (forventet: 0 / 0 / 0)
select (select count(*) from public.forum_threads where title like 'P50-TEST %') as traade,
       (select count(*) from public.forum_posts p
          where p.body in ('Testtråd til P50 (emner). Slettes igen.',
                           'Testtråd för P50. Tas bort igen.',
                           'Test thread for P50. Will be removed.',
                           'Testtråd til P50 audit-fortryd. Slettes igen.')) as indlaeg,
       (select count(*) from public.admin_audit
          where tabel = 'forum_threads' and new_data->>'title' like 'P50-TEST %') as audit;
