-- P56: visningsnavnet må aldrig blive mailen.
--
-- 1) handle_new_user bruger ikke længere delen før @ som standardnavn.
--    Navnet fra signup-formularen bruges, hvis det er i orden (2-40 tegn, intet @);
--    ellers gemmes intet navn (siden viser "Ejer/Ägare/Owner", og brugeren
--    sætter selv et navn i Min garage). Formularen kræver et navn, så det her er
--    kun et sikkerhedsnet, hvis nogen går uden om den. Bil-delen er uændret.
-- 2) Værn på profiles: et NYT eller ÆNDRET visningsnavn med @ afvises.
--    Gamle rækker rammes ikke, når man retter andre felter (sprog, avatar ...).
--
-- Idempotent. Ingen data ændres her (rettelsen af eksisterende konti ligger i
-- supabase/sql-snippets/p56_ret_navne.sql).

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_model_id   uuid;
  v_variant_id uuid;
  v_navn       text;
begin
  v_navn := nullif(btrim(new.raw_user_meta_data->>'display_name'), '');
  if v_navn is not null
     and (position('@' in v_navn) > 0 or char_length(v_navn) < 2) then
    v_navn := null;
  end if;
  if v_navn is not null and char_length(v_navn) > 40 then
    v_navn := btrim(left(v_navn, 40));
  end if;

  insert into public.profiles (id, display_name)
  values (new.id, v_navn)
  on conflict (id) do nothing;

  -- Bil-valg fra signup. Alt bil-arbejde er indkapslet i en egen blok, saa en
  -- ugyldig/ufuldstaendig payload ALDRIG blokerer selve kontooprettelsen.
  begin
    v_model_id   := nullif(new.raw_user_meta_data->>'car_model_id', '')::uuid;
    v_variant_id := nullif(new.raw_user_meta_data->>'car_variant_id', '')::uuid;

    if v_model_id is not null then
      insert into public.cars (owner_id, model_id, variant_id)
      values (new.id, v_model_id, v_variant_id);

      update public.profiles
         set car_model_id   = v_model_id,
             car_variant_id = v_variant_id
       where id = new.id;
    end if;
  exception when others then
    -- Ugyldig bil-metadata: spring bilen over, behold kontoen.
    null;
  end;

  return new;
end;
$$;

create or replace function public.p56_visningsnavn_vaern()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.display_name is not null
     and position('@' in new.display_name) > 0
     and (tg_op = 'INSERT' or new.display_name is distinct from old.display_name) then
    raise exception 'Visningsnavnet må ikke indeholde @.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists p56_visningsnavn_vaern on public.profiles;
create trigger p56_visningsnavn_vaern
  before insert or update of display_name on public.profiles
  for each row execute function public.p56_visningsnavn_vaern();

-- Kontrol (forventet: true / true)
select
  position('split_part' in pg_get_functiondef('public.handle_new_user()'::regprocedure)) = 0 as p56_signup_uden_mail,
  exists (select 1 from pg_trigger where tgname = 'p56_visningsnavn_vaern' and not tgisinternal) as p56_vaern;
