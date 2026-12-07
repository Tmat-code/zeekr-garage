-- Kontrol efter "p75_ret_laest_er_ikke_indhold" (kør EFTER migrationen).
-- Viser alle ubekræftede konti: har_indhold skal nu være false for dem,
-- der aldrig har lavet noget, og kan_slettes true (medmindre de har en rolle).
select u.email,
       u.created_at::date                  as oprettet,
       u.last_sign_in_at is not null       as har_logget_ind,
       p.role,
       public.p75_har_indhold(u.id)        as har_indhold,
       public.p75_kan_slettes(u.id)        as kan_slettes
  from auth.users u
  join public.profiles p on p.id = u.id
 where u.email_confirmed_at is null
 order by u.created_at desc;
