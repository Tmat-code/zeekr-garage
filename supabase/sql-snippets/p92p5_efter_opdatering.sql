-- P92 punkt 5: efter skift fra Postgres 15.8 til 15.14 (6-12-2026) - KØRT af Torben 6-12 ca. 00.25-00.28.
-- Kør i Zeekr-Studio (192.168.1.18:8002) - ÉN LINJE AD GANGEN (Studio kører flere linjer i én transaktion).

-- 1) Byg alle indeks om (nyt billede = nyere sorteringsregel, glibc 2.39 -> 2.40). Skal køres alene.
REINDEX DATABASE postgres;

-- 2) Fortæl databasen at sorteringsreglen er opdateret.
ALTER DATABASE postgres REFRESH COLLATION VERSION;

-- 3) pg_net til den version, billedet har med (0.14.0 -> 0.20.4).
ALTER EXTENSION pg_net UPDATE;

-- 4) pg_graphql har ingen opdateringsvej 1.5.11 -> 1.6.2 (billedet har kun 1.6.2) -> fjern og opret igen.
--    Appen bruger ikke GraphQL; /graphql/v1 er desuden lukket af WAF-reglen (P92 punkt 2).
DROP EXTENSION pg_graphql;
CREATE EXTENSION pg_graphql SCHEMA graphql;
