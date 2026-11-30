-- P56: live-tjek af databasens værn + oprydning af testkontoen.
-- Kør i Zeekr-Studio (8002) -> SQL Editor. Hele filen på én gang.
-- Testkonto: pestell.mathiasen+p56@gmail.com ("P56 Testkonto", id 075849f3-...).

-- 1) Værnet: prøv at give testkontoen et navn med @. Skal AFVISES.
create temp table if not exists p56_resultat (vaern text);
truncate p56_resultat;
do $$
begin
  update public.profiles
     set display_name = 'p56@test.dk'
   where id = '075849f3-fe27-4cb8-9fb4-d0db70075118';
  insert into p56_resultat values ('FEJL - navnet blev gemt');
exception when check_violation then
  insert into p56_resultat values ('ok - afvist');
end $$;

-- 2) Slet testkontoen (profil + alt andet følger med).
delete from auth.users
 where id = '075849f3-fe27-4cb8-9fb4-d0db70075118'
   and email = 'pestell.mathiasen+p56@gmail.com';

-- Kontrol (forventet: ok - afvist / 0 / 0)
select
  (select vaern from p56_resultat) as vaern,
  (select count(*) from auth.users where email = 'pestell.mathiasen+p56@gmail.com') as testkonti,
  (select count(*) from public.profiles where id = '075849f3-fe27-4cb8-9fb4-d0db70075118') as testprofil;
