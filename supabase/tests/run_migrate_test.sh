#!/bin/bash
# starts the test-double bridge on a fresh migrated database, runs the migration tests, stops the bridge.
cd "$(dirname "$0")"
export PGHOST=127.0.0.1 PGPORT=${PGPORT:-54329} PGUSER=postgres
DB=kt_mig
psql -q -c "drop database if exists $DB" -c "create database $DB" >/dev/null 2>&1
psql -q -d $DB -v ON_ERROR_STOP=1 -f stub_supabase.sql >/dev/null
for f in ../migrations/*.sql; do psql -q -d $DB -v ON_ERROR_STOP=1 -f "$f" >/dev/null 2>&1; done
python3 pg_bridge.py $DB 54400 $PGPORT >/tmp/bridge.log 2>&1 & BP=$!
sleep 1
BRIDGE=http://127.0.0.1:54400 timeout 240 node migrate_test.mjs; RC=$?
kill $BP 2>/dev/null
psql -q -c "drop database if exists $DB" >/dev/null 2>&1
exit $RC
