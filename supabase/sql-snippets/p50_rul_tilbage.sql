-- P50 - NØDBREMSE: rul emne-værnet tilbage, så den GAMLE kode (bb5b82e) virker
-- igen. Kør KUN hvis P50 skal rulles tilbage. Rækkefølge ved tilbagerulning:
--   1) Coolify -> zeekr-garage -> Rollback -> "Roll Back To This Image" på bb5b82e
--   2) Kør denne fil i Zeekr-Studio (8002)
-- Hvorfor 2) er nødvendig: den gamle kode opretter tråde UDEN emne, og
-- værn-triggeren afviser det i modelfora ("p50_emne_paakraevet"). Uden trin 2
-- kan ingen oprette tråde i modelforaene efter en kode-tilbagerulning.
--
-- Bevidst BLØD: kolonnen forum_threads.emne og de emner der er sat bliver
-- stående (den gamle kode læser den ikke, og check'en tillader null), så intet
-- data går tabt og P50 kan genindføres ved blot at køre migrationen igen
-- (den er idempotent og lægger nye tråde uden emne i "Andet").

drop trigger if exists forum_threads_emne_vaern on public.forum_threads;
drop trigger if exists forum_categories_emne_foelg on public.forum_categories;
drop function if exists public.forum_traad_emne_vaern();
drop function if exists public.forum_kategori_emne_foelg();

-- Kontrol (forventet: false / false):
select exists (select 1 from pg_trigger where tgname = 'forum_threads_emne_vaern') as vaern_findes,
       exists (select 1 from pg_trigger where tgname = 'forum_categories_emne_foelg') as foelg_findes;
