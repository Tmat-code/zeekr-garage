-- P58 TILBAGERULNING: sætter handle_new_user tilbage til P56-versionen (uden invitationer).
-- Kør kun hvis P58 skal rulles tilbage. Zeekr-Studio (8002) -> SQL Editor, hele filen.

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

-- Kontrol (forventet: false)
select position('pending_invitations' in pg_get_functiondef('public.handle_new_user()'::regprocedure)) > 0 as p58_aktiv;
