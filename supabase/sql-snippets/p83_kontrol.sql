-- P83 kontrol (kør EFTER migrationen 20261205090000_p83_cutover_dublet.sql).
-- Forventet: true | true | true | false
--   1) funktionen har dato-porten
--   2) den gamle fejltekst er der stadig (spærren virker til nytår)
--   3) i dag er det før cutover -> spærren gælder stadig nu
--   4) 1-1-2027 00.00 dansk tid er IKKE før cutover -> spærren er løftet
select
  pg_get_functiondef('public.feedback_saml_dublet(uuid,uuid)'::regprocedure)
    like '%2027-01-01 00:00:00 Europe/Copenhagen%'                         as har_datoport,
  pg_get_functiondef('public.feedback_saml_dublet(uuid,uuid)'::regprocedure)
    like '%kan ikke vaere dubletten (foer cutover)%'                         as spaerre_findes,
  now() < timestamptz '2027-01-01 00:00:00 Europe/Copenhagen'               as spaerret_nu,
  timestamptz '2027-01-01 00:00:00+01' < timestamptz '2027-01-01 00:00:00 Europe/Copenhagen' as spaerret_1_1;
