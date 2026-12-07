-- P98 kontrol - køres EFTER migrationen 20261207090000_p98_meddelelser.sql.
-- Forventet: true | true | true | true | false | 0 | (Testbrugers id - Claude sætter det i Coolify)
select
  (select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'forum_threads'
      and column_name in ('meddelelse_fra', 'meddelelse_til', 'meddelelse_kun_til')) = 3   as kolonner,
  to_regclass('public.meddelelse_klaret') is not null                                    as tabel,
  exists (select 1 from pg_trigger where tgname = 'p98_meddelelse_vagt')                 as vagt,
  has_function_privilege('authenticated', 'public.min_meddelelse(date)', 'execute')      as bruger_kan,
  has_function_privilege('anon', 'public.min_meddelelse(date)', 'execute')               as anon_kan,
  (select count(*) from public.forum_threads where meddelelse_fra is not null)           as meddelelser,
  (select id from auth.users where lower(email) = 'pestell.mathiasen+zeekr@gmail.com')    as testbruger_id;
