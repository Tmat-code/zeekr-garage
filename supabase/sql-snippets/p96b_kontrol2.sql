-- P96b kontrol 2 (kun læsning): kunne fjernelsen af Torbens 7GT slette "mig med"?
-- Nej, hvis confirmations.car_id står til "on delete set null" (P44, 28-11).
-- Forventet: confirmations_car_id_fkey | n   (n = set null; c = cascade ville være slemt)
select conname, confdeltype
  from pg_constraint
 where conrelid = 'public.confirmations'::regclass
   and contype = 'f'
   and conkey = array[(select attnum from pg_attribute
                        where attrelid = 'public.confirmations'::regclass
                          and attname = 'car_id')]::smallint[];
