-- P58: kontrol af live-testen + oprydning af testkontoen.
-- Kør i Zeekr-Studio (8002) -> SQL Editor. Hele filen på én gang.
-- Testkonto: pestell.mathiasen+p58@gmail.com ("P58 Test", Zeekr 7GT),
-- inviteret som moderator FØR kontoen blev oprettet.

-- 1) Kontrol FØR sletning: rolle, invitation, navn og bil fra signup.
create temp table if not exists p58_resultat (rolle text, invitationer int, navn text, biler int);
truncate p58_resultat;
insert into p58_resultat
select p.role,
       (select count(*)::int from public.pending_invitations
         where lower(email) = 'pestell.mathiasen+p58@gmail.com'),
       p.display_name,
       (select count(*)::int from public.cars c where c.owner_id = p.id)
  from public.profiles p
  join auth.users u on u.id = p.id
 where lower(u.email) = 'pestell.mathiasen+p58@gmail.com';

-- 2) Slet testkontoen (profil, bil og alt andet følger med) + en evt. rest-invitation.
delete from auth.users
 where lower(email) = 'pestell.mathiasen+p58@gmail.com';
delete from public.pending_invitations
 where lower(email) = 'pestell.mathiasen+p58@gmail.com';

-- Kontrol (forventet: moderator / 0 / P58 Test / 1 / 0 / 0)
select
  (select rolle from p58_resultat)        as rolle_ved_test,
  (select invitationer from p58_resultat) as invitation_ved_test,
  (select navn from p58_resultat)         as navn_ved_test,
  (select biler from p58_resultat)        as biler_ved_test,
  (select count(*) from auth.users where lower(email) = 'pestell.mathiasen+p58@gmail.com') as testkonti_nu,
  (select count(*) from public.pending_invitations where lower(email) = 'pestell.mathiasen+p58@gmail.com') as invitationer_nu;
