-- Kontrol efter 20261208080000_hjem_boks_7_dage.sql (kun læsning).
-- Forventet: true | true | <antal konti med webapp fra iPhone-push>
select
  to_regclass('public.hjem_boks') is not null                                   as tabel_findes,
  (select relrowsecurity from pg_class where oid = 'public.hjem_boks'::regclass) as rls_slaaet_til,
  (select count(*) from public.hjem_boks where har_webapp is not null)          as konti_med_webapp;
