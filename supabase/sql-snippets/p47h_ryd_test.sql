-- P47h live-test: diagnose + ryd testkonti op igen (kør i Zeekr-Studio, 8002).
-- Testkonti oprettet 29-11 som pestell.mathiasen+p47h-sv@gmail.com (+ evt. -sv2, -sv3 ...).
-- Kontiene har kun lavet profil; profiles/cars/notifikationer følger med via cascade.

-- ── Trin 0: diagnose (ændrer intet) ──────────────────────────────────────
-- Viser hvad bekræftelsen skrev: metadata-sprog, profil-sprog og tidspunkter (UTC).
select u.email,
       u.created_at,
       u.email_confirmed_at,
       u.raw_user_meta_data->>'sprog' as metadata_sprog,
       p.sprog                        as profil_sprog
  from auth.users u
  left join public.profiles p on p.id = u.id
 where u.email like 'pestell.mathiasen+p47h-%@gmail.com'
 order by u.created_at;

-- ── Trin 1: sikkerhedstjek (forventet 0 overalt) ─────────────────────────
with u as (select id from auth.users where email like 'pestell.mathiasen+p47h-%@gmail.com')
select 'meldinger' as hvad, count(*) from public.issues where created_by in (select id from u)
union all select 'kommentarer', count(*) from public.comments      where author_id in (select id from u)
union all select 'tråde',       count(*) from public.forum_threads where author_id in (select id from u)
union all select 'indlæg',      count(*) from public.forum_posts   where author_id in (select id from u)
union all select 'stemmer',     count(*) from public.confirmations where user_id   in (select id from u);

-- ── Trin 2: slet ─────────────────────────────────────────────────────────
begin;
delete from public.notifications
 where aktoer_id in (select id from auth.users where email like 'pestell.mathiasen+p47h-%@gmail.com');
delete from auth.users where email like 'pestell.mathiasen+p47h-%@gmail.com';
commit;

-- ── Trin 3: kontrol (skal give 0) ────────────────────────────────────────
select count(*) as konti from auth.users where email like 'pestell.mathiasen+p47h-%@gmail.com';
