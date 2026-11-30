-- P51: maaling af DB-tid foer/efter Realtime/analytics-aendringen.
-- Koeres i Zeekr-Studio (SQL Editor). Kun laesning, bortset fra nulstillingen i trin 1.

-- ============================================================
-- TRIN 1 - lige FOER k6 (koer alene):
-- ============================================================
-- select pg_stat_statements_reset();

-- ============================================================
-- TRIN 2 - lige EFTER k6: top 15 efter samlet tid + andel
-- ============================================================
select
  round((total_exec_time / 1000)::numeric, 1)                                   as samlet_s,
  round((100 * total_exec_time / sum(total_exec_time) over ())::numeric, 1)              as pct,
  calls                                                                        as kald,
  round(mean_exec_time::numeric, 2)                                            as snit_ms,
  r.rolname                                                                    as rolle,
  left(regexp_replace(query, '\s+', ' ', 'g'), 120)                            as forespoergsel
from pg_stat_statements s
left join pg_roles r on r.oid = s.userid
order by total_exec_time desc
limit 15;

-- ============================================================
-- TRIN 3 - samlet tid pr. rolle (hvem bruger databasen?)
-- ============================================================
select
  r.rolname                                                        as rolle,
  round((sum(total_exec_time) / 1000)::numeric, 1)                   as samlet_s,
  round((100 * sum(total_exec_time) / sum(sum(total_exec_time)) over ())::numeric, 1) as pct,
  sum(calls)                                                       as kald
from pg_stat_statements s
left join pg_roles r on r.oid = s.userid
group by r.rolname
order by 2 desc;

-- ============================================================
-- TRIN 4 - tilstand (foer og efter aendringen)
-- ============================================================
-- Replication slots: efter Realtime er slukket maa der ikke staa et slot,
-- der holder WAL tilbage (active = false + voksende retained = problem).
select slot_name, plugin, slot_type, active, temporary,
       pg_size_pretty(pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) as wal_holdt_tilbage
from pg_replication_slots;

-- Stoerrelse paa analytics-skemaet (Logflare-logs i samme Postgres)
select coalesce(pg_size_pretty(sum(pg_total_relation_size(c.oid))), '0') as analytics_stoerrelse,
       count(*) as tabeller
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = '_analytics' and c.relkind = 'r';

-- Tabeller i Realtime-publikationen
select schemaname, tablename from pg_publication_tables where pubname = 'supabase_realtime';
