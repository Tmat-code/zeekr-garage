-- P89 kontrol: tallene i Værkstedet -> Aktivitet -> "Slettede konti" + "Brugere i alt".
-- Kun læsning (ændrer intet). Kør i Zeekr-Studio og hold tallene op mod siden.
-- Hver konto tæller kun én gang (dens første række). Datoer i dansk tid.
-- Kolonner: hvad | periode | forlod_selv | anonymiseret | ubekraeftet
with raa as (
  select handling, created_at,
         row_number() over (partition by coalesce(maal_id::text, id::text) order by created_at) as nr
    from public.moderation_log
   where handling in ('forlad_garagen', 'anonymiser', 'slet_ubekraeftet', 'auto_slet_ubekraeftet')
),
h as (
  select case handling
           when 'forlad_garagen' then 'selv'
           when 'anonymiser' then 'stab'
           else 'ubekraeftet'
         end as art,
         (created_at at time zone 'Europe/Copenhagen')::date as dato
    from raa where nr = 1
),
idag as (select (now() at time zone 'Europe/Copenhagen')::date as d),
alle as (
  select '1 i alt' as hvad, '' as periode, art from h
  union all
  select '2 sidste 30 dage', '', art from h, idag where h.dato between idag.d - 29 and idag.d
  union all
  select '3 uge', to_char(dato, 'IYYY "uge" IW'), art from h
  union all
  select '4 måned', to_char(dato, 'YYYY-MM'), art from h
)
select hvad, periode,
       count(*) filter (where art = 'selv') as forlod_selv,
       count(*) filter (where art = 'stab') as anonymiseret,
       count(*) filter (where art = 'ubekraeftet') as ubekraeftet
  from alle
 group by hvad, periode
union all
select '5 brugere i alt', '',
       (select count(*) from public.profiles)
         - (select count(*) from auth.users where lower(email) like '%@slettet.invalid'),
       null, null
 order by 1, 2 desc;
