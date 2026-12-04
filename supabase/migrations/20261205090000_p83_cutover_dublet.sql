-- P83: P43-SPÆRREN LØFTER SIG SELV VED CUTOVER (5-12-2026).
--
-- Hvorfor: bugherrer.dk lukker 31-12-2026, og den natlige sync bugherrer -> garage kører
-- sidste gang 31-12 ca. 03.17 (dato-port i n8n). Indtil da må en importeret
-- bugherrer-melding ikke være dubletten i "Læg sammen" (synken ville overskrive den).
-- Efter sidste sync er spærren unødvendig, og den skal forsvinde AF SIG SELV - uden at
-- nogen skal køre en migration nytårsnat.
--
-- Hvad: feedback_saml_dublet er uændret fra P43 (20261128140000) bortset fra ÉN linje:
-- tjekket på legacy_bugherrer_id gælder kun, mens now() < 1-1-2027 00.00 dansk tid.
-- Fortryd, rapport, sync og alt andet er urørt. Koden (components/admin/
-- ModereringsTabel.tsx + lib/cutover.ts) løfter samme spærre i UI'et på samme tidspunkt.
--
-- Idempotent: create or replace. Kontrol: supabase/sql-snippets/p83_kontrol.sql.
-- Tilbagerulning: supabase/sql-snippets/p83_rul_tilbage.sql (= P43-versionen).

create or replace function public.feedback_saml_dublet(p_dublet uuid, p_original uuid)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  d public.issues%rowtype;
  o public.issues%rowtype;
  v_droppede jsonb;
  v_stemmer  jsonb;
  v_komm     jsonb;
  v_bill     jsonb;
  v_mod      jsonb;
  v_max      int;
  v_id       bigint;
begin
  if not public.er_moderator() then
    raise exception 'Kun moderatorer kan laegge meldinger sammen.';
  end if;
  if p_dublet is null or p_original is null then
    raise exception 'Meldingen findes ikke.';
  end if;
  if p_dublet = p_original then
    raise exception 'En melding kan ikke laegges sammen med sig selv.';
  end if;

  -- Lås begge rækker i fast orden (undgår deadlock ved to samtidige).
  perform 1 from public.issues where id in (p_dublet, p_original) order by id for update;
  select * into d from public.issues where id = p_dublet;
  select * into o from public.issues where id = p_original;
  if d.id is null or o.id is null then
    raise exception 'Meldingen findes ikke.';
  end if;
  -- P83: spærren gælder kun før cutover. Sidste natlige sync kører 31-12-2026 ca. 03.17;
  -- fra 1-1-2027 00.00 dansk tid overskriver synken ikke længere noget, så en importeret
  -- melding må nu også være dubletten. Løfter sig selv - ingen migration på dagen.
  if d.legacy_bugherrer_id is not null
     and now() < timestamptz '2027-01-01 00:00:00 Europe/Copenhagen' then
    raise exception 'En importeret bugherrer-melding kan ikke vaere dubletten (foer cutover).';
  end if;
  if d.sammenlagt_i is not null then
    raise exception 'Dubletten er allerede lagt sammen.';
  end if;
  if o.sammenlagt_i is not null then
    raise exception 'Originalen er selv lagt sammen med en anden melding.';
  end if;
  if exists (select 1 from public.issues x where x.sammenlagt_i = d.id) then
    raise exception 'Dubletten har selv faaet meldinger lagt ind - fortryd dem foerst.';
  end if;
  if d.type is distinct from o.type then
    raise exception 'En fejl og et oenske kan ikke laegges sammen.';
  end if;

  perform set_config('p43.rpc', '1', true);

  -- a) Stemmer: drop dem originalen allerede har fra samme bil (eller, for
  --    rækker uden bil, samme bruger + model). Snapshot gemmes til fortryd.
  with drop_raekker as (
    delete from public.confirmations c
    where c.issue_id = d.id
      and exists (
        select 1 from public.confirmations x
        where x.issue_id = o.id
          and (
            (c.car_id is not null and x.car_id = c.car_id)
            or ((c.car_id is null or x.car_id is null)
                and x.user_id = c.user_id and x.model_id = c.model_id)
          )
      )
    returning to_jsonb(c.*) as r
  )
  select coalesce(jsonb_agg(r), '[]'::jsonb) into v_droppede from drop_raekker;

  with flyt as (
    update public.confirmations set issue_id = o.id
    where issue_id = d.id
    returning id
  )
  select coalesce(jsonb_agg(id), '[]'::jsonb) into v_stemmer from flyt;

  -- b) Kommentarer.
  with flyt as (
    update public.comments set issue_id = o.id
    where issue_id = d.id
    returning id
  )
  select coalesce(jsonb_agg(id), '[]'::jsonb) into v_komm from flyt;

  -- c) Billeder - efter originalens egne.
  select coalesce(max(display_order), -1) into v_max from public.issue_images where issue_id = o.id;
  with gamle as (
    select id, display_order from public.issue_images where issue_id = d.id
  ), flyt as (
    update public.issue_images b
    set issue_id = o.id, display_order = v_max + 1 + g.display_order
    from gamle g
    where b.id = g.id
    returning b.id, g.display_order
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'order', display_order)), '[]'::jsonb)
  into v_bill from flyt;

  -- d) Modeller originalen manglede.
  with ny as (
    insert into public.issue_models (issue_id, model_id)
    select o.id, im.model_id from public.issue_models im where im.issue_id = d.id
    on conflict do nothing
    returning model_id
  )
  select coalesce(jsonb_agg(model_id), '[]'::jsonb) into v_mod from ny;

  -- e) Skjul dubletten.
  update public.issues set sammenlagt_i = o.id where id = d.id;

  insert into public.issue_sammenlaegninger (dublet_id, original_id, aktoer, flyttet)
  values (
    d.id, o.id, auth.uid(),
    jsonb_build_object(
      'stemmer', v_stemmer,
      'droppede_stemmer', v_droppede,
      'kommentarer', v_komm,
      'billeder', v_bill,
      'modeller', v_mod
    )
  )
  returning id into v_id;

  perform set_config('p43.rpc', '', true);
  return v_id;
end;
$$;

revoke all on function public.feedback_saml_dublet(uuid, uuid) from public, anon;
grant execute on function public.feedback_saml_dublet(uuid, uuid) to authenticated;
