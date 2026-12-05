-- P85 live-test oprydning: test-meldingen + test-tråden med alt hvad der hører til
-- (kommentarer, "mig med", slå-fra-rækker, svar, følgere og klokke-beskeder).
-- Kontrol til sidst - forventet: 0 | 0 | 0 | 0
with m as (
  select id from public.issues where id = 'd18c86b1-9860-45b3-8b75-b0f11c924f6d'
)
, t as (
  select id from public.forum_threads where slug = 'p85-test-slaa-fra-i-forumtraad-slettes-by165y'
)
, n as (
  delete from public.notifications
   where reference in (select id from m union all select id from t)
  returning 1
)
, l as (
  delete from public.svar_mail_log
   where post_id in (select fp.id from public.forum_posts fp where fp.thread_id in (select id from t))
  returning 1
)
, slet_traad as (
  delete from public.forum_threads where id in (select id from t) returning 1
)
delete from public.issues where id in (select id from m);

select
  (select count(*) from public.issues where title like '%P85 TEST%')                          as test_melding,
  (select count(*) from public.forum_threads where slug like 'p85-test%')                     as test_traad,
  (select count(*) from public.notifications where tekst like '%P85 TEST%')                   as beskeder,
  (select count(*) from public.melding_slaaet_fra)                                            as slaaet_fra;
