-- PostgreSQL health check – read-only sample audit script
-- Author: Geylani K.  |  Safe to run: SELECT-only, changes nothing.
-- Usage: psql "$DATABASE_URL" -f postgres_health_check.sql > report.txt

\echo '== 1. Database size and version =='
SELECT current_database() AS db, version(), pg_size_pretty(pg_database_size(current_database())) AS size;

\echo '== 2. Largest tables (data + indexes) =='
SELECT schemaname || '.' || relname AS table_name,
       pg_size_pretty(pg_total_relation_size(relid)) AS total_size,
       n_live_tup AS est_rows
FROM pg_stat_user_tables
ORDER BY pg_total_relation_size(relid) DESC
LIMIT 15;

\echo '== 3. Tables without a primary key =='
SELECT n.nspname AS schema, c.relname AS table_name
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE c.relkind = 'r'
  AND n.nspname NOT IN ('pg_catalog', 'information_schema')
  AND NOT EXISTS (SELECT 1 FROM pg_constraint p WHERE p.conrelid = c.oid AND p.contype = 'p');

\echo '== 4. Foreign keys without a supporting index (slow joins / deletes) =='
SELECT c.conrelid::regclass AS table_name, a.attname AS column_name, c.conname AS fk_name
FROM pg_constraint c
JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
WHERE c.contype = 'f'
  AND NOT EXISTS (
    SELECT 1 FROM pg_index i
    WHERE i.indrelid = c.conrelid AND i.indkey[0] = c.conkey[1]
  );

\echo '== 5. Unused indexes (never scanned since stats reset) =='
SELECT schemaname || '.' || relname AS table_name, indexrelname AS index_name,
       pg_size_pretty(pg_relation_size(indexrelid)) AS index_size, idx_scan
FROM pg_stat_user_indexes
WHERE idx_scan = 0
ORDER BY pg_relation_size(indexrelid) DESC
LIMIT 20;

\echo '== 6. Tables read mostly by sequential scans (index candidates) =='
SELECT schemaname || '.' || relname AS table_name, seq_scan, idx_scan, n_live_tup
FROM pg_stat_user_tables
WHERE n_live_tup > 10000 AND seq_scan > COALESCE(idx_scan, 0)
ORDER BY seq_scan DESC
LIMIT 15;

\echo '== 7. Dead tuples / vacuum status =='
SELECT schemaname || '.' || relname AS table_name, n_live_tup, n_dead_tup,
       ROUND(100.0 * n_dead_tup / NULLIF(n_live_tup + n_dead_tup, 0), 1) AS dead_pct,
       last_autovacuum, last_autoanalyze
FROM pg_stat_user_tables
WHERE n_dead_tup > 1000
ORDER BY n_dead_tup DESC
LIMIT 15;

\echo '== 8. Duplicate indexes (same table, same columns) =='
SELECT indrelid::regclass AS table_name, array_agg(indexrelid::regclass) AS duplicate_indexes
FROM pg_index
GROUP BY indrelid, indkey
HAVING COUNT(*) > 1;

\echo '== 9. Slowest queries (needs pg_stat_statements; skipped if missing) =='
SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_stat_statements') AS pg_stat_statements_enabled;
-- If enabled, run:
-- SELECT calls, ROUND(mean_exec_time::numeric, 1) AS avg_ms, LEFT(query, 120) AS query
-- FROM pg_stat_statements ORDER BY mean_exec_time DESC LIMIT 10;

\echo '== 10. Roles with superuser or login rights =='
SELECT rolname, rolsuper, rolcanlogin, rolcreaterole, rolcreatedb
FROM pg_roles
WHERE rolname NOT LIKE 'pg\_%'
ORDER BY rolsuper DESC, rolname;

\echo '== 11. Tables with row level security off (relevant for Supabase / multi-tenant) =='
SELECT n.nspname AS schema, c.relname AS table_name, c.relrowsecurity AS rls_enabled
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE c.relkind = 'r' AND n.nspname = 'public' AND NOT c.relrowsecurity;

\echo '== 12. Long-running or idle-in-transaction sessions =='
SELECT pid, usename, state, now() - xact_start AS xact_age, LEFT(query, 80) AS query
FROM pg_stat_activity
WHERE state <> 'idle' AND xact_start < now() - interval '5 minutes'
ORDER BY xact_start;
