-- P92 punkt 5: kontrol EFTER p92p5_efter_opdatering.sql
-- Forventet: 15.14 | 2.40 | 0.20.4 | 1.6.2
select split_part(version(), ' ', 2) as postgres,
       (select datcollversion from pg_database where datname = 'postgres') as sortering,
       (select extversion from pg_extension where extname = 'pg_net') as pg_net,
       (select extversion from pg_extension where extname = 'pg_graphql') as pg_graphql;
