-- P94b (6-12-2026): kobl en linje i en OTA-note til de meldte fejl, den handler om.
--
-- Valgt af Torben 6-12 ("den nemme løsning", lærredet "P94 - OTA-match"):
--  - Torben kobler SELV: i Værkstedet -> OTA vælger han for hver note-linje de
--    åbne fejl, linjen handler om. Ingen gætte-maskine.
--  - Koblingen giver et offentligt mærke på meldingen, inde i P63-svar-boksen:
--    "Zeekr siger, at OS 3.0.3 retter denne fejl - er den rettet hos dig?" +
--    note-linjen. Ejerne svarer med P63's knapper (issue_ota_svar - urørt).
--  - LÅST: P94 ændrer ALDRIG status på en melding (issues røres ikke).
--  - Ingen klokke, ingen mail, ingen push.
--
-- Tabellen: én række pr. melding + OTA (unik), med note-linjens nummer og en
-- kopi af linjens tekst (så mærket kan vises, selv om noten senere rettes).
-- Alle kan læse (mærket er offentligt). Skrivning KUN via RPC'erne nedenfor,
-- og kun for admin/superadmin (Torben 6-12: ikke moderatorer). Audit (P32
-- zz_audit). Kan fjernes igen.
-- Slettes OTA'en eller meldingen, forsvinder koblingen med (cascade).
--
-- Idempotent: kan køres flere gange. Tilbagerulning: p94b_rul_tilbage.sql.

-- ===========================================================================
-- 1) Note-linjerne i en OTA (samme opdeling som appen: én linje = ét punkt,
--    trimmet, tomme linjer springes over).
-- ===========================================================================
create or replace function public.ota_note_linjer(p_changelog text)
returns text[]
language sql
immutable
set search_path = public
as $$
  select coalesce(array_agg(t.l order by t.n), '{}')
    from (select regexp_replace(x.l, '^\s+|\s+$', '', 'g') as l, x.n
            from regexp_split_to_table(coalesce(p_changelog, ''), E'\n')
                 with ordinality as x(l, n)) t
   where t.l <> '';
$$;

-- ===========================================================================
-- 2) Tabellen
-- ===========================================================================
create table if not exists public.issue_ota_naevnt (
  id          uuid primary key default gen_random_uuid(),
  issue_id    uuid not null references public.issues(id) on delete cascade,
  update_id   uuid not null references public.software_updates(id) on delete cascade,
  linje_nr    int  not null check (linje_nr between 1 and 500),
  linje_tekst text not null check (length(linje_tekst) between 1 and 2000),
  koblet_af   uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  unique (issue_id, update_id)
);
create index if not exists issue_ota_naevnt_issue_idx on public.issue_ota_naevnt(issue_id);
create index if not exists issue_ota_naevnt_update_idx on public.issue_ota_naevnt(update_id);

alter table public.issue_ota_naevnt enable row level security;

-- Mærket er offentligt: alle (også anonyme) må læse. Ingen skrive-policies.
drop policy if exists issue_ota_naevnt_laes on public.issue_ota_naevnt;
create policy issue_ota_naevnt_laes on public.issue_ota_naevnt
  for select to anon, authenticated using (true);

revoke all on public.issue_ota_naevnt from anon, authenticated;
grant select on public.issue_ota_naevnt to anon, authenticated;

-- Audit (P32): moderator-handlinger logges i admin_audit.
drop trigger if exists zz_audit on public.issue_ota_naevnt;
create trigger zz_audit after insert or update or delete on public.issue_ota_naevnt
  for each row execute function public.audit_capture();

