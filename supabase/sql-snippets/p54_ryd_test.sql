-- P54 live-test: ryd test-indholdet op igen (kør i Zeekr-Studio, 8002).
-- Testkontoen pestell.mathiasen+p54@gmail.com blev oprettet 30-11 og har
-- "forladt garagen" - den hedder nu anonym-87565e81-...@slettet.invalid.
-- Bagefter blev der evt. oprettet en NY konto med samme mail (test af at
-- mailen kan bruges igen) - den ryddes også.
--
-- Test-indhold lavet af den gamle konto:
--   tråd   "P54-TEST tråd - slettes igen" (+ ét svar) i Bilpleje & detailing
--   melding c5141f65 "P54 testoenske xyzP54-TEST ønske - slettes igen"
--           (+ "mig med" + én kommentar)
--   besked  samtale af4e01a3 til Torben (+ notifikationen til Torben)
--   log     én moderation_log-række 'forlad_garagen'

-- ── Trin 1: forhåndsvisning (ændrer intet) ───────────────────────────────
select id, email, banned_until
  from auth.users
 where id = '87565e81-92ca-4869-8929-8e8f178c1348'
    or lower(email) = 'pestell.mathiasen+p54@gmail.com';
-- Forventet: 1-2 rækker (den slettede anonym-87565e81... + evt. den nye +p54)

with u as (
  select id from auth.users
   where id = '87565e81-92ca-4869-8929-8e8f178c1348'
      or lower(email) = 'pestell.mathiasen+p54@gmail.com'
)
select 'meldinger' as hvad, count(*) from public.issues where created_by in (select id from u)
union all select 'kommentarer', count(*) from public.comments      where author_id in (select id from u)
union all select 'tråde',       count(*) from public.forum_threads where author_id in (select id from u)
union all select 'indlæg',      count(*) from public.forum_posts   where author_id in (select id from u)
union all select 'stemmer (u. melding)', count(*) from public.confirmations
            where issue_id = 'c5141f65-3b43-4bca-b20b-f914a84244f7'
union all select 'beskeder',    count(*) from public.messages      where sender_id in (select id from u)
union all select 'forlad-log',  count(*) from public.moderation_log
            where handling = 'forlad_garagen' and maal_id = '87565e81-92ca-4869-8929-8e8f178c1348';
-- Forventet: 1 / 1 / 1 / 2 / 1 / 1 / 1 (kun test-indholdet)

-- ── Trin 2: slet ─────────────────────────────────────────────────────────
begin;
-- Meldingen (kommentarer, "mig med", modeller, oversættelser følger med via cascade)
delete from public.issues where id = 'c5141f65-3b43-4bca-b20b-f914a84244f7';
-- Tråden (svar, følgere, oversættelser følger med)
delete from public.forum_threads
 where author_id = '87565e81-92ca-4869-8929-8e8f178c1348'
   and title = 'P54-TEST tråd - slettes igen';
-- Samtalen med Torben (beskeden + deltagere følger med)
delete from public.conversations where id = 'af4e01a3-a25d-4005-9fa4-fc09b42908fe';
-- Notifikationer udløst af testkontiene (fx "En ejer sendte dig en besked")
delete from public.notifications
 where aktoer_id in (
   select id from auth.users
    where id = '87565e81-92ca-4869-8929-8e8f178c1348'
       or lower(email) = 'pestell.mathiasen+p54@gmail.com');
-- Log-rækken
delete from public.moderation_log
 where handling = 'forlad_garagen' and maal_id = '87565e81-92ca-4869-8929-8e8f178c1348';
-- Kontiene selv (profil + bil følger med via cascade)
delete from auth.users
 where id = '87565e81-92ca-4869-8929-8e8f178c1348'
    or lower(email) = 'pestell.mathiasen+p54@gmail.com';
commit;

-- ── Trin 3: kontrol (skal give 0 | 0 | 0 | 0) ────────────────────────────
select
  (select count(*) from auth.users
    where id = '87565e81-92ca-4869-8929-8e8f178c1348'
       or lower(email) = 'pestell.mathiasen+p54@gmail.com') as konti,
  (select count(*) from public.issues where id = 'c5141f65-3b43-4bca-b20b-f914a84244f7') as melding,
  (select count(*) from public.forum_threads where title = 'P54-TEST tråd - slettes igen') as traad,
  (select count(*) from public.conversations where id = 'af4e01a3-a25d-4005-9fa4-fc09b42908fe') as samtale;
