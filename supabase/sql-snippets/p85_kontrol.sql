-- P85 kontrol - køres EFTER migrationen 20261205120000_p85_melding_notif.sql.
-- Forventet: true | 4 | 0 | false
select
  to_regclass('public.melding_slaaet_fra') is not null           as tabel_findes,
  (select count(*) from pg_trigger
    where tgname in ('comments_p85_notify', 'comments_p85_loesning', 'issues_p85_status', 'p85_ryd_ved_sletning')
      and not tgisinternal)                                       as triggere,
  (select count(*) from public.melding_slaaet_fra)                as slaaet_fra_raekker,
  has_function_privilege('authenticated', 'public.p85_melding_foelgere(uuid, boolean)', 'execute') as klient_kan_kalde_intern;
