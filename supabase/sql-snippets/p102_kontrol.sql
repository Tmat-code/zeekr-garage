-- P102 kontrol (kør EFTER migrationen 20261207160000_p102_ulaest.sql).
-- Forventet: true | true | true | true | <antal konti> | <samme antal> | 0
select
  to_regclass('public.forum_laest') is not null                    as tabel_laest,
  to_regclass('public.forum_laest_alt') is not null                as tabel_alt,
  (select relrowsecurity from pg_class where oid = 'public.forum_laest'::regclass)
    and (select relrowsecurity from pg_class where oid = 'public.forum_laest_alt'::regclass) as rls_til,
  (select count(*) = 4 from pg_proc where proname in ('p102_ulaest','p102_laest_traad','p102_markeer_rum','p102_markeer_alt')) as funktioner,
  (select count(*) from public.profiles)                           as konti,
  (select count(*) from public.forum_laest_alt)                    as alt_laest_foer,
  (select count(*) from public.forum_laest)                        as traad_raekker;
