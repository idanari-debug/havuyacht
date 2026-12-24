-- גיבוי אוטומטי של נתוני Havuyacht בלבד. מריצים אחרי group.sql, spotify.sql ו־push.sql. אפשר להריץ שוב: קוד הגיבוי לא מתחלף.
-- כל לילה: צילום של הטבלאות, מוצפן בקוד גיבוי, עם פענוח לבדיקה לפני שהוא נשמר. נשמרים 14 ימים אחרונים ועוד 8 ימי ראשון.
-- הקוד נוצר כאן, מוצג פעם אחת בסוף ההרצה, ולא נכתב בשום קובץ. האפליקציה אף פעם לא מקבלת אותו.
-- לא בצילום: מפתחות ההתראות, הטלפונים הרשומים להתראות והחיבורים לספוטיפיי ולגוגל. התמונות עצמן בגוגל, וכאן רק הרשימה שלהן. אחרי שחזור מלא מפעילים אותם מחדש.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create table if not exists havuyacht.backups (n bigint generated always as identity primary key, day date not null, kind text not null default 'night' check (kind in ('night', 'before')), data text not null, docs int not null, sum text not null, at timestamptz not null default now());
create table if not exists havuyacht.backup_key (one boolean primary key default true check (one), code text not null);
create unique index if not exists backups_day on havuyacht.backups (day) where kind = 'night';
alter table havuyacht.backups enable row level security; alter table havuyacht.backup_key enable row level security;
revoke all on havuyacht.backups, havuyacht.backup_key from public, anon, authenticated;
insert into havuyacht.backup_key (code) select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', get_byte(q.x, i) % 31 + 1, 1), '' order by i) from (select extensions.gen_random_bytes(28) x) q, generate_series(0, 27) i on conflict do nothing;

-- הצילום עצמו. טבלה שעוד לא קיימת פשוט לא נכנסת
create or replace function havuyacht.snap() returns jsonb language plpgsql set search_path = '' as $$ declare o jsonb := '{}'; t text; r jsonb; begin
  foreach t in array array['groups', 'members', 'devices', 'docs', 'history', 'merges', 'rates', 'spotify', 'spotify_songs', 'apple', 'apple_songs', 'photos', 'photos_days', 'photos_files'] loop
    if to_regclass('havuyacht.' || t) is null then continue; end if;
    execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]'') from havuyacht.%I x', t) into r;
    if t = 'spotify' then select coalesce(jsonb_agg(v - array['refresh', 'access', 'access_until', 'new_member', 'new_client', 'state_hash', 'verifier', 'state_at', 'lock_until']), '[]') into r from jsonb_array_elements(r) v; end if;
    if t = 'photos' then select coalesce(jsonb_agg(v - array['secret', 'reader_key', 'refresh', 'access', 'access_until', 'view', 'view_until', 'state_hash', 'verifier', 'state_at']), '[]') into r from jsonb_array_elements(r) v; end if;
    if t = 'photos_files' then select coalesce(jsonb_agg(v - 'url'), '[]') into r from jsonb_array_elements(r) v; end if;
    o := o || jsonb_build_object(t, r);
  end loop; return jsonb_build_object('format', 'havuyacht-server-1', 'at', now(), 'tables', o); end $$;

create or replace function havuyacht.backup(kd text default 'night') returns void language plpgsql set search_path = '' as $$ declare s text := havuyacht.snap()::text; k text; e text; begin
  select x.code into k from havuyacht.backup_key x;
  e := extensions.armor(extensions.pgp_sym_encrypt(s, k, 'cipher-algo=aes256, compress-algo=1'));
  if extensions.pgp_sym_decrypt(extensions.dearmor(e), k) is distinct from s then raise exception 'הגיבוי לא נפתח בבדיקה'; end if;
  insert into havuyacht.backups as x (day, kind, data, docs, sum) values ((now() at time zone 'Asia/Jerusalem')::date, kd, e, jsonb_array_length(s::jsonb -> 'tables' -> 'docs'), encode(sha256(convert_to(e, 'UTF8')), 'hex')) on conflict (day) where kind = 'night' do update set data = excluded.data, docs = excluded.docs, sum = excluded.sum, at = now();
  delete from havuyacht.backups x where x.kind = 'night' and x.n not in (select y.n from havuyacht.backups y where y.kind = 'night' order by y.day desc limit 14) and x.n not in (select y.n from havuyacht.backups y where y.kind = 'night' and extract(dow from y.day) = 0 order by y.day desc limit 8);
  delete from havuyacht.backups x where x.kind = 'before' and x.n not in (select y.n from havuyacht.backups y where y.kind = 'before' order by y.n desc limit 5);
