-- P47e mail-tur: ryd de tre testkonti op igen (kør i Zeekr-Studio, 8002).
-- Testkonti oprettet 29-11 som pestell.mathiasen+p47e-l/-sv/-en@gmail.com,
-- efter mail-skift nu +p47e-l2/-sv2/-en2. Mønstret fanger begge former.
-- Kontiene har kun lavet profil; profiles/cars/notifikationer følger med via cascade.

-- ── Trin 1: forhåndsvisning (ændrer intet) ───────────────────────────────
select id, email, email_confirmed_at, created_at, raw_user_meta_data->>'sprog' as sprog
  from auth.users
 where email like 'pestell.mathiasen+p47e-%@gmail.com'
 order by email;
-- Forventet: 3 rækker (-l2, -sv2, -en2).

-- Sikkerhedstjek: testkontiene må ikke have lavet indhold (forventet 0 overalt).
with u as (select id from auth.users where email like 'pestell.mathiasen+p47e-%@gmail.com')
select 'meldinger' as hvad, count(*) from public.issues where created_by in (select id from u)
union all select 'kommentarer', count(*) from public.comments      where author_id in (select id from u)
union all select 'tråde',       count(*) from public.forum_threads where author_id in (select id from u)
union all select 'indlæg',      count(*) from public.forum_posts   where author_id in (select id from u)
union all select 'stemmer',     count(*) from public.confirmations where user_id   in (select id from u);

-- ── Trin 2: slet ─────────────────────────────────────────────────────────
begin;
delete from public.notifications
 where aktoer_id in (select id from auth.users where email like 'pestell.mathiasen+p47e-%@gmail.com');
delete from auth.users where email like 'pestell.mathiasen+p47e-%@gmail.com';
commit;

-- ── Trin 3: kontrol (skal give 0) ────────────────────────────────────────
select count(*) as konti from auth.users where email like 'pestell.mathiasen+p47e-%@gmail.com';
