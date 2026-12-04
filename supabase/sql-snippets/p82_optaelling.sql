-- P82: optælling af ejer-tallene i modelfora (KUN LÆSNING - ændrer intet).
-- Studio viser kun sidste resultat: kør de 3 blokke hver for sig.

-- 1) Pr. model: ejere i dag (som forummet tæller) fordelt på kontoens status.
with bil as (
  select c.model_id, c.owner_id,
         case
           when u.id is null                            then 'ingen konto'
           when u.email like '%@slettet.invalid'        then 'slettet'
           when u.email_confirmed_at is null            then 'ubekraeftet'
           else 'medlem'
         end as status
    from public.cars c
    left join auth.users u on u.id = c.owner_id
)
select m.name                                                        as model,
       count(distinct b.owner_id)                                    as ejere_i_dag,
       count(distinct b.owner_id) filter (where status = 'medlem')   as medlemmer,
       count(distinct b.owner_id) filter (where status = 'ubekraeftet') as ubekraeftede,
       count(distinct b.owner_id) filter (where status = 'slettet')  as slettede,
       count(distinct b.owner_id) filter (where status = 'ingen konto') as ingen_konto,
       count(*)                                                      as biler
  from bil b
  join public.models m on m.id = b.model_id
 group by m.name, m.display_order
 order by m.display_order;

-- 2) Afstemning: summen af modelforaenes tal mod medlemstallet.
with bil as (
  select distinct c.model_id, c.owner_id from public.cars c
), pr_ejer as (
  select owner_id, count(*) as modeller from bil group by owner_id
), ejer as (
  select p.owner_id, p.modeller,
         case
           when u.id is null                       then 'ingen konto'
           when u.email like '%@slettet.invalid'   then 'slettet'
           when u.email_confirmed_at is null       then 'ubekraeftet'
           else 'medlem'
         end as status
    from pr_ejer p left join auth.users u on u.id = p.owner_id
), t as (
  select
    (select count(*) from bil)                                                  as sum_af_modelfora,
    (select count(*) from auth.users where email_confirmed_at is not null
        and coalesce(email, '') not like '%@slettet.invalid')                   as medlemstal,
    (select count(*) from ejer where status = 'medlem')                         as medlemmer_med_bil,
    (select coalesce(sum(modeller - 1), 0) from ejer where status = 'medlem')   as ekstra_fra_flere_modeller,
    (select count(*) from ejer where modeller > 1)                              as ejere_med_flere_modeller,
    (select coalesce(sum(modeller), 0) from ejer where status = 'ubekraeftet')  as fra_ubekraeftede,
    (select coalesce(sum(modeller), 0) from ejer where status = 'slettet')      as fra_slettede,
    (select coalesce(sum(modeller), 0) from ejer where status = 'ingen konto')  as uden_konto
)
select t.*,
       medlemstal - medlemmer_med_bil                                            as medlemmer_uden_bil,
       sum_af_modelfora = medlemmer_med_bil + ekstra_fra_flere_modeller
                          + fra_ubekraeftede + fra_slettede + uden_konto        as gaar_op
  from t;

-- 3) Ejere med biler i flere modeller (ingen navne/mails - kun kombination og status).
with bil as (
  select distinct c.owner_id, m.name, m.display_order
    from public.cars c join public.models m on m.id = c.model_id
)
select string_agg(b.name, ' + ' order by b.display_order) as modeller,
       case
         when u.email like '%@slettet.invalid' then 'slettet'
         when u.email_confirmed_at is null      then 'ubekraeftet'
         else 'medlem'
       end as status,
       count(*) over () as i_alt
  from bil b
  left join auth.users u on u.id = b.owner_id
 group by b.owner_id, u.email, u.email_confirmed_at
having count(*) > 1;