end $$;
-- מה שהשעון מריץ. נכשל? הודעה למנהל, והגיבויים הקודמים נשארים
create or replace function havuyacht.backup_step() returns void language plpgsql set search_path = '' as $$ begin
  perform havuyacht.backup();
exception when others then raise warning 'havuyacht backup: %', sqlerrm; perform havuyacht.tell(g.owner, 'must', 'הגיבוי הלילי לא הצליח', 'הגיבויים הקודמים שמורים. כדאי לבדוק', 'sys', null, 'backup') from havuyacht.groups g where g.owner is not null; end $$;

-- שחזור, רק מתוך השרת. how: missing מחזיר מה שחסר ולא נוגע בקיים. back מחזיר גם את תוכן הרשומות למה שהיה. שום רשומה לא נמחקת.
-- לפני כל שחזור נשמר צילום נפרד של המצב הנוכחי (before), והוא לא דורס אף גיבוי לילי. דוגמה:
-- select havuyacht.restore((select data from havuyacht.backups where day = '2027-01-01' and kind = 'night'), (select code from havuyacht.backup_key), 'missing');
create or replace function havuyacht.restore(d text, code text, how text default 'missing') returns jsonb language plpgsql set search_path = '' as $$
declare j jsonb; t text; r jsonb; c text; k int; o jsonb := '{}'; mg record; lost boolean := not exists (select 1 from havuyacht.devices); begin
  if how not in ('missing', 'back') then raise exception 'missing או back'; end if;
  j := extensions.pgp_sym_decrypt(extensions.dearmor(d), code)::jsonb;
  if j ->> 'format' is distinct from 'havuyacht-server-1' then raise exception 'זה לא גיבוי של Havuyacht'; end if;
  if exists (select 1 from havuyacht.docs) then perform havuyacht.backup('before'); end if;
  -- חשבונות שאוחדו אחרי הגיבוי: לא מחזירים את הכפול, ומה שהיה שלו שייך לחשבון שנשאר
  for mg in select x.info -> 'from' ->> 'id' f, x.info -> 'to' ->> 'id' o from havuyacht.merges x order by x.at loop
    j := jsonb_set(j, '{tables,members}', (select coalesce(jsonb_agg(v), '[]') from jsonb_array_elements(j -> 'tables' -> 'members') v where v ->> 'id' <> mg.f));
    j := jsonb_set(j, '{tables,docs}', (select coalesce(jsonb_agg(case when position(mg.f in v::text) > 0 then v || jsonb_build_object('member', case when v ->> 'member' = mg.f then mg.o else v ->> 'member' end, 'body', havuyacht.swap(v -> 'body', mg.f, mg.o)) else v end), '[]') from jsonb_array_elements(j -> 'tables' -> 'docs') v));
    if j -> 'tables' ? 'photos_files' then j := jsonb_set(j, '{tables,photos_files}', (select coalesce(jsonb_agg(case when v ->> 'member' = mg.f then v || jsonb_build_object('member', mg.o) else v end), '[]') from jsonb_array_elements(j -> 'tables' -> 'photos_files') v)); end if;
  end loop;
  foreach t in array array['groups', 'members', 'devices', 'docs', 'history', 'merges', 'rates', 'spotify', 'spotify_songs', 'apple', 'apple_songs', 'photos', 'photos_days', 'photos_files'] loop
    -- מכשירים חוזרים רק באובדן מלא. אחרת מכשיר שנותק בכוונה, כמו טלפון שאבד, היה מתחבר שוב
    if t = 'devices' and not lost then continue; end if;
    r := j -> 'tables' -> t; if t = 'devices' then select coalesce(jsonb_agg(v), '[]') into r from jsonb_array_elements(r) v where exists (select 1 from havuyacht.members m where m.id = (v ->> 'member')::uuid); end if; if r is null or jsonb_array_length(r) = 0 or to_regclass('havuyacht.' || t) is null then continue; end if;
    -- רק עמודות שקיימות היום וגם בגיבוי, כך שגיבוי ישן נכנס גם אחרי שהמבנה גדל. את המנהל קובעים אחרי שהחברים קיימים
    select string_agg(quote_ident(a.attname), ', ' order by a.attnum) into c from pg_catalog.pg_attribute a where a.attrelid = to_regclass('havuyacht.' || t) and a.attnum > 0 and not a.attisdropped and r -> 0 ? a.attname and not (t = 'groups' and a.attname = 'owner');
    execute format('insert into havuyacht.%1$I (%2$s) overriding system value select %2$s from jsonb_populate_recordset(null::havuyacht.%1$I, $1) on conflict do nothing', t, c) using r; get diagnostics k = row_count; o := o || jsonb_build_object(t, k);
    if t = 'members' then update havuyacht.groups g set owner = (v ->> 'owner')::uuid from jsonb_array_elements(j -> 'tables' -> 'groups') v where g.id = (v ->> 'id')::uuid and g.owner is null and exists (select 1 from havuyacht.members m where m.id = (v ->> 'owner')::uuid); end if;
    -- גיבוי מלפני הסיסמאות: המפתחות ישבו אצל החברים
    if t = 'members' then if lost then insert into havuyacht.devices (token_hash, member) select m.token_hash, m.id from havuyacht.members m where m.token_hash is not null and m.left_at is null on conflict do nothing; end if; update havuyacht.members m set token_hash = null where m.token_hash is not null; end if;
    if t = 'docs' and how = 'back' then
      insert into havuyacht.history (id, body) select x.id, x.body from havuyacht.docs x join jsonb_array_elements(r) v on x.id = (v ->> 'id')::uuid where x.body is distinct from v -> 'body';
      update havuyacht.docs x set body = v -> 'body', deleted_at = (v ->> 'deleted_at')::timestamptz, updated_at = now() from jsonb_array_elements(r) v where x.id = (v ->> 'id')::uuid and (x.body, x.deleted_at) is distinct from (v -> 'body', (v ->> 'deleted_at')::timestamptz); get diagnostics k = row_count; o := o || jsonb_build_object('changed', k);
    end if;
  end loop;
  perform setval(pg_catalog.pg_get_serial_sequence('havuyacht.history', 'n'), greatest((select coalesce(max(x.n), 0) from havuyacht.history x), 1));
  return o; end $$;
