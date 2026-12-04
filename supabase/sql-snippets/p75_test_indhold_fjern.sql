-- P75 live-test: fjern test-blokeringen igen. Forventet: 0 | true
delete from public.user_blocks b
 using auth.users p
 where p.id = b.blocked_id
   and lower(p.email) = 'pestell.mathiasen+p75@gmail.com';

select
  (select count(*) from public.user_blocks b join auth.users p on p.id = b.blocked_id
    where lower(p.email) = 'pestell.mathiasen+p75@gmail.com') as blokeringer,
  (select public.p75_kan_slettes(u.id) from auth.users u
    where lower(u.email) = 'pestell.mathiasen+p75@gmail.com') as kan_slettes;
