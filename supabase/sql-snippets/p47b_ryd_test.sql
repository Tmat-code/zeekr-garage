-- P47b live-test oprydning (29-11-2026).
-- Fjerner Torbens test-svar "P47b test-svar - fjernes straks" i tråden
-- "Zeekr X - spørgsmål, erfaringer og første indtryk" (soft-fjernet i UI'et,
-- ligger stadig som række med is_removed = true) og sætter trådens
-- last_post_at tilbage til det seneste tilbageværende indlæg.
-- Test-kommentaren på "Fartpilot" blev hårdt slettet i UI'et - intet at rydde.
-- Audit-rækkerne om testen bliver liggende (append-only).

begin;

with slettet as (
  delete from public.forum_posts
   where id = '518b1c10-9441-45c5-ba33-48db940eceb7'
     and body like 'P47b test-svar%'
     and is_removed = true
  returning thread_id
)
update public.forum_threads t
   set last_post_at = (
         select max(p.created_at)
           from public.forum_posts p
          where p.thread_id = t.id
            and p.is_removed = false
       )
 where t.id in (select thread_id from slettet);

commit;

-- Kontrol: skal give 0
select count(*) as tilbage
  from public.forum_posts
 where body like 'P47b test-%';
