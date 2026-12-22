#!/usr/bin/env bash
# ארגז חול: מסד נתונים מקומי עם חיקוי של תפקידי סופבייס. בודק קובץ הקמה והרשאות בלי לגעת בשרת.
# שימוש: sql_sandbox.sh קובץ.sql [בדיקה.sql ...]
set -e
B=$(ls -d /usr/lib/postgresql/*/bin | tail -1); D=$(mktemp -d); P=${PGPORT_TEST:-5599}; chmod 777 "$D"
run() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$1"; else bash -c "$1"; fi; }
run "$B/initdb -D $D/db -U postgres -A trust >/dev/null && $B/pg_ctl -D $D/db -o '-p $P -k $D' -w start >/dev/null"
trap 'run "$B/pg_ctl -D $D/db -m immediate stop >/dev/null"; rm -rf "$D"' EXIT
Q="$B/psql -h $D -p $P -U postgres -v ON_ERROR_STOP=1 -q"
$Q <<'S'
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create table auth.users (id uuid primary key); grant usage on schema auth to anon, authenticated; grant usage on schema public to anon, authenticated;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
-- כמו בסופבייס: טבלה ופונקציה חדשות נפתחות לכולם, אלא אם סוגרים
alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant execute on functions to anon, authenticated;
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b');
S
for f in "$@"; do echo "== $f"; $Q -f "$f"; done
echo "עבר"
