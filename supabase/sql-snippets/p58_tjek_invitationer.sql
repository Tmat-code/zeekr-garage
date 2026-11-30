-- P58: TJEK (kun læsning - ændrer intet).
-- Viser ALLE ventende invitationer, og om der allerede findes en konto med mailen.
-- Kør i Zeekr-Studio (8002) -> SQL Editor. Ét samlet resultat.
--
-- status:
--   ubrugt - konto findes   = kontoen er oprettet, men fik ikke rollen (P58-fejlen)
--   venter - ingen konto    = personen har ikke oprettet en konto endnu (helt i orden)

select i.email                as inviteret_mail,
       i.role                 as inviteret_rolle,
       i.created_at           as inviteret,
       ip.display_name        as inviteret_af,
       case when u.id is null then 'venter - ingen konto'
            else 'ubrugt - konto findes' end as status,
       p.display_name         as kontoens_navn,
       p.role                 as kontoens_rolle_nu,
       u.created_at           as konto_oprettet,
       u.email_confirmed_at is not null as mail_bekraeftet
  from public.pending_invitations i
  left join auth.users u      on lower(u.email) = lower(i.email)
  left join public.profiles p  on p.id = u.id
  left join public.profiles ip on ip.id = i.invited_by
 order by status, i.created_at;
