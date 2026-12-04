-- P74 kontrol (køres EFTER migrationen). Forventet: false | false | false | false
select
  has_table_privilege('anon', 'public.video_sletninger', 'select')          as anon_kan_laese,
  has_table_privilege('authenticated', 'public.video_sletninger', 'select') as bruger_kan_laese,
  has_table_privilege('authenticated', 'public.video_sletninger', 'insert') as bruger_kan_skrive,
  has_sequence_privilege('authenticated', 'public.video_sletninger_id_seq', 'usage') as bruger_sekvens;
