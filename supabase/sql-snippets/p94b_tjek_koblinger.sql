-- P94b: vis alle koblinger (note-linje <-> meldt fejl). Kun læsning.
select su.version, n.linje_nr, left(n.linje_tekst, 60) as linje, left(i.title, 60) as melding,
       i.status, p.display_name as koblet_af, n.created_at
  from public.issue_ota_naevnt n
  join public.software_updates su on su.id = n.update_id
  join public.issues i on i.id = n.issue_id
  left join public.profiles p on p.id = n.koblet_af
 order by n.created_at;
