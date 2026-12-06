-- P93b oprydning efter live-testen: viser hvilke enheder der står tilbage.
-- Torbens egen iPhone (åbnet fra hjemmeskærmen) MÅ gerne blive stående.
-- Test-enheder (Chrome på Mac'en, Testbruger) skal være væk - de slås fra i
-- Min garage; står de her alligevel, slet dem med linjen nederst (ret id).
select a.id, p.display_name, a.enhed, a.sprog, a.oprettet, a.sidst_brugt
  from public.push_abonnementer a
  left join public.profiles p on p.id = a.user_id
 order by a.oprettet;
-- delete from public.push_abonnementer where id = '<id>';
