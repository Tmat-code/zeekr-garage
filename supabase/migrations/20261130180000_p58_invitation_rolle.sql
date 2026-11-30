-- P58: invitationer giver igen en rolle.
--
-- Fund 30-11 i P56: handle_new_user blev skrevet om 24-11 (bil fra signup) og
-- mistede den del, der læser pending_invitations. En inviteret mail uden konto
-- fik derfor ingen rolle, når kontoen blev oprettet, og invitationen blev liggende.
--
-- Rettelse: P56-versionen af handle_new_user (navn + bil uændret) + rolle-opslaget
-- og sletningen af invitationen tilbage (som i 20261120160000_adgange.sql).
-- Ingen data ændres her. Idempotent.
--
-- Tilbagerulning: supabase/sql-snippets/p58_rul_tilbage.sql (= P56-versionen).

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
  v_rolle      text;
begin
  v_navn := nullif(btrim(new.raw_user_meta_data->>'display_name'), '');
  if v_navn is not null
     and (position('@' in v_navn) > 0 or char_length(v_navn) < 2) then
    v_navn := null;
  end if;
  if v_navn is not null and char_length(v_navn) > 40 then
    v_navn := btrim(left(v_navn, 40));
  end if;

  -- P58: ventende invitation på mailen -> rollen følger med kontoen.
  select role into v_rolle
    from public.pending_invitations
   where lower(email) = lower(new.email);

  insert into public.profiles (id, display_name, role)
  values (new.id, v_navn, v_rolle)
  on conflict (id) do nothing;

  if v_rolle is not null then
    delete from public.pending_invitations where lower(email) = lower(new.email);
  end if;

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

-- Kontrol (forventet: true / true / true)
select
  position('pending_invitations' in pg_get_functiondef('public.handle_new_user()'::regprocedure)) > 0 as p58_invitation,
  position('split_part' in pg_get_functiondef('public.handle_new_user()'::regprocedure)) = 0 as p56_signup_uden_mail,
  position('car_model_id' in pg_get_functiondef('public.handle_new_user()'::regprocedure)) > 0 as bil_fra_signup;
