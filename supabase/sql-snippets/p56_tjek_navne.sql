-- P56: TJEK (kun læsning - ændrer intet).
-- Finder visningsnavne, der er mailen eller delen før @.
-- Kør i Zeekr-Studio (8002) -> SQL Editor. Ét samlet resultat.
--
-- kilde:
--   profil       = kontoens offentlige visningsnavn
--   kommentar    = navn gemt på en kommentar (fx importeret fra bugherrer)
--   notifikation = navn gemt i en notifikation (kun modtageren ser den)
--   kontakt      = navn på en kontakt-henvendelse (kun staben ser den)

select 'profil' as kilde,
       p.id::text as id,
       p.display_name as navn,
       u.email as mail,
       case when p.display_name like '%@%' then 'indeholder @'
            else 'lig delen før @' end as hvorfor,
       p.created_at as oprettet
  from public.profiles p
  join auth.users u on u.id = p.id
 where p.display_name like '%@%'
    or lower(trim(p.display_name)) = lower(split_part(u.email, '@', 1))

union all
select 'kommentar', c.id::text, c.author_navn, null, 'indeholder @', c.created_at
  from public.comments c
 where c.author_navn like '%@%'

union all
select 'notifikation', n.id::text, coalesce(n.params->>'navn', n.tekst), null, 'indeholder @', n.created_at
  from public.notifications n
 where n.tekst like '%@%' or n.params->>'navn' like '%@%'

union all
select 'kontakt', k.id::text, k.navn, null, 'indeholder @', k.created_at
  from public.kontakt_beskeder k
 where k.navn like '%@%'

order by kilde, oprettet;
