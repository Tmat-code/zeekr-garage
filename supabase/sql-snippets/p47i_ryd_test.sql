-- P47i live-test: ryd testkontoen op igen (kør i Zeekr-Studio, 8002).
-- Én testkonto oprettet 29-11 som pestell.mathiasen+p47i@gmail.com og skiftet
-- videre til +p47i-da, +p47i-sv og til sidst +p47i-en (står nu på -en).
-- Mønstret 'p47i%' rammer alle fire varianter. Kontoen har kun lavet profil;
-- profiles/cars/notifikationer følger med via cascade.

-- ── Trin 0: forhåndsvisning (ændrer intet) ───────────────────────────────
select u.email, u.created_at, u.email_change, u.raw_user_meta_data->>'sprog' as metadata_sprog
  from auth.users u
 where u.email like 'pestell.mathiasen+p47i%@gmail.com';

-- ── Trin 1: sikkerhedstjek (forventet 0 overalt) ─────────────────────────
with u as (select id from auth.users where email like 'pestell.mathiasen+p47i%@gmail.com')
select 'meldinger' as hvad, count(*) from public.issues where created_by in (select id from u)
union all select 'kommentarer', count(*) from public.comments      where author_id in (select id from u)
union all select 'tråde',       count(*) from public.forum_threads where author_id in (select id from u)
union all select 'indlæg',      count(*) from public.forum_posts   where author_id in (select id from u)
union all select 'stemmer',     count(*) from public.confirmations where user_id   in (select id from u);

-- ── Trin 2: slet ─────────────────────────────────────────────────────────
begin;
delete from public.notifications
 where aktoer_id in (select id from auth.users where email like 'pestell.mathiasen+p47i%@gmail.com');
delete from auth.users where email like 'pestell.mathiasen+p47i%@gmail.com';
commit;

-- ── Trin 3: kontrol (skal give 0) ────────────────────────────────────────
select count(*) as konti from auth.users where email like 'pestell.mathiasen+p47i%@gmail.com';
