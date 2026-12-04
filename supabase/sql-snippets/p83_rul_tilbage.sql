-- P83 tilbagerulning: feedback_saml_dublet tilbage til P43-versionen (spærren gælder altid).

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
  if d.legacy_bugherrer_id is not null then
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
