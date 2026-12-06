-- P93b tilbagerulning - KUN hvis appen først er rullet tilbage i Coolify (til commit før P93b).
-- Fjerner push-tabellen, de to RPC'er og ryd-triggeren. Ingen andre data røres.
drop trigger if exists p93_push_ryd_slettet on public.profiles;
drop function if exists public.p93_push_ryd_slettet();
drop function if exists public.push_gem_abonnement(text, text, text, text, text);
drop function if exists public.push_slet_abonnement(text);
drop table if exists public.push_abonnementer;
-- Kontrol: forventet false
select to_regclass('public.push_abonnementer') is not null as tabel_findes;