-- ===========================================================================
-- 3) Kobl (eller flyt til en anden linje i samme OTA)
-- ===========================================================================
create or replace function public.ota_kobling_saet(
  p_update_id uuid,
  p_issue_id  uuid,
  p_linje_nr  int
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_linjer text[];
  v_id     uuid;
begin
  if not public.er_admin() then raise exception 'P94: kun admin'; end if;

  select public.ota_note_linjer(changelog) into v_linjer
    from public.software_updates where id = p_update_id;
  if v_linjer is null then raise exception 'P94: ota findes ikke'; end if;
  if p_linje_nr is null or p_linje_nr < 1 or p_linje_nr > coalesce(array_length(v_linjer, 1), 0) then
    raise exception 'P94: linjen findes ikke';
  end if;

  -- Kun åbne fejl (som P63), ikke sammenlagte dubletter, på en af OTA'ens modeller.
  if not exists (
    select 1
      from public.issues i
     where i.id = p_issue_id
       and i.type = 'fejl'
       and i.status::text in ('ny', 'bekraeftet', 'sendt_til_zeekr')
       and i.sammenlagt_i is null
       and exists (select 1
                     from public.issue_models im
                     join public.software_update_models sum
                       on sum.model_id = im.model_id and sum.update_id = p_update_id
                    where im.issue_id = i.id)
  ) then
    raise exception 'P94: melding kan ikke kobles';
  end if;

  insert into public.issue_ota_naevnt (issue_id, update_id, linje_nr, linje_tekst, koblet_af)
  values (p_issue_id, p_update_id, p_linje_nr, v_linjer[p_linje_nr], auth.uid())
  on conflict (issue_id, update_id)
  do update set linje_nr = excluded.linje_nr,
                linje_tekst = excluded.linje_tekst,
                koblet_af = excluded.koblet_af,
                created_at = now()
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.ota_kobling_saet(uuid, uuid, int) from public, anon;
grant execute on function public.ota_kobling_saet(uuid, uuid, int) to authenticated;

-- ===========================================================================
-- 4) Fjern en kobling
-- ===========================================================================
create or replace function public.ota_kobling_fjern(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.er_admin() then raise exception 'P94: kun admin'; end if;
  delete from public.issue_ota_naevnt where id = p_id;
end;
$$;

revoke all on function public.ota_kobling_fjern(uuid) from public, anon;
grant execute on function public.ota_kobling_fjern(uuid) to authenticated;

-- ===========================================================================
-- 5) Søg i åbne fejl på OTA'ens modeller (Værkstedet). Tom søgning = de mest
--    bekræftede. Søger i titel, beskrivelse og de oversatte titler (U3b), så
--    svenske/engelske meldinger også kan findes med danske ord og omvendt.
-- ===========================================================================
create or replace function public.ota_kobling_soeg(p_update_id uuid, p_soeg text)
returns table (
  issue_id     uuid,
  titel        text,
  status       text,
  mig_med      int,
  modeller     text,
  koblet_linje int
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_q text := nullif(btrim(coalesce(p_soeg, '')), '');
begin
  if not public.er_admin() then raise exception 'P94: kun admin'; end if;
  if v_q is not null then
    v_q := '%' || replace(replace(replace(left(v_q, 80), '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;
  return query
  select i.id,
         i.title,
         i.status::text,
         ((select count(*) from public.confirmations c where c.issue_id = i.id)
           + coalesce(i.legacy_stemmer, 0))::int,
         (select string_agg(replace(m.name, 'Zeekr ', ''), ', ' order by m.display_order)
            from public.issue_models im2 join public.models m on m.id = im2.model_id
           where im2.issue_id = i.id),
         (select n.linje_nr from public.issue_ota_naevnt n
           where n.issue_id = i.id and n.update_id = p_update_id)
    from public.issues i
   where i.type = 'fejl'
     and i.status::text in ('ny', 'bekraeftet', 'sendt_til_zeekr')
     and i.sammenlagt_i is null
     and exists (select 1
                   from public.issue_models im
                   join public.software_update_models sum
                     on sum.model_id = im.model_id and sum.update_id = p_update_id
                  where im.issue_id = i.id)
     and (v_q is null
          or i.title ilike v_q
          or i.description ilike v_q
          or exists (select 1 from public.issue_titel_oversaettelser t
                      where t.issue_id = i.id and t.titel ilike v_q))
   order by 4 desc, i.created_at desc
   limit 25;
end;
$$;

revoke all on function public.ota_kobling_soeg(uuid, text) from public, anon;
grant execute on function public.ota_kobling_soeg(uuid, text) to authenticated;
