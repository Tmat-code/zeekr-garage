-- Zeekr Garage - rettelse til P75: læse-tilstand er ikke "indhold"
-- ---------------------------------------------------------------------------
-- Fejl (set 7-12-2026): P102 (ulæst) lagde en "alt læst"-række i
-- forum_laest_alt for alle eksisterende konti - også ubekræftede. P75's
-- indholds-tjek tæller alle tabeller med en bruger-kolonne, så alle
-- ubekræftede konti stod som "Slettes ikke automatisk (har indhold eller en
-- rolle)", og 7-dages-oprydningen (P75b) ryddede ingenting.
--
-- Rettelse: indstillings-/læsetabeller undtages fra tjekket, ligesom
-- profiles/cars/car_private/svar_mail_indstilling allerede var. Alt andet
-- (opslag, stemmer, notifikationer, filer osv.) tæller stadig.
-- Rækkerne i de undtagne tabeller forsvinder selv ved sletning (on delete cascade).
--
-- Idempotent: create or replace.

create or replace function public.p75_har_indhold(p_user_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  r         record;
  v_fund    boolean;
  v_undtag  oid[] := array_remove(array[
    to_regclass('public.profiles')::oid,
    to_regclass('public.cars')::oid,
    to_regclass('public.car_private')::oid,
    to_regclass('public.svar_mail_indstilling')::oid,
    -- Indstillinger/læse-tilstand, ikke indhold (P102 lagde en
    -- forum_laest_alt-række ind for ALLE konti, så alle så ud til at have indhold):
    to_regclass('public.forum_laest')::oid,
    to_regclass('public.forum_laest_alt')::oid,
    to_regclass('public.meddelelse_klaret')::oid,
    to_regclass('public.push_abonnementer')::oid,
    to_regclass('public.melding_slaaet_fra')::oid
  ], null);
begin
  for r in
    select c.conrelid::regclass as tabel,
           a.attname            as kolonne,
           c.confrelid          as maal
      from pg_constraint c
      join pg_class k      on k.oid = c.conrelid
      join pg_namespace n  on n.oid = k.relnamespace
      join pg_attribute a  on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
     where c.contype = 'f'
       and array_length(c.conkey, 1) = 1
       and n.nspname = 'public'
       and c.confrelid in ('public.profiles'::regclass, 'auth.users'::regclass, 'public.cars'::regclass)
       and not (c.conrelid = any (v_undtag))
  loop
    if r.maal = 'public.cars'::regclass then
      execute format(
        'select exists (select 1 from %s t join public.cars b on b.id = t.%I where b.owner_id = $1)',
        r.tabel, r.kolonne)
        into v_fund using p_user_id;
    else
      execute format('select exists (select 1 from %s where %I = $1)', r.tabel, r.kolonne)
        into v_fund using p_user_id;
    end if;
    if v_fund then
      return true;
    end if;
  end loop;

  -- Filer i storage (profilbillede, billeder, video) uden fremmednøgle.
  if exists (select 1 from storage.objects o where o.owner = p_user_id) then
    return true;
  end if;

  return false;
end;
$$;
revoke all on function public.p75_har_indhold(uuid) from public, anon, authenticated;
