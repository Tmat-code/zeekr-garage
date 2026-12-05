-- P92 punkt 1 - KONTROL. Køres EFTER migrationen 20261205140000_p92_luk_offentlige_funktioner.sql.
-- Forventet: én række pr. funktion med anon = false, authenticated = false,
-- og service_role = true for sync_import_bugherrer, rapport_fejl og rapport_overblik.
-- Sidste kolonne (samme_ejer) skal være true: så kan admin-funktionerne stadig
-- bruge saet_link_modeller / saet_ota_modeller indefra.
select
  f.navn,
  has_function_privilege('anon',          f.sig, 'execute') as anon,
  has_function_privilege('authenticated', f.sig, 'execute') as authenticated,
  has_function_privilege('service_role',  f.sig, 'execute') as service_role,
  (select pg_get_userbyid(proowner) from pg_proc where oid = f.sig::regprocedure)
    = (select pg_get_userbyid(proowner) from pg_proc where proname = 'admin_slet_link' and pronamespace = 'public'::regnamespace limit 1)
    as samme_ejer
from (values
  ('sync_import_bugherrer', 'public.sync_import_bugherrer(jsonb)'),
  ('saet_link_modeller',    'public.saet_link_modeller(uuid, uuid[])'),
  ('saet_ota_modeller',     'public.saet_ota_modeller(uuid, uuid[])'),
  ('rapport_fejl',          'public.rapport_fejl(text, boolean, int)'),
  ('rapport_overblik',      'public.rapport_overblik()')
) as f(navn, sig)
order by f.navn;
