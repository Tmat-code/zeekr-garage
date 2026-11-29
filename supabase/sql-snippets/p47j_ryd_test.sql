-- P47j live-test: sæt "Zeekr X"-trådens created_at tilbage til originalen
-- (kør i Zeekr-Studio, 8002, efter p47j_test_dato.sql).
-- Trækker præcis det interval fra, som testen lagde til. Triggere slået fra
-- i transaktionen, så updated_at ikke røres og der ikke kommer audit-rækker.

-- ── Trin 0: forhåndsvisning (ændrer intet) ───────────────────────────────
select created_at, created_at at time zone 'Europe/Copenhagen' as dansk_tid
  from public.forum_threads
 where slug = 'zeekr-x-spoergsmaal-erfaringer-og-foerste-indtryk-24qdju';
-- forventet: 2026-11-28 23:30:14.26...+00

-- ── Trin 1: tilbage (kun hvis den står på test-tiden) ────────────────────
begin;
set local session_replication_role = replica;
update public.forum_threads
   set created_at = created_at - interval '5 hours 2 minutes'
 where slug = 'zeekr-x-spoergsmaal-erfaringer-og-foerste-indtryk-24qdju'
   and created_at >= '2026-11-28 23:30:00+00' and created_at < '2026-11-28 23:31:00+00';
commit;

-- ── Trin 2: kontrol (skal give 1 = tilbage på originalen 18.28.14Z) ──────
select count(*) as tilbage_paa_originalen
  from public.forum_threads
 where slug = 'zeekr-x-spoergsmaal-erfaringer-og-foerste-indtryk-24qdju'
   and created_at >= '2026-11-28 18:28:14+00' and created_at < '2026-11-28 18:28:15+00';
