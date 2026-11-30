-- P54b (30-11-2026): en slettet konto kan ikke skrive noget som helst.
--
-- Fund i P54's live-test: "Forlad garagen" sletter alle sessioner, så GoTrue
-- afviser kontoen med det samme. Men et allerede udstedt access-token (JWT)
-- er gyldigt til det udløber (højst ca. en time), og PostgREST tjekker kun
-- tokenets signatur - ikke om sessionen findes. Indhold (tråde, svar,
-- kommentarer, meldinger, stemmer, beskeder) var allerede spærret af
-- skrive-spærren, men kontoen kunne stadig rette sin EGEN profil (navn,
-- avatar, sprog) og VIN/noter. Set live: navnet kunne sættes igen.
--
-- Løsning: RESTRICTIVE policies (lægges OVEN PÅ de eksisterende regler, som
-- ikke røres): skriver den indloggede bruger fra en slettet konto
-- (anonym-<uuid>@slettet.invalid), afvises det - på alle bruger-tabeller og
-- i storage. Gælder kun den slettede konto selv; alle andre (også staben)
-- er uberørt, og offentlig læsning er uændret.
--
-- Idempotent: kan køres flere gange.

-- ===========================================================================
-- 1) Er den indloggede bruger en slettet konto?
-- ===========================================================================
create or replace function public.er_slettet_konto()
returns boolean
language sql
security definer
stable
set search_path = public, auth
as $$
  select exists (
    select 1 from auth.users
     where id = auth.uid()
       and email like 'anonym-%@slettet.invalid'
  );
$$;

revoke all on function public.er_slettet_konto() from public, anon;
grant execute on function public.er_slettet_konto() to authenticated;

-- ===========================================================================
-- 2) Skrive-værn på bruger-tabellerne (insert/update/delete).
-- ===========================================================================
do $$
declare
  t   text;
  cmd text;
begin
  foreach t in array array[
    'profiles', 'cars', 'car_private', 'confirmations',
    'issues', 'issue_models', 'issue_images', 'comments',
    'forum_threads', 'forum_posts', 'forum_post_images', 'forum_reports',
    'traad_foelgere', 'notifications',
    'conversations', 'conversation_participants', 'messages', 'message_images',
    'message_reports', 'user_blocks',
    'event_signups'
  ]
  loop
    if to_regclass('public.' || t) is null then
      continue;
    end if;
    foreach cmd in array array['insert', 'update', 'delete']
    loop
      execute format('drop policy if exists p54b_ikke_slettet_%s on public.%I', cmd, t);
      if cmd = 'insert' then
        execute format(
          'create policy p54b_ikke_slettet_insert on public.%I as restrictive '
          || 'for insert to authenticated with check (not public.er_slettet_konto())', t);
      elsif cmd = 'update' then
        execute format(
          'create policy p54b_ikke_slettet_update on public.%I as restrictive '
          || 'for update to authenticated using (not public.er_slettet_konto()) '
          || 'with check (not public.er_slettet_konto())', t);
      else
        execute format(
          'create policy p54b_ikke_slettet_delete on public.%I as restrictive '
          || 'for delete to authenticated using (not public.er_slettet_konto())', t);
      end if;
    end loop;
  end loop;
end $$;

-- ===========================================================================
-- 3) Storage: ingen nye filer (avatar, forum-, meld- og besked-billeder).
-- ===========================================================================
drop policy if exists p54b_ikke_slettet_insert on storage.objects;
create policy p54b_ikke_slettet_insert on storage.objects as restrictive
  for insert to authenticated with check (not public.er_slettet_konto());

-- ===========================================================================
-- Kontrol (skal give: true | 63 | 1)
-- ===========================================================================
select
  has_function_privilege('authenticated', 'public.er_slettet_konto()', 'execute') as funktion_ok,
  (select count(*) from pg_policies
    where schemaname = 'public' and policyname like 'p54b_ikke_slettet_%') as vaern_tabeller,
  (select count(*) from pg_policies
    where schemaname = 'storage' and policyname = 'p54b_ikke_slettet_insert') as vaern_storage;
