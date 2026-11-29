-- P47d live-test oprydning (29-11-2026).
-- Fjerner Torbens test-svar "P47d test-svar - fjernes straks igen." i tråden
-- "Zeekr X - spørgsmål, erfaringer og første indtryk" (soft-fjernet i UI'et,
-- ligger stadig som række med is_removed = true) og sætter trådens
-- last_post_at tilbage til det seneste tilbageværende indlæg (svaret bumpede den).
-- Svarets cachede oversættelser i forum_post_translations ryddes ved fjern og
-- går i hvert fald med via ON DELETE CASCADE.
-- Audit-rækkerne om testen bliver liggende (append-only).

begin;

with slettet as (
  delete from public.forum_posts p
   using public.forum_threads t
   where p.thread_id = t.id
     and t.slug = 'zeekr-x-spoergsmaal-erfaringer-og-foerste-indtryk-24qdju'
     and p.body like 'P47d test-svar%'
     and p.is_removed = true
  returning p.thread_id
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
 where body like 'P47d test-%';
