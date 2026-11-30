-- P58: kontrol af live-testen + oprydning af testkontoen.
-- Kør i Zeekr-Studio (8002) -> SQL Editor. Hele filen på én gang.
-- Testkonto: pestell.mathiasen+p58@gmail.com (inviteret som moderator FØR kontoen blev oprettet).

-- 1) Kontrol FØR sletning: fik kontoen rollen, og er invitationen væk?
create temp table if not exists p58_resultat (rolle text, invitationer int);
truncate p58_resultat;
insert into p58_resultat
select (select p.role
          from public.profiles p
          join auth.users u on u.id = p.id
         where lower(u.email) = 'pestell.mathiasen+p58@gmail.com'),
       (select count(*)::int
          from public.pending_invitations
         where lower(email) = 'pestell.mathiasen+p58@gmail.com');

-- 2) Slet testkontoen (profil, bil og alt andet følger med) + en evt. rest-invitation.
delete from auth.users
 where lower(email) = 'pestell.mathiasen+p58@gmail.com';
delete from public.pending_invitations
 where lower(email) = 'pestell.mathiasen+p58@gmail.com';

-- Kontrol (forventet: moderator / 0 / 0 / 0)
select
  (select rolle from p58_resultat)        as rolle_ved_test,
  (select invitationer from p58_resultat) as invitation_ved_test,
  (select count(*) from auth.users where lower(email) = 'pestell.mathiasen+p58@gmail.com') as testkonti,
  (select count(*) from public.pending_invitations where lower(email) = 'pestell.mathiasen+p58@gmail.com') as invitationer_nu;
