-- P92 punkt 1 - RUL TILBAGE (kun hvis noget går helt galt).
-- Giver anon + authenticated execute igen på de 5 funktioner (= tilstanden før P92).
-- Kør sammen med Coolify-rollback til commit d1905c9, ellers kan rapporten stadig
-- kalde med service-nøglen (det virker også).
grant execute on function public.sync_import_bugherrer(jsonb)       to anon, authenticated;
grant execute on function public.saet_link_modeller(uuid, uuid[])   to anon, authenticated;
grant execute on function public.saet_ota_modeller(uuid, uuid[])    to anon, authenticated;
grant execute on function public.rapport_fejl(text, boolean, int)   to anon, authenticated;
grant execute on function public.rapport_overblik()                 to anon, authenticated;
notify pgrst, 'reload schema';
