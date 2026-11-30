-- P56: ret de to konti, hvis visningsnavn er hele mailen (godkendt af Torben 30-11).
-- Kør i Zeekr-Studio (8002) EFTER migrationen 20261130170000_p56_visningsnavn.sql.
-- Rammer kun rækken, hvis navnet stadig er mailen (har brugeren selv rettet det, sker intet).
-- Brugerne kan selv ændre navnet igen i Min garage.
-- neerdorf og Saxel666 (delen før @) får lov at stå (Torben 30-11).

update public.profiles
   set display_name = 'Janus'
 where id = 'f1700d23-2476-4fec-94f3-3384a45a28f1'
   and display_name = 'thomsen.janus@gmail.com';

update public.profiles
   set display_name = 'Bjarne'
 where id = '898e0feb-ac46-47f2-9733-ee4453f773de'
   and display_name = 'bjarne.rasmussen@gmail.com';

-- Kontrol (forventet: Janus / Bjarne / 0)
select
  (select display_name from public.profiles where id = 'f1700d23-2476-4fec-94f3-3384a45a28f1') as janus,
  (select display_name from public.profiles where id = '898e0feb-ac46-47f2-9733-ee4453f773de') as bjarne,
  (select count(*) from public.profiles where display_name like '%@%') as navne_med_snabel;
