-- P96b kontrol (kun læsning): Torbens 7GT blev fjernet og tilføjet igen under
-- live-testen af "konto uden bil" (6-12-2026). Tjekker at hans "mig med" er
-- koblet på den nye bil igen (P44-triggeren genkobl_loese_stemmer).
-- Forventet: 1 | 0 | <dit antal mig med> | true
select
  (select count(*) from public.cars c
     join auth.users u on u.id = c.owner_id
    where u.email = 't.mathiasen@outlook.com') as biler,
  (select count(*) from public.confirmations x
     join auth.users u on u.id = x.user_id
    where u.email = 't.mathiasen@outlook.com' and x.car_id is null) as loese_stemmer,
  (select count(*) from public.confirmations x
     join auth.users u on u.id = x.user_id
    where u.email = 't.mathiasen@outlook.com') as mig_med_i_alt,
  (select p.car_model_id is not null from public.profiles p
     join auth.users u on u.id = p.id
    where u.email = 't.mathiasen@outlook.com') as primaer_bil_sat;
