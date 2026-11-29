-- P47j live-test: flyt Torbens egen "Zeekr X"-tråd til kl. 00.30 dansk tid
-- (kør i Zeekr-Studio, 8002). Ryd op bagefter med p47j_ryd_test.sql.
--
-- Hvorfor: ingen tråd i forummet er oprettet mellem 00 og 01 dansk tid, og
-- svar viser kun relativ tid ("3t siden"), så den rettede dato kan kun ses
-- live på en tråds oprettelses-tid. Tråden er Torbens egen og ændringen
-- notificerer ingen.
--
-- Sådan: created_at flyttes 5 t 2 min frem (18.28.14Z -> 23.30.14Z den
-- 28-11 = 00.30 dansk tid den 29-11). Oprydningen trækker præcis samme
-- interval fra igen, så originalen kommer tilbage helt ned på mikrosekundet.
-- Triggere er slået fra i transaktionen (session_replication_role), så
-- updated_at ikke røres, og der kommer ingen audit-række.

-- ── Trin 0: forhåndsvisning (ændrer intet) ───────────────────────────────
select id, title, created_at, updated_at,
       created_at at time zone 'Europe/Copenhagen' as dansk_tid
  from public.forum_threads
 where slug = 'zeekr-x-spoergsmaal-erfaringer-og-foerste-indtryk-24qdju';
-- forventet: created_at 2026-11-28 18:28:14.26...+00

-- ── Trin 1: flyt (kun hvis den står på originalen) ───────────────────────
begin;
set local session_replication_role = replica;
update public.forum_threads
   set created_at = created_at + interval '5 hours 2 minutes'
 where slug = 'zeekr-x-spoergsmaal-erfaringer-og-foerste-indtryk-24qdju'
   and created_at >= '2026-11-28 18:28:00+00' and created_at < '2026-11-28 18:29:00+00';
commit;

-- ── Trin 2: kontrol (skal vise 00:30:14 dansk tid den 29-11) ─────────────
select created_at, created_at at time zone 'Europe/Copenhagen' as dansk_tid, updated_at
  from public.forum_threads
 where slug = 'zeekr-x-spoergsmaal-erfaringer-og-foerste-indtryk-24qdju';
