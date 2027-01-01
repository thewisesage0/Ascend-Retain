#!/usr/bin/env bash
# Runs the access-rule tests against a throwaway local Postgres. Needs the Postgres 16 server binaries.
# Usage: bash tests/db/run.sh   (as root it runs Postgres as the "postgres" user)
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$HERE/../.." && pwd)"
BIN="${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)}"
DIR="${PGTEST_DIR:-/tmp/airas-pgtest}"; PORT="${PGTEST_PORT:-54329}"
if [ "$(id -u)" = 0 ]; then RUN=(su postgres -c); else RUN=(bash -c); fi
run() { "${RUN[@]}" "$1"; }
cleanup() { run "$BIN/pg_ctl -D $DIR stop -m immediate >/dev/null 2>&1 || true"; rm -rf "$DIR"; }
trap cleanup EXIT
rm -rf "$DIR"; mkdir -p "$DIR"; [ "$(id -u)" = 0 ] && chown postgres "$DIR"
run "$BIN/initdb -D $DIR/data -A trust -U postgres >/dev/null"
run "$BIN/pg_ctl -D $DIR/data -o '-p $PORT -k $DIR -c listen_addresses=' -l $DIR/log -w start >/dev/null"
cp "$HERE"/*.sql "$ROOT"/supabase/migrations/*.sql "$DIR"/ && chmod a+r "$DIR"/*.sql
P="$BIN/psql -h $DIR -p $PORT -U postgres -v ON_ERROR_STOP=1 -q -X"
run "$P -c 'create database airas' postgres"
run "$P -d airas -f $DIR/shim.sql"
run "$P -d airas -f $DIR/20260101000000_init.sql"
run "$P -d airas -f $DIR/tests.sql" 2>&1 | grep -v '^$' || { echo "DATABASE TESTS FAILED"; run "tail -5 $DIR/log"; exit 1; }
echo "DATABASE TESTS PASSED"
