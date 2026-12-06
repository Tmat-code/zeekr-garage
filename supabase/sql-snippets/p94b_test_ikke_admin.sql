-- P94b live-test: en IKKE-admin (Testbruger) prøver at koble, fjerne og søge.
-- Kører som rollen "authenticated" med Testbrugers id - præcis som appen gør.
-- Alt sker i en transaktion, der rulles tilbage: intet gemmes.
-- Forventet: 3 linjer "afvist: P94: kun admin" + direkte_insert "afvist: permission denied ..."
begin;
select set_config('request.jwt.claims',
  json_build_object('sub', (select id::text from auth.users where email = 'pestell.mathiasen+zeekr@gmail.com'),
                    'role', 'authenticated')::text, true);
set local role authenticated;

create temp table if not exists p94b_res (test text, resultat text) on commit drop;
grant all on p94b_res to authenticated;

do $$
declare
  v_ota uuid := (select su.id from public.software_updates su
                   join public.software_update_models sum on sum.update_id = su.id
                   join public.models m on m.id = sum.model_id
                  where su.version = 'OS 3.0.3' and m.slug = 'zeekr-7gt');
  v_issue uuid := 'f7fede4a-b0c9-47b4-8f20-fd7cefb74d4c';
begin
  begin perform public.ota_kobling_saet(v_ota, v_issue, 7);
        insert into p94b_res values ('koble', 'IKKE AFVIST - FEJL');
  exception when others then insert into p94b_res values ('koble', 'afvist: ' || sqlerrm); end;
  begin perform public.ota_kobling_fjern(gen_random_uuid());
        insert into p94b_res values ('fjerne', 'IKKE AFVIST - FEJL');
  exception when others then insert into p94b_res values ('fjerne', 'afvist: ' || sqlerrm); end;
  begin perform * from public.ota_kobling_soeg(v_ota, '');
        insert into p94b_res values ('soege', 'IKKE AFVIST - FEJL');
  exception when others then insert into p94b_res values ('soege', 'afvist: ' || sqlerrm); end;
  begin insert into public.issue_ota_naevnt (issue_id, update_id, linje_nr, linje_tekst)
        values (v_issue, v_ota, 7, 'test');
        insert into p94b_res values ('direkte_insert', 'IKKE AFVIST - FEJL');
  exception when others then insert into p94b_res values ('direkte_insert', 'afvist: ' || sqlerrm); end;
end $$;

select auth.uid() is not null as som_testbruger, * from p94b_res;
rollback;
