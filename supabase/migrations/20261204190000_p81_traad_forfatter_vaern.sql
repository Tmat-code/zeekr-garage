-- Zeekr Garage - P81: ret titlen på en tråd (Torben 4-12)
--
-- Afklaret med Torben 4-12:
--   - Forfatter + moderator/admin kan rette titlen (samme sted som "Ret" på
--     åbningsindlægget). Adressen (slug) ændres IKKE - gamle links virker.
--   - Audit som i dag: stab-ændringer logges allerede af zz_audit (og titel kan
--     fortrydes der); forfatterens egen rettelse logges ikke.
--   - Hullet lukkes: forum_threads_update_own lod forfatteren ændre ALLE felter
--     på sin egen tråd via API'et (fastgjort, låst, kategori, slug, tællere ...).
--
-- Værn-trigger (BEFORE UPDATE): når en almindelig bruger (rollen
-- 'authenticated', ikke stab) selv opdaterer en tråd, må kun title og emne
-- ændres (+ updated_at, som touch-triggeren sætter). Rører IKKE:
--   - stab (er_moderator()),
--   - security definer-funktioner (svar-tællere, visnings-tæller, moderations-
--     RPC'er, konto-sletning) - de kører som funktionens ejer, ikke 'authenticated',
--   - service-role (video-arbejderen, n8n osv.).
-- Nye kolonner senere er automatisk låst for forfatteren (sammenligner hele rækken).
-- Idempotent.

create or replace function public.forum_traad_forfatter_vaern()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user <> 'authenticated' or public.er_moderator() then
    return NEW;
  end if;

  if (to_jsonb(NEW) - array['title', 'emne', 'updated_at'])
     is distinct from (to_jsonb(OLD) - array['title', 'emne', 'updated_at']) then
    raise exception 'p81_kun_titel_og_emne: forfatteren kan kun rette titel og emne'
      using errcode = 'insufficient_privilege';
  end if;

  if char_length(btrim(NEW.title)) < 3 or char_length(btrim(NEW.title)) > 160 then
    raise exception 'p81_titel_laengde: titlen skal vaere 3-160 tegn'
      using errcode = 'check_violation';
  end if;

  return NEW;
end;
$$;

drop trigger if exists forum_threads_forfatter_vaern on public.forum_threads;
create trigger forum_threads_forfatter_vaern
  before update on public.forum_threads
  for each row execute function public.forum_traad_forfatter_vaern();
