-- P81 kontrol - køres EFTER migrationen 20261204190000_p81_traad_forfatter_vaern.sql
-- Forventet: true | true
select exists (select 1 from pg_trigger
                where tgname = 'forum_threads_forfatter_vaern'
                  and tgrelid = 'public.forum_threads'::regclass
                  and tgenabled = 'O') as p81_vaern,
       exists (select 1 from pg_proc where proname = 'forum_traad_forfatter_vaern') as p81_funktion;
