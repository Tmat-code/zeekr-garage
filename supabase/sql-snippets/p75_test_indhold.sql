-- P75 live-test: giv test-kontoen "indhold" (en blokering fra Torbens konto),
-- så "Slet konto"-knappen skal forsvinde. Fjernes igen med p75_test_indhold_fjern.sql.
-- Forventet: 1 | false
insert into public.user_blocks (blocker_id, blocked_id)
select t.id, p.id
  from auth.users t, auth.users p
 where lower(t.email) = 't.mathiasen@outlook.com'
   and lower(p.email) = 'pestell.mathiasen+p75@gmail.com'
on conflict do nothing;

select
  (select count(*) from public.user_blocks b join auth.users p on p.id = b.blocked_id
    where lower(p.email) = 'pestell.mathiasen+p75@gmail.com') as blokeringer,
  (select public.p75_kan_slettes(u.id) from auth.users u
    where lower(u.email) = 'pestell.mathiasen+p75@gmail.com') as kan_slettes;
