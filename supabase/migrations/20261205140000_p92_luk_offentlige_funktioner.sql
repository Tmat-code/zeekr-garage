-- P92 punkt 1 (5-12-2026): luk 5 databasefunktioner for anon + authenticated.
--
-- Fundet i P91: Supabase giver som standard anon + authenticated deres EGEN
-- execute-ret på nye funktioner (default privileges), så "revoke ... from public"
-- i de gamle migrationer fjernede den ikke. Derfor kunne alle (også uden login)
-- kalde funktionerne via den offentlige API.
--
-- Hvem bruger dem i dag (tjekket i koden 5-12):
--   sync_import_bugherrer  - kun /api/sync/import (natlig n8n-sync), med
--                            service-nøglen -> service_role. Beholder sin ret.
--   saet_link_modeller     - intern hjælper, kaldes kun inde fra admin_*-link-
--   saet_ota_modeller        og OTA-funktionerne (security definer -> kører som
--                            ejeren). Appen kalder dem aldrig direkte.
--   rapport_fejl           - Værkstedets Zeekr-rapport (side, PDF, CSV,
--   rapport_overblik         "Forbered oversættelse"). Koden kalder dem nu med
--                            service-nøglen EFTER et moderator-tjek i appen
--                            (lib/rapport.ts), så de behøver ikke anon/authenticated.
--
-- Ændrer INGEN funktions-tekst, kun hvem der må kalde. Kan rulles tilbage med
-- supabase/sql-snippets/p92_rul_tilbage.sql.

revoke execute on function public.sync_import_bugherrer(jsonb)       from public, anon, authenticated;
revoke execute on function public.saet_link_modeller(uuid, uuid[])   from public, anon, authenticated;
revoke execute on function public.saet_ota_modeller(uuid, uuid[])    from public, anon, authenticated;
revoke execute on function public.rapport_fejl(text, boolean, int)   from public, anon, authenticated;
revoke execute on function public.rapport_overblik()                 from public, anon, authenticated;

grant execute on function public.sync_import_bugherrer(jsonb)     to service_role;
grant execute on function public.rapport_fejl(text, boolean, int) to service_role;
grant execute on function public.rapport_overblik()               to service_role;

-- PostgREST skal glemme de gamle rettigheder med det samme.
notify pgrst, 'reload schema';
