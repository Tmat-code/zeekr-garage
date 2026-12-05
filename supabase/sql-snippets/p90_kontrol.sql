-- P90 kontrol: de ubekræftede konti, som Værkstedet -> Brugere -> Status "Ikke bekræftet" skal vise.
-- Kun læsning (ændrer intet). Kør i Zeekr-Studio EFTER migrationen og hold op mod siden.
-- Én række pr. konto, nyeste først (samme rækkefølge som siden):
--   navn | oprettet (dansk tid) | slettes automatisk | dage tilbage | påmindelse sendt (dansk tid) | antal i alt | migration kørt
-- "antal_i_alt" skal være det samme tal som "Viser X af X" på siden, og "migration_koert" skal være true.
select
  coalesce(pr.display_name, '(uden navn)')                                   as navn,
  to_char(u.created_at at time zone 'Europe/Copenhagen', 'DD-MM-YYYY HH24.MI') as oprettet,
  public.p75_kan_slettes(u.id)                                               as slettes_automatisk,
  greatest(0, ((u.created_at + interval '7 days') at time zone 'Europe/Copenhagen')::date
              - (now() at time zone 'Europe/Copenhagen')::date)               as dage_tilbage,
  to_char((u.raw_app_meta_data ->> 'p79_paamindelse')::timestamptz at time zone 'Europe/Copenhagen',
          'DD-MM-YYYY HH24.MI')                                              as paamindelse_sendt,
  count(*) over ()                                                           as antal_i_alt,
  exists (select 1 from pg_proc p
           where p.proname = 'admin_alle_brugere'
             and pg_get_function_result(p.oid) like '%paamindet%')           as migration_koert
from public.profiles pr
join auth.users u on u.id = pr.id
where u.email_confirmed_at is null
order by u.created_at desc;
