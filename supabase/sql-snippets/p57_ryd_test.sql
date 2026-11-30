-- P57 live-test oprydning (30-11-2026).
-- Fjerner Torbens test-svar "P57 test-svar - fjernes straks" i tråden
-- "Zeekr X - spørgsmål, erfaringer og første indtryk" (soft-fjernet i UI'et,
-- ligger stadig som række med is_removed = true). Billed-rækkerne følger med
-- (cascade). Trådens last_post_at sættes tilbage til det seneste tilbageværende indlæg.
-- Selve de 3 billed-filer bliver derefter "forældreløse" og fjernes i Værkstedet ->
-- Feedback -> Forældreløse billed-filer (Claude gør det, når SQL'en er kørt).
-- Test-meldingen blev slettet i Værkstedet (filer med), og profilbilledet er sat tilbage.
-- Audit-rækkerne om testen bliver liggende (append-only).

begin;

with slettet as (
  delete from public.forum_posts
   where body = 'P57 test-svar - fjernes straks'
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

-- Kontrol: skal give 0 / 0
select
  (select count(*) from public.forum_posts where body = 'P57 test-svar - fjernes straks') as test_svar,
  (select count(*) from public.issues where title = 'P57 test - slettes straks')         as test_melding;
