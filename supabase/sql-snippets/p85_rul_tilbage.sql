-- P85 tilbagerulning - KUN efter appen er rullet tilbage i Coolify (til bc7db03).
-- Fjerner triggerne (ingen nye melding-beskeder) og slå-fra-tabellen.
-- Allerede sendte klokke-beskeder bliver liggende (vises med den danske tekst).
drop trigger if exists comments_p85_notify on public.comments;
drop trigger if exists comments_p85_loesning on public.comments;
drop trigger if exists issues_p85_status on public.issues;
drop trigger if exists p85_ryd_ved_sletning on auth.users;
drop function if exists public.p85_kommentar_notify();
drop function if exists public.p85_loesning_notify();
drop function if exists public.p85_status_notify();
drop function if exists public.p85_ryd_ved_sletning();
drop function if exists public.p85_saet_slaaet_fra(text, uuid, boolean);
drop function if exists public.p85_notif_status(text, uuid);
drop function if exists public.p85_melding_foelgere(uuid, boolean);
drop function if exists public.p85_er_slettet(uuid);
drop function if exists public.p85_status_navn(text);
drop function if exists public.p85_status_rang(text);
drop table if exists public.melding_slaaet_fra;
