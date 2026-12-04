-- P79 live-test: gør de to testkonti 3 dage gamle (kun testkonti).
-- +p79  = ubekræftet -> skal have ÉN påmindelse
-- +p79b = "bekræftet" (sat her) -> må IKKE få noget
-- Forventet: 2 | 1 (kun +p79 på listen)
update auth.users set created_at = now() - interval '3 days'
 where lower(email) in ('pestell.mathiasen+p79@gmail.com', 'pestell.mathiasen+p79b@gmail.com');
update auth.users set email_confirmed_at = now()
 where lower(email) = 'pestell.mathiasen+p79b@gmail.com' and email_confirmed_at is null;

select
  (select count(*) from auth.users
    where lower(email) like 'pestell.mathiasen+p79%' and created_at < now() - interval '2 days') as gamle,
  (select count(*) from public.p79_paamindelse_kandidater()
    where lower(email) like 'pestell.mathiasen+p79%')                                          as paa_listen;