revoke all on all functions in schema havuyacht from public, anon, authenticated;

-- האפליקציה: רק מי שמנהל, ורק הצילום המוצפן. הקוד לא יוצא מכאן
create or replace function public.havuyacht_backup(t text) returns jsonb language plpgsql stable security definer set search_path = '' as $$ declare g uuid; begin
  select x.id into g from havuyacht.groups x where x.owner = (havuyacht.who(encode(sha256(convert_to(coalesce(t, ''), 'UTF8')), 'hex'))).id;
  if g is null then return '{"error": "רק מי שמנהל את החבורה", "status": 403}'; end if;
  return coalesce((select jsonb_build_object('at', x.at, 'day', x.day, 'docs', x.docs, 'sum', x.sum, 'data', x.data, 'count', (select count(*) from havuyacht.backups y where y.kind = 'night')) from havuyacht.backups x where x.kind = 'night' order by x.day desc limit 1), '{"count": 0}'); end $$;
revoke all on function public.havuyacht_backup(text) from public, authenticated; grant execute on function public.havuyacht_backup(text) to anon;

select havuyacht.backup();
do $$ begin if exists (select 1 from pg_extension where extname = 'pg_cron') then execute $q$select cron.schedule('havuyacht-backup', '17 1 * * *', 'select havuyacht.backup_step()')$q$; end if; end $$;
-- הקוד מוצג רק למי שמריץ את הקובץ. בלעדיו אי אפשר לפתוח עותק ששמור מחוץ לשרת
select code as "קוד הגיבוי, לשמור בסיסמאות באייפון" from havuyacht.backup_key;
