-- 3-12-2026: Studio-advarslen "Function Search Path Mutable" for 12 hjælpefunktioner.
-- Ingen af dem er security definer (kører med brugerens egne rettigheder), så
-- det var ikke et sikkerhedshul - kun god stil. Sætter fast search_path = public;
-- funktionernes opførsel er uændret. Kørt af Torben i Zeekr-Studio 3-12 kl. ca. 19.43.
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.proname in ('mod_grund_tekst','mod_gyldig_grund','revert_ignorer_kolonne','revert_muligt',
                         'forside_besked_oversaettelser_trg','rens_oversaettelser','rens_oversaettelser_maks',
                         'forum_kategori_oversaettelser_trg','forum_regler_oversaettelser_trg',
                         'revert_kolonne_ok','ota_version_noegle','ota_version_visning')
  loop
    execute format('alter function %s set search_path = public', f);
  end loop;
end $$;
