-- P81 test af værnet - kør i Zeekr-Studio. Kun test-tråden røres (titlen sættes
-- straks tilbage); alt andet afvises af værnet.
-- Lader som om Testbruger opdaterer sin egen test-tråd "P81 test - slettes igen"
-- direkte via API'et (rollen authenticated).
-- Forventet 5 rækker: titel = ok | fastgjort = afvist | laast = afvist
--                    | slug = afvist | for_kort_titel = afvist

drop table if exists pg_temp.p81_resultat;
create temp table p81_resultat (test text, udfald text);
grant insert, select on p81_resultat to authenticated;

select set_config('request.jwt.claims',
         json_build_object('sub', id, 'role', 'authenticated')::text, false)
  from auth.users where email = 'pestell.mathiasen+zeekr@gmail.com';
set role authenticated;

do $$
declare
  v_id uuid;
  n int;
begin
  select id into v_id from public.forum_threads where title = 'P81 test - slettes igen';

  begin
    update public.forum_threads set title = 'P81 test - rettet' where id = v_id;
    get diagnostics n = row_count;
    insert into p81_resultat values ('titel', case when n = 1 then 'ok' else 'ingen raekke' end);
    update public.forum_threads set title = 'P81 test - slettes igen' where id = v_id;
  exception when others then
    insert into p81_resultat values ('titel', 'afvist: ' || sqlerrm);
  end;

  begin
    update public.forum_threads set is_pinned = true where id = v_id;
    insert into p81_resultat values ('fastgjort', 'IKKE afvist');
  exception when others then
    insert into p81_resultat values ('fastgjort', 'afvist');
  end;

  begin
    update public.forum_threads set is_locked = true where id = v_id;
    insert into p81_resultat values ('laast', 'IKKE afvist');
  exception when others then
    insert into p81_resultat values ('laast', 'afvist');
  end;

  begin
    update public.forum_threads set slug = 'kapret-adresse' where id = v_id;
    insert into p81_resultat values ('slug', 'IKKE afvist');
  exception when others then
    insert into p81_resultat values ('slug', 'afvist');
  end;

  begin
    update public.forum_threads set title = 'ab' where id = v_id;
    insert into p81_resultat values ('for_kort_titel', 'IKKE afvist');
  exception when others then
    insert into p81_resultat values ('for_kort_titel', 'afvist');
  end;
end $$;

reset role;
select set_config('request.jwt.claims', '', false);
select * from p81_resultat;
