-- Zeekr Garage - P81b: rettelse af P81-værnet (Torben 4-12)
--
-- forum_threads.tsv er en genereret søge-kolonne (to_tsvector af titlen, fra
-- forum_soeg). I en BEFORE-trigger er den ikke udregnet endnu, så værnet så den
-- som "ændret" og afviste også forfatterens titel-rettelse. Nu ignoreres tsv
-- (den kan alligevel ikke sættes direkte). Ellers uændret. Idempotent.

create or replace function public.forum_traad_forfatter_vaern()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user <> 'authenticated' or public.er_moderator() then
    return NEW;
  end if;

  if (to_jsonb(NEW) - array['title', 'emne', 'updated_at', 'tsv'])
     is distinct from (to_jsonb(OLD) - array['title', 'emne', 'updated_at', 'tsv']) then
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
