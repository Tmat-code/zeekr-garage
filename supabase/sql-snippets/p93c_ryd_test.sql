-- P93c live-test oprydning: test-meldingen + test-tråden med alt hvad der hører til
-- (kommentarer, svar, følgere, mail-log og klokke-beskeder).
-- Kontrol til sidst - forventet: 0 | 0 | 0
with m as (
  select id from public.issues where id = '371f60dd-c9b5-4489-ab67-f4b637ed03be'
)
, t as (
  select id from public.forum_threads where slug = 'p93c-test-af-push-ignorer-3vagfd'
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
  (select count(*) from public.issues where title like '%P93c testmelding%')                 as test_melding,
  (select count(*) from public.forum_threads where slug like 'p93c-test%')                   as test_traad,
  (select count(*) from public.notifications where tekst like '%P93c test%')                 as beskeder;
