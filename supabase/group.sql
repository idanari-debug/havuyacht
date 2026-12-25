-- אפליקציה לכמה אנשים: קוד הזמנה ושם, בלי מייל. סכמה סגורה, ופונקציה אחת שבודקת כל בקשה.
-- המפתחות האישיים נשמרים רק כגיבוב. קוד ההזמנה נוצר בשרת ונמסר רק למי שמנהל. הוא לא נכתב כאן ולא במאגר.
create schema if not exists havuyacht;
revoke all on schema havuyacht from public, anon, authenticated;
create table if not exists havuyacht.groups (id uuid primary key default gen_random_uuid(), code_hash text not null unique, max_members int not null default 12, shared_edit boolean not null default false, created_at timestamptz not null default now());
create table if not exists havuyacht.members (id uuid primary key default gen_random_uuid(), grp uuid not null references havuyacht.groups on delete cascade, name text not null check (char_length(name) between 1 and 20), token_hash text not null unique, created_at timestamptz not null default now(), unique (grp, name));
create table if not exists havuyacht.docs (id uuid primary key, grp uuid not null references havuyacht.groups on delete cascade, member uuid not null references havuyacht.members on delete cascade, body jsonb not null check (length(body::text) < 100000), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz);
create index if not exists docs_grp on havuyacht.docs (grp, id);
create table if not exists havuyacht.history (n bigint generated always as identity primary key, id uuid not null, body jsonb not null, at timestamptz not null default now());
create index if not exists history_id on havuyacht.history (id, n desc);
create table if not exists havuyacht.fails (at timestamptz not null default now());
-- מי שמנהל את החבורה (מי שנרשם ראשון), מי שעזב, ובקשות לחזור לחשבון קיים מטלפון אחר
alter table havuyacht.groups add column if not exists owner uuid references havuyacht.members on delete set null;
-- counted: עזב, אבל נשאר בחישוב ההוצאות של "כולם"
alter table havuyacht.members add column if not exists left_at timestamptz, add column if not exists counted boolean not null default false;
-- ghost: רוח רפאים. נמצא באפליקציה ועוד לא בטוח מגיע: לא בכסף, לא בהצבעות ולא ברשימות, עד שמי שמנהל משנה (25.12.2026)
alter table havuyacht.members add column if not exists ghost boolean not null default false;
create table if not exists havuyacht.backs (id uuid primary key default gen_random_uuid(), member uuid not null references havuyacht.members on delete cascade, key_hash text not null unique, pin text not null, state text not null default 'wait' check (state in ('wait', 'no')), at timestamptz not null default now());
create index if not exists backs_member on havuyacht.backs (member);
update havuyacht.groups g set owner = (select m.id from havuyacht.members m where m.grp = g.id order by m.created_at limit 1) where g.owner is null;
-- הרשמה סגורה: אין חשבונות חדשים, רק חזרה לקיימים. merges: צילום מלא של כל מה שהשתנה באיחוד חשבונות כפולים, כדי שאפשר יהיה לשחזר
-- code: הקוד עצמו, כדי שמי שמנהל ישלח הזמנה מכל טלפון בלי להקליד כלום
alter table havuyacht.groups add column if not exists code text;
-- קישורים שהוחלפו. לא פותחים הרשמה ולא מראים שמות, רק מאפשרים למי שכבר היה חבר לבקש לחזור
alter table havuyacht.groups add column if not exists codes_old text[] not null default '{}';
-- שער האירו: שקלים כפול עשרת אלפים, לפי היום שבו פורסם
create table if not exists havuyacht.rates (day date primary key, v int not null check (v between 20000 and 70000), at timestamptz not null default now());
alter table havuyacht.groups add column if not exists closed boolean not null default false;
create table if not exists havuyacht.merges (id uuid primary key default gen_random_uuid(), grp uuid not null references havuyacht.groups on delete cascade, info jsonb not null, at timestamptz not null default now());
-- התראות: הבחירות של כל אחד, והטלפונים שלו. השליחה עצמה ב־push.sql
-- שמות קודמים: כדי שמי ששינה שם יזהה את עצמו כשהוא חוזר, גם אם הוא זוכר רק את השם הישן
alter table havuyacht.members add column if not exists olds jsonb not null default '[]';
alter table havuyacht.members add column if not exists notes jsonb not null default '{}';
create table if not exists havuyacht.push_subs (endpoint text primary key, member uuid not null references havuyacht.members on delete cascade, p256dh text not null, auth text not null, at timestamptz not null default now());
create index if not exists push_subs_member on havuyacht.push_subs (member);
-- סיסמה וכמה מכשירים (24.12.2026). כל מכשיר מחובר עם מפתח משלו, ולכן טלפון, אייפד ומחשב עובדים יחד, ואפשר לנתק אחד בלי לגעת באחרים.
-- הסיסמה נשמרת רק כגיבוב איטי. fails.member: ניסיון סיסמה שגוי של חשבון אחד. בלי member: קוד הזמנה שגוי
create schema if not exists extensions; create extension if not exists pgcrypto with schema extensions;
alter table havuyacht.members add column if not exists pass text;
alter table havuyacht.fails add column if not exists member uuid references havuyacht.members on delete cascade;
create table if not exists havuyacht.devices (id uuid primary key default gen_random_uuid(), token_hash text not null unique, member uuid not null references havuyacht.members on delete cascade, label text not null default '', at timestamptz not null default now(), seen timestamptz not null default now());
create index if not exists devices_member on havuyacht.devices (member);
alter table havuyacht.push_subs add column if not exists dev uuid references havuyacht.devices on delete cascade;
-- מי שכבר מחובר נשאר מחובר: המפתח שלו עובר לטבלת המכשירים, ומשם בלבד מזהים. אפשר להריץ שוב
alter table havuyacht.members alter column token_hash drop not null;
insert into havuyacht.devices (token_hash, member) select m.token_hash, m.id from havuyacht.members m where m.token_hash is not null and m.left_at is null on conflict do nothing;
update havuyacht.members m set token_hash = null where m.token_hash is not null;
do $$ declare t text; begin foreach t in array array['groups','members','docs','history','fails','backs','merges','push_subs','rates','devices'] loop execute format('alter table havuyacht.%I enable row level security', t); end loop; end $$;

-- שם נקי: בלי תווים בלתי נראים ורווחים כפולים. name_key: להשוואה בלבד, בלי ניקוד, רווחים, גרשיים ואותיות גדולות
create or replace function havuyacht.name_clean(n text) returns text language sql immutable set search_path = '' as $$ select btrim(regexp_replace(regexp_replace(coalesce(n, ''), '[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]', '', 'g'), '\s+', ' ', 'g')) $$;
create or replace function havuyacht.name_key(n text) returns text language sql immutable set search_path = '' as $$ select lower(regexp_replace(havuyacht.name_clean(n), '[\u0591-\u05C7\s''"`´׳״.,_-]', '', 'g')) $$;
-- מי מחובר במפתח הזה. המקום היחיד שמזהה חבר, וגם האלבום, הגיבוי וספוטיפיי שואלים כאן
create or replace function havuyacht.who(h text) returns havuyacht.members language sql stable set search_path = '' as $$ select x.* from havuyacht.devices d join havuyacht.members x on x.id = d.member where d.token_hash = h and x.left_at is null $$;
create or replace function havuyacht.label(n text) returns text language sql immutable set search_path = '' as $$ select left(havuyacht.name_clean(n), 24) $$;
-- חיבור מכשיר. עד 10 לאדם, והישן ביותר בשימוש יורד
create or replace function havuyacht.enter(who uuid, kh text, n text) returns void language plpgsql set search_path = '' as $$ begin
  insert into havuyacht.devices as d (token_hash, member, label) values (kh, who, havuyacht.label(n)) on conflict (token_hash) do update set member = excluded.member, seen = now();
  delete from havuyacht.backs y where y.key_hash = kh;
  delete from havuyacht.devices d where d.member = who and d.token_hash <> kh and d.id not in (select x.id from havuyacht.devices x where x.member = who order by x.token_hash = kh desc, x.seen desc limit 10);
end $$;
-- הסיסמה: שגיאה, או ריק אם היא תקינה
create or replace function havuyacht.pass_bad(p text, n text) returns text language sql immutable set search_path = '' as $$ select case
  when p is null or char_length(p) < 6 then 'הסיסמה צריכה להיות באורך 6 תווים לפחות'
  when char_length(p) > 100 then 'הסיסמה ארוכה מדי'
  when p ~ '^(.)\1*$' or position(p in '01234567890123456789') > 0 or position(p in '98765432109876543210') > 0 or lower(p) in ('password', 'qwerty', 'abcdef', 'abc123', '123123', '112233', 'havuyacht') then 'הסיסמה הזאת קלה מדי לניחוש. כדאי לבחור אחרת'
  when havuyacht.name_key(p) = havuyacht.name_key(n) then 'הסיסמה לא יכולה להיות השם' end $$;
create or replace function havuyacht.pass_hash(p text) returns text language sql volatile set search_path = '' as $$ select extensions.crypt(encode(sha256(convert_to(p, 'UTF8')), 'hex'), extensions.gen_salt('bf', 10)) $$;
-- בדיקת סיסמה: ריק אם היא נכונה. אחרי 8 טעויות ברבע שעה החשבון מחכה, גם לסיסמה הנכונה. מי שכבר מחובר לא מושפע
create or replace function havuyacht.knock(o havuyacht.members, p text) returns text language plpgsql set search_path = '' as $$ begin
  if (select count(*) from havuyacht.fails f where f.member = o.id and f.at > now() - interval '15 minutes') >= 8 then return 'יותר מדי ניסיונות. כדאי לחכות רבע שעה'; end if;
  if o.pass is not null and p is not null and extensions.crypt(encode(sha256(convert_to(p, 'UTF8')), 'hex'), o.pass) = o.pass then delete from havuyacht.fails f where f.member = o.id; return null; end if;
  insert into havuyacht.fails (member) values (o.id); return 'הסיסמה לא נכונה';
end $$;
-- החלפת חבר אחד באחר בתוך רשומה. סכומים מתחברים, רשימות לא מכפילות. מהרשימה של מי שלא משתתף הכפול פשוט יורד: קובע רק החשבון שנשאר
create or replace function havuyacht.swap(b jsonb, f text, o text) returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(e.key, case
    when jsonb_typeof(e.value) = 'string' and e.value #>> '{}' = f then to_jsonb(o)
    when e.key = 'not' and jsonb_typeof(e.value) = 'array' then e.value - f
    when jsonb_typeof(e.value) = 'array' and e.value ? f then case when e.value ? o then e.value - f else (e.value - f) || to_jsonb(o) end
    when jsonb_typeof(e.value) = 'object' and e.value ? f then (e.value - f) || jsonb_build_object(o, coalesce((e.value ->> f)::numeric, 0) + coalesce((e.value ->> o)::numeric, 0))
    else e.value end), '{}') from jsonb_each(b) e $$;
-- איחוד שני חשבונות של אותו אדם. הכל קורה יחד או לא קורה בכלל
create or replace function havuyacht.merge(f havuyacht.members, o havuyacht.members, phone boolean) returns void language plpgsql set search_path = '' as $$
declare c record; begin
  insert into havuyacht.merges (grp, info) values (o.grp, jsonb_build_object('from', to_jsonb(f) - array['token_hash', 'pass'], 'to', to_jsonb(o) - array['token_hash', 'pass'], 'docs', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from havuyacht.docs x where x.grp = o.grp and (x.member = f.id or position(f.id::text in x.body::text) > 0))));
  -- דבר שיש ממנו אחד לכל אדם (הצבעה, דמות, "עליי"): נשאר של החשבון שנשאר
  update havuyacht.docs x set deleted_at = now(), updated_at = now() where x.member = f.id and x.deleted_at is null and x.body ->> 'type' in ('me', 'vote', 'claim', 'ready', 'react', 'fill', 'inpl', 'pass', 'nogo', 'shot')
    and exists (select 1 from havuyacht.docs y where y.member = o.id and y.deleted_at is null and y.body ->> 'type' = x.body ->> 'type' and y.body ->> 'of' is not distinct from x.body ->> 'of' and y.body ->> 'k' is not distinct from x.body ->> 'k' and y.body ->> 'e' is not distinct from x.body ->> 'e' and y.body ->> 'app' is not distinct from x.body ->> 'app');
  update havuyacht.docs x set body = havuyacht.swap(x.body, f.id::text, o.id::text), updated_at = now() where x.grp = o.grp and position(f.id::text in x.body::text) > 0;
  -- העברה או הצעה בין שני החשבונות הפכה להעברה מאדם לעצמו
  update havuyacht.docs x set deleted_at = now() where x.grp = o.grp and x.deleted_at is null and (x.body ->> 'type' = 'pay' and x.body ->> 'from' = x.body ->> 'to' or x.body ->> 'type' = 'offer' and x.body ->> 'to' = o.id::text and x.member in (f.id, o.id));
  delete from havuyacht.backs y where y.member in (f.id, o.id);
  -- זה אותו אדם, ולכן המכשירים של שני החשבונות נשארים מחוברים. לחשבון של המנהל לא מצטרף שום מכשיר
  if not phone then delete from havuyacht.devices y where y.member = f.id; delete from havuyacht.push_subs y where y.member = f.id; end if;
  for c in select n.nspname s, t.relname t, a.attname a from pg_catalog.pg_constraint k join pg_catalog.pg_class t on t.oid = k.conrelid join pg_catalog.pg_namespace n on n.oid = t.relnamespace join pg_catalog.pg_attribute a on a.attrelid = k.conrelid and a.attnum = k.conkey[1] where k.contype = 'f' and k.confrelid = 'havuyacht.members'::pg_catalog.regclass and pg_catalog.array_length(k.conkey, 1) = 1 loop
    execute format('update %I.%I set %I = $2 where %I = $1', c.s, c.t, c.a, c.a) using f.id, o.id;
  end loop;
  delete from havuyacht.members x where x.id = f.id; update havuyacht.members x set olds = (x.olds - f.name) || to_jsonb(f.name) where x.id = o.id;
  if phone and o.pass is null then update havuyacht.members x set pass = f.pass where x.id = o.id; end if;
end $$;
-- החלפת שם. רק התווית משתנה: המזהה, המפתח וכל הרישומים נשארים. מחזיר שגיאה, או ריק
create or replace function havuyacht.rename(o havuyacht.members, n text) returns text language plpgsql set search_path = '' as $$ begin
  if char_length(n) not between 1 and 20 or havuyacht.name_key(n) = '' then return 'השם צריך להיות באורך 1 עד 20 תווים'; end if;
  if exists (select 1 from havuyacht.members x where x.grp = o.grp and x.id <> o.id and havuyacht.name_key(x.name) = havuyacht.name_key(n)) then return 'השם הזה כבר תפוס'; end if;
  if n = o.name then return null; end if;
  update havuyacht.members x set name = n, olds = (select coalesce(jsonb_agg(v order by i), '[]') from (select v, i from jsonb_array_elements_text((x.olds - n - x.name) || to_jsonb(x.name)) with ordinality q (v, i) order by i desc limit 5) z) where x.id = o.id; return null;
exception when unique_violation then return 'השם הזה כבר תפוס'; end $$;
-- עד שמריצים את push.sql אין התראות, והכל עובד כרגיל
do $do$ begin
  if to_regprocedure('havuyacht.tell(uuid,text,text,text,text,uuid,text,boolean)') is null then create function havuyacht.tell(who uuid, k text, ti text, bo text, u text, d uuid, ty text, live boolean default true) returns void language sql as 'select'; end if;
  if to_regprocedure('havuyacht.notify(uuid,jsonb,boolean,uuid)') is null then create function havuyacht.notify(id uuid, old jsonb, was_deleted boolean, actor uuid) returns void language sql as 'select'; end if;
  if to_regprocedure('havuyacht.poll_put(uuid,jsonb)') is null then create function havuyacht.poll_put(pid uuid, old jsonb) returns void language sql as 'select'; end if;
  if to_regprocedure('havuyacht.polls_step(uuid)') is null then create function havuyacht.polls_step(g uuid default null) returns void language sql as 'select'; end if;
  if to_regprocedure('havuyacht.rank(uuid)') is null then create function havuyacht.rank(g uuid) returns jsonb language sql as 'select null::jsonb'; end if;
end $do$;
revoke all on all functions in schema havuyacht from public, anon, authenticated;

-- הצבעה מתוזמנת (open) שהשעה שלה עוד לא הגיעה. השוואת טקסט ולא המרה לתאריך: ערך משובש של מישהו אחד לא יכול להפיל את הרשימה של כולם
create or replace function havuyacht.waits(b jsonb) returns boolean language sql stable set search_path = '' as $$ select coalesce(b ->> 'type' = 'poll' and b ->> 'open' ~ '^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$' and b ->> 'open' > to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), false) $$;
create or replace function public.havuyacht_call(a text, t text default null, b jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m havuyacht.members; g havuyacht.groups; o havuyacht.members; w havuyacht.backs; tok text; r jsonb; d havuyacht.docs; n int; nm text; mg record; dv uuid;
  -- המפתח האישי נוצר בטלפון. כך ניסיון חוזר אחרי ניתוק באמצע מזהה את אותו אדם, ולא נתקע על "השם תפוס"
  k constant text := b ->> 'key'; kh constant text := encode(sha256(convert_to(coalesce(b ->> 'key', ''), 'UTF8')), 'hex');
  h constant text := encode(sha256(convert_to(coalesce(t, ''), 'UTF8')), 'hex');
begin
  if k is not null and k !~ '^[0-9a-f]{64}$' then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 400); end if;
  -- הטלפון שמבקש לחזור שואל אם כבר אושר. המפתח הארוך הוא ההוכחה, ולכן אין צורך בקוד
  if a = 'wait' then
    select * into m from havuyacht.who(kh); if k is not null and m.id is not null then return jsonb_build_object('state', 'ok', 'id', m.id, 'name', m.name); end if;
    select * into w from havuyacht.backs x where x.key_hash = kh and x.at > now() - interval '3 days'; return jsonb_build_object('state', coalesce(w.state, 'gone'), 'pin', w.pin);
  end if;
  if a in ('join', 'who', 'back', 'login') then
    -- עד 30 ניסיונות שגויים בשעה לכל האפליקציה. עם קוד של 12 תווים אין דרך מעשית לנחש
    select count(*) into n from havuyacht.fails f where f.at > now() - interval '1 hour' and f.member is null;
    if n >= 30 then return jsonb_build_object('error', 'יותר מדי ניסיונות. כדאי לחכות שעה', 'status', 429); end if;
    select * into g from havuyacht.groups x where x.code_hash = encode(sha256(convert_to(coalesce(b ->> 'code', ''), 'UTF8')), 'hex') or a in ('back', 'login') and encode(sha256(convert_to(coalesce(b ->> 'code', ''), 'UTF8')), 'hex') = any (x.codes_old) for update;
    if g.id is null then
      insert into havuyacht.fails default values; delete from havuyacht.fails f where f.at < now() - interval '1 day';
      return jsonb_build_object('error', 'קוד ההזמנה לא נכון', 'status', 400);
    end if;
    if a = 'who' then return jsonb_build_object('names', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'old', x.olds) order by x.name), '[]') from havuyacht.members x where x.grp = g.id and x.left_at is null), 'owner', (select x.name from havuyacht.members x where x.id = g.owner)); end if;
    if a = 'back' then
      select * into m from havuyacht.members x where x.grp = g.id and x.left_at is null and x.id::text = b ->> 'id';
      if k is null then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 400); end if;
      if m.id is null then return jsonb_build_object('error', 'החשבון הזה לא פעיל. רק מי שמנהל את החבורה יכול לפתוח אותו', 'status', 400); end if;
      delete from havuyacht.backs x where x.at < now() - interval '3 days';
      select * into w from havuyacht.backs x where x.key_hash = kh;
      if w.id is not null and w.member <> m.id then delete from havuyacht.backs x where x.id = w.id; w := null; end if;
      if w.id is null then
        if (select count(*) from havuyacht.backs x where x.member = m.id and x.state = 'wait') >= 3 then return jsonb_build_object('error', 'כבר יש בקשות שמחכות לאישור בשם הזה', 'status', 429); end if;
        insert into havuyacht.backs (member, key_hash, pin) values (m.id, kh, lpad((('x' || substr(encode(sha256(convert_to(gen_random_uuid()::text, 'UTF8')), 'hex'), 1, 7))::bit(28)::int % 10000)::text, 4, '0')) returning * into w;
        perform havuyacht.tell(g.owner, 'must', 'בקשה לחזור: ' || m.name, 'המספר ' || w.pin || '. לאשר רק אחרי שמוודאים שזה באמת המספר', 'crew', null, 'back');
      elsif w.state = 'no' then update havuyacht.backs x set state = 'wait', at = now() where x.id = w.id returning * into w; end if;
      return jsonb_build_object('state', w.state, 'pin', w.pin);
    end if;
    -- אותו משתמש ממכשיר נוסף: שם וסיסמה. המכשירים האחרים נשארים מחוברים
    if a = 'login' then
      if k is null then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 400); end if;
      nm := havuyacht.name_key(b ->> 'name');
      select * into o from havuyacht.members x where x.grp = g.id and x.left_at is null and nm <> '' and havuyacht.name_key(x.name) = nm;
      -- מי ששינה שם וזוכר רק את הקודם
      if o.id is null and (select count(*) from havuyacht.members x where x.grp = g.id and x.left_at is null and exists (select 1 from jsonb_array_elements_text(x.olds) v where havuyacht.name_key(v) = nm)) = 1 then
        select * into o from havuyacht.members x where x.grp = g.id and x.left_at is null and exists (select 1 from jsonb_array_elements_text(x.olds) v where havuyacht.name_key(v) = nm);
      end if;
      if o.id is null then return jsonb_build_object('error', 'אין משתמש בשם הזה', 'status', 404, 'nobody', true); end if;
      if o.pass is null then return jsonb_build_object('error', 'עוד לא נבחרה סיסמה לחשבון הזה', 'status', 403, 'nopass', true, 'taken', o.id, 'as', o.name); end if;
      tok := havuyacht.knock(o, b ->> 'pass'); if tok is not null then return jsonb_build_object('error', tok, 'status', 403, 'wrong', true, 'taken', o.id, 'as', o.name); end if;
      select x.id into dv from havuyacht.devices x where x.token_hash = kh and x.member = o.id;
      perform havuyacht.enter(o.id, kh, b ->> 'dev');
      if dv is null then perform havuyacht.tell(o.id, 'must', 'מכשיר נוסף נכנס לחשבון שלך', coalesce(nullif(havuyacht.label(b ->> 'dev'), '') || '. ', '') || 'זה לא היה אצלך? מנתקים אותו בהגדרות, ומחליפים סיסמה', 'sys', null, 'login'); end if;
      return jsonb_build_object('id', o.id, 'token', k, 'name', o.name, 'again', true);
    end if;
    if k is not null then
      select * into m from havuyacht.who(kh); if m.id is not null and m.grp = g.id then return jsonb_build_object('id', m.id, 'token', k, 'name', m.name); end if;
    end if;
    nm := havuyacht.name_clean(b ->> 'name');
    if char_length(nm) not between 1 and 20 or havuyacht.name_key(nm) = '' then return jsonb_build_object('error', 'השם צריך להיות באורך 1 עד 20 תווים', 'status', 400); end if;
    select * into o from havuyacht.members x where x.grp = g.id and havuyacht.name_key(x.name) = havuyacht.name_key(nm);
    if o.id is not null then return jsonb_build_object('error', 'השם הזה כבר תפוס', 'status', 400, 'taken', case when o.left_at is null then o.id end, 'as', o.name, 'pass', o.pass is not null); end if;
    if (select count(*) from havuyacht.members x where x.grp = g.id and x.left_at is null) >= g.max_members then return jsonb_build_object('error', 'הקבוצה מלאה', 'status', 400); end if;
    -- שמירה מחשבון כפול: הרשמה סגורה, או שיש כבר חברים ועוד לא נאמר במפורש "אני לא אף אחד מהם"
    if g.closed then return jsonb_build_object('error', 'ההרשמה סגורה. מי שכבר נרשם חוזר לחשבון שלו', 'status', 403, 'closed', true); end if;
    if b ->> 'sure' is distinct from 'true' and exists (select 1 from havuyacht.members x where x.grp = g.id and x.left_at is null) then return jsonb_build_object('error', 'קודם לבדוק אם כבר נרשמת', 'status', 409, 'names', (select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'old', x.olds) order by x.name) from havuyacht.members x where x.grp = g.id and x.left_at is null)); end if;
    -- אפליקציה שעוד לא התעדכנה נרשמת בלי סיסמה, ותתבקש לבחור אחת אחרי העדכון
    if b ? 'pass' then tok := havuyacht.pass_bad(b ->> 'pass', nm); if tok is not null then return jsonb_build_object('error', tok, 'status', 400, 'weak', true); end if; end if;
    tok := coalesce(k, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));
    begin insert into havuyacht.members (grp, name, pass) values (g.id, nm, case when b ? 'pass' then havuyacht.pass_hash(b ->> 'pass') end) returning * into m;
    exception when unique_violation then return jsonb_build_object('error', 'השם הזה כבר תפוס', 'status', 400); end;
    perform havuyacht.enter(m.id, encode(sha256(convert_to(tok, 'UTF8')), 'hex'), b ->> 'dev');
    update havuyacht.groups x set owner = m.id where x.id = g.id and x.owner is null;
    perform havuyacht.tell(g.owner, 'must', 'הצטרפות חדשה: ' || m.name, 'אם זה חשבון כפול, מאחדים אותו בניהול החבורה', 'crew', null, 'join');
    perform havuyacht.tell(x.id, 'new', m.name || ' על הסיפון', '', 'home', null, 'join') from havuyacht.members x where x.grp = g.id and x.left_at is null and x.id not in (m.id, g.owner);
    return jsonb_build_object('id', m.id, 'token', tok, 'name', m.name);
  end if;
  select * into m from havuyacht.who(h);
  if m.id is null then return jsonb_build_object('error', 'צריך להצטרף מחדש', 'status', 401); end if;
  select * into g from havuyacht.groups x where x.id = m.grp;
  select x.id into dv from havuyacht.devices x where x.token_hash = h;
  update havuyacht.devices x set seen = now(), label = case when x.label = '' then havuyacht.label(b ->> 'dev') else x.label end where x.id = dv and (x.seen < now() - interval '40 seconds' or x.label = '' and havuyacht.label(b ->> 'dev') <> '');
  if a = 'me' then return jsonb_build_object('id', m.id, 'name', m.name, 'admin', g.owner = m.id); end if;
  if a = 'list' then
    begin perform havuyacht.polls_step(m.grp); exception when others then raise warning 'havuyacht polls: %', sqlerrm; end;
    -- רוח רפאים נשלחת גם כ־left, כדי שגם טלפון שעוד לא התעדכן לא יחלק עליה כסף. on: האפליקציה פתוחה אצלו עכשיו. נמסר רק כן או לא, בלי שעה
    return jsonb_build_object(
      'members', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name) || case when x.left_at is not null then jsonb_build_object('left', true, 'counted', x.counted) when x.ghost then '{"left": true, "counted": false, "ghost": true}' else '{}' end || case when x.left_at is null and exists (select 1 from havuyacht.devices y where y.member = x.id and y.seen > now() - interval '75 seconds') then '{"on": true}'::jsonb else '{}' end || case when g.owner = m.id then jsonb_build_object('old', x.olds) else '{}' end order by x.created_at), '[]') from havuyacht.members x where x.grp = m.grp),
      'me', m.id, 'my', m.name, 'pass', m.pass is not null, 'notes', m.notes, 'closed', g.closed, 'rank', havuyacht.rank(m.grp), 'rate', (select jsonb_build_object('v', x.v, 'day', x.day) from havuyacht.rates x order by x.day desc limit 1), 'admin', g.owner = m.id,
      'backs', case when g.owner = m.id then (select coalesce(jsonb_agg(jsonb_build_object('id', y.id, 'member', y.member, 'pin', y.pin, 'at', y.at) order by y.at), '[]') from havuyacht.backs y join havuyacht.members x on x.id = y.member where x.grp = m.grp and x.left_at is null and y.state = 'wait' and y.at > now() - interval '3 days') else '[]' end,
      'docs', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'body', case when x.hid then jsonb_build_object('type', 'vote', 'of', x.body -> 'of', 'opt', x.body -> 'opt') || case when x.body ? 'picks' then jsonb_build_object('picks', x.body -> 'picks') else '{}' end else x.body || jsonb_build_object('by', x.member) end, 'updated_at', case when x.hid then to_jsonb(encode(sha256(convert_to(g.code_hash || x.id::text || x.updated_at::text, 'UTF8')), 'hex')) else to_jsonb(x.updated_at) end, 'deleted_at', x.deleted_at) order by x.id), '[]') from (select y.*, (y.member <> m.id and y.body ->> 'type' = 'vote' and exists (select 1 from havuyacht.docs q where q.grp = m.grp and q.id::text = y.body ->> 'of' and q.body ->> 'anon' = 'true')) hid from havuyacht.docs y where y.grp = m.grp
        -- הצבעה אנונימית: כל אחד מקבל את הקול שלו, ומהאחרים רק מה נבחר, בלי מי ובלי מתי (hid)
        -- פרטים אישיים (fill) יוצאים מהשרת רק אל מי שמילא ואל מי שביקש
        and (y.body ->> 'type' is distinct from 'fill' or y.member = m.id or exists (select 1 from havuyacht.docs q where q.grp = m.grp and q.member = m.id and q.body ->> 'type' = 'ask' and q.id::text = y.body ->> 'of'))
        -- הצבעה מתוזמנת נמסרת רק למי שיצר אותה, עד השעה שלה
        and (y.member = m.id or not havuyacht.waits(y.body))
        order by y.id limit 1000 offset greatest(0, coalesce((b ->> 'off')::int, 0))) x));
  end if;
  if a = 'put' then
    if jsonb_typeof(b -> 'rows') is distinct from 'array' or jsonb_array_length(b -> 'rows') > 50 then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 400); end if;
    -- קודם בודקים הכל, ורק אחר כך כותבים, כדי שלא יישמר חצי
    for r in select * from jsonb_array_elements(b -> 'rows') loop
      select * into d from havuyacht.docs x where x.id = (r ->> 'id')::uuid;
      if d.id is not null and (d.grp <> m.grp or (d.member <> m.id and not g.shared_edit)) then return jsonb_build_object('error', 'אפשר לשנות רק מה שרשמת בעצמך', 'status', 403); end if;
      if jsonb_typeof(r -> 'body') is distinct from 'object' then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 400); end if;
      -- הכרעה של הצבעה והכתרה נכתבות רק בשרת (helm.sql)
      if array[r -> 'body' ->> 'type', d.body ->> 'type'] && array['verdict', 'helm'] then return jsonb_build_object('error', 'את זה קובע רק השרת', 'status', 403); end if;
      -- רוח רפאים: שירים, סרטונים, תגובות והדמות שלי. כל מה ששייך רק למי שמגיע בוודאות נדחה
      if m.ghost and array[r -> 'body' ->> 'type', d.body ->> 'type'] && array['exp', 'pay', 'gear', 'task', 'shop', 'claim', 'offer', 'pass', 'poll', 'vote', 'ask', 'fill'] then return jsonb_build_object('error', 'זה נפתח כשמצטרפים לטיול', 'status', 403); end if;
    end loop;
    for r in select * from jsonb_array_elements(b -> 'rows') loop
      -- טלפון שעוד לא התעדכן אחרי איחוד חשבונות: המזהה הישן מוחלף גם במה שמגיע ממנו עכשיו
      for mg in select x.info -> 'from' ->> 'id' f, x.info -> 'to' ->> 'id' o from havuyacht.merges x where x.grp = m.grp order by x.at loop if position(mg.f in (r -> 'body')::text) > 0 then r := jsonb_set(r, '{body}', havuyacht.swap(r -> 'body', mg.f, mg.o)); end if; end loop;
      d := null; select * into d from havuyacht.docs x where x.id = (r ->> 'id')::uuid;
      insert into havuyacht.history (id, body) select x.id, x.body from havuyacht.docs x where x.id = (r ->> 'id')::uuid and x.body is distinct from (r -> 'body') - 'by';
      delete from havuyacht.history x where x.id = (r ->> 'id')::uuid and x.n <= (select y.n from havuyacht.history y where y.id = (r ->> 'id')::uuid order by y.n desc offset 10 limit 1);
      -- הצבעה שנפתחה כאנונימית נשארת כזאת לתמיד. אחרת אפשר היה לפתוח אותה אחרי שכולם בחרו
      if d.body ->> 'type' = 'poll' and d.body ->> 'anon' = 'true' then r := jsonb_set(r, '{body}', (r -> 'body') || '{"type":"poll","anon":true}'); end if;
      insert into havuyacht.docs as x (id, grp, member, body, deleted_at) values ((r ->> 'id')::uuid, m.grp, m.id, (r -> 'body') - 'by', (r ->> 'deleted_at')::timestamptz)
        on conflict (id) do update set body = excluded.body, deleted_at = excluded.deleted_at, updated_at = now() where x.grp = m.grp;
      -- הצבעה שנסגרה ביד מוכרעת מיד, והתראה שנכשלה לא עוצרת שמירה
      begin perform havuyacht.poll_put((r ->> 'id')::uuid, d.body); exception when others then raise warning 'havuyacht poll_put: %', sqlerrm; end;
      begin perform havuyacht.notify((r ->> 'id')::uuid, d.body, d.deleted_at is not null, m.id); exception when others then raise warning 'havuyacht notify: %', sqlerrm; end;
    end loop;
    return '{"ok": true}';
  end if;
  -- מפתח חדש לעצמי: כל טלפון אחר שמחובר בשמי מתנתק, וגם הקישור האישי הישן
  if a = 'rotate' then
    if k is null then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 400); end if;
    delete from havuyacht.devices x where x.member = m.id and x.id <> dv; delete from havuyacht.push_subs y where y.member = m.id and y.dev is distinct from dv; delete from havuyacht.backs y where y.member = m.id;
    update havuyacht.devices x set token_hash = kh where x.id = dv; return '{"ok": true}';
  end if;
  -- הסיסמה שלי. בחירה ראשונה לא מנתקת אף מכשיר. החלפה דורשת את הקודמת, ומשאירה מחובר רק את המכשיר הזה
  if a = 'pass' then
    select * into o from havuyacht.members x where x.id = m.id for update;
    tok := havuyacht.pass_bad(b ->> 'pass', o.name); if tok is not null then return jsonb_build_object('error', tok, 'status', 400); end if;
    if o.pass is not null then
      tok := havuyacht.knock(o, b ->> 'old'); if tok is not null then return jsonb_build_object('error', case when tok = 'הסיסמה לא נכונה' then 'הסיסמה הנוכחית לא נכונה' else tok end, 'status', 403); end if;
      delete from havuyacht.devices x where x.member = m.id and x.id <> dv; delete from havuyacht.push_subs y where y.member = m.id and y.dev is distinct from dv; delete from havuyacht.backs y where y.member = m.id;
    end if;
    update havuyacht.members x set pass = havuyacht.pass_hash(b ->> 'pass') where x.id = m.id; return '{"ok": true}';
  end if;
  if a = 'devs' then return jsonb_build_object('pass', m.pass is not null, 'devs', (select jsonb_agg(jsonb_build_object('id', x.id, 'label', x.label, 'at', x.at, 'seen', x.seen, 'me', x.id = dv) order by x.id = dv desc, x.seen desc) from havuyacht.devices x where x.member = m.id)); end if;
  if a = 'dev_off' then
    if b ->> 'id' = dv::text then return jsonb_build_object('error', 'זה המכשיר שבו משתמשים עכשיו', 'status', 400); end if;
    delete from havuyacht.devices x where x.member = m.id and x.id::text = b ->> 'id'; return '{"ok": true}';
  end if;
  -- יציאה מהמכשיר הזה בלבד
  if a = 'bye' then delete from havuyacht.devices x where x.id = dv; return '{"ok": true}'; end if;
  -- התראות: הטלפון הזה, והבחירות שלי. כתובת מתקבלת רק של שירותי ההתראות של הדפדפנים, כדי שהשרת לא יישלח לשום מקום אחר
  if a = 'push_on' then
    if b ->> 'endpoint' !~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/' or char_length(b ->> 'endpoint') > 1000 or b ->> 'p256dh' !~ '^[\w-]{87}$' or b ->> 'auth' !~ '^[\w-]{22}$' or b ->> 'endpoint' is null or b ->> 'p256dh' is null or b ->> 'auth' is null then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 400); end if;
    insert into havuyacht.push_subs as x (endpoint, member, p256dh, auth, dev) values (b ->> 'endpoint', m.id, b ->> 'p256dh', b ->> 'auth', dv) on conflict (endpoint) do update set member = excluded.member, dev = excluded.dev, p256dh = excluded.p256dh, auth = excluded.auth, at = now();
    delete from havuyacht.push_subs x where x.member = m.id and x.endpoint not in (select y.endpoint from havuyacht.push_subs y where y.member = m.id order by y.at desc limit 10);
    return '{"ok": true}';
  end if;
  if a = 'push_off' then delete from havuyacht.push_subs x where x.member = m.id and x.endpoint = b ->> 'endpoint'; return '{"ok": true}'; end if;
  if a = 'push_test' then perform havuyacht.tell(m.id, 'test', 'ההתראות פועלות', 'מכאן נעדכן רק כשיש משהו בשבילך', 'sys', null, 'test'); return jsonb_build_object('ok', true, 'phones', (select count(*) from havuyacht.push_subs x where x.member = m.id)); end if;
  if a = 'notes' then
    if b ->> 'k' is null or b ->> 'k' not in ('me', 'new', 'money', 'quiet') or jsonb_typeof(b -> 'on') is distinct from 'boolean' then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 400); end if;
    update havuyacht.members x set notes = x.notes || jsonb_build_object(b ->> 'k', b -> 'on') where x.id = m.id returning x.* into m; return jsonb_build_object('notes', m.notes);
  end if;
  -- כל אחד משנה את השם של עצמו. המנהל מקבל הודעה, כדי שיידע מי זה
  if a = 'myname' then
    select * into o from havuyacht.members x where x.id = m.id for update; nm := havuyacht.name_clean(b ->> 'name'); tok := havuyacht.rename(o, nm);
    if tok is not null then return jsonb_build_object('error', tok, 'status', 400); end if;
    if nm <> o.name and g.owner <> m.id then perform havuyacht.tell(g.owner, 'must', 'שינוי שם: עכשיו ' || nm, 'קודם: ' || o.name || '. זה אותו חשבון', 'crew', null, 'name'); end if;
    return jsonb_build_object('name', nm);
  end if;
  -- ניהול החבורה: רק מי שמנהל, ורק בתוך הקבוצה שלו
  if a in ('rename', 'cut', 'leave', 'unleave', 'yes', 'no', 'close', 'merge', 'invite', 'ghost') then
    if g.owner is distinct from m.id then return jsonb_build_object('error', 'רק מי שמנהל את החבורה יכול לשנות את זה', 'status', 403); end if;
    if a = 'invite' then
      -- בפעם הראשונה, או כשמבקשים להחליף, נוצר קוד חדש והקודם מפסיק לעבוד. מי שכבר נרשם לא מושפע
      if g.code is null or b ->> 'new' = 'true' then
        select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', get_byte(q.x, i) % 31 + 1, 1), '') into tok from (select sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text, 'UTF8')) x) q, generate_series(0, 11) i;
        update havuyacht.groups x set code = tok, codes_old = x.codes_old || x.code_hash, code_hash = encode(sha256(convert_to(tok, 'UTF8')), 'hex') where x.id = g.id returning x.* into g;
      end if; return jsonb_build_object('code', g.code);
    end if;
    if a = 'close' then update havuyacht.groups x set closed = coalesce((b ->> 'on')::boolean, false) where x.id = g.id; return '{"ok": true}'; end if;
    if a = 'merge' then
      select * into o from havuyacht.members x where x.id::text = b ->> 'to' and x.grp = m.grp and x.left_at is null for update;
      select x.* into m from havuyacht.members x where x.id::text = b ->> 'id' and x.grp = o.grp for update;
      if o.id is null or m.id is null or m.id = o.id or m.id = g.owner then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 400); end if;
      perform havuyacht.merge(m, o, o.id <> g.owner and m.left_at is null); return '{"ok": true}';
    end if;
    if a in ('yes', 'no') then
      select y.* into w from havuyacht.backs y join havuyacht.members x on x.id = y.member where y.id::text = b ->> 'id' and x.grp = m.grp and x.left_at is null and y.state = 'wait' and y.at > now() - interval '3 days';
      if w.id is null then return jsonb_build_object('error', 'הבקשה כבר לא פתוחה', 'status', 400); end if;
      if a = 'no' then update havuyacht.backs y set state = 'no' where y.id = w.id; return '{"ok": true}'; end if;
      -- המכשיר מתחבר, ובוחרים בו סיסמה חדשה. המכשירים האחרים נשארים. אבד טלפון? מנתקים בנפרד (cut)
      perform havuyacht.enter(w.member, w.key_hash, ''); update havuyacht.members x set pass = null where x.id = w.member; delete from havuyacht.backs y where y.member = w.member; delete from havuyacht.fails y where y.member = w.member; return '{"ok": true}';
    end if;
    select * into o from havuyacht.members x where x.id::text = b ->> 'id' and x.grp = m.grp for update;
    if o.id is null or (o.id = m.id and a <> 'rename') then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 400); end if;
    if a = 'rename' then
      tok := havuyacht.rename(o, havuyacht.name_clean(b ->> 'name')); if tok is not null then return jsonb_build_object('error', tok, 'status', 400); end if;
      if o.id <> m.id and o.name <> havuyacht.name_clean(b ->> 'name') then perform havuyacht.tell(o.id, 'me', 'השם שלך עודכן: ' || havuyacht.name_clean(b ->> 'name'), 'אפשר לשנות אותו בלחיצה על הדמות שלך', 'home', null, 'name'); end if; return '{"ok": true}';
    end if;
    -- רוח רפאים, או מגיע בוודאות. "כולם" מחושב מהחברים, ולכן אף הוצאה והעברה לא משתנה: רק החלוקה, גם אחורה
    if a = 'ghost' then
      if o.left_at is not null or jsonb_typeof(b -> 'on') is distinct from 'boolean' then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 400); end if;
      if o.ghost = (b ->> 'on')::boolean then return '{"ok": true}'; end if;
      update havuyacht.members x set ghost = (b ->> 'on')::boolean where x.id = o.id;
      if o.ghost then
        perform havuyacht.tell(o.id, 'must', 'המקום שלך על היאכטה מוכן', 'הכסף, ההצבעות והרשימות נפתחו', 'home', null, 'join');
        perform havuyacht.tell(x.id, 'me', o.name || ' על הסיפון, סופית', 'ההוצאות של כולם חושבו מחדש', 'home', null, 'join') from havuyacht.members x where x.grp = g.id and x.left_at is null and x.id not in (o.id, m.id);
      end if; return '{"ok": true}';
    end if;
    if a = 'unleave' then
      if (select count(*) from havuyacht.members x where x.grp = g.id and x.left_at is null) >= g.max_members then return jsonb_build_object('error', 'הקבוצה מלאה', 'status', 400); end if;
      update havuyacht.members x set left_at = null, counted = false where x.id = o.id; return '{"ok": true}';
    end if;
    -- ניתוק והסרה: כל המכשירים שלו יוצאים. שום רשומה לא נמחקת, והסיסמה נשארת
    delete from havuyacht.devices x where x.member = o.id;
    update havuyacht.members x set left_at = case when a = 'leave' then coalesce(x.left_at, now()) else x.left_at end, counted = case when a = 'leave' then coalesce((b ->> 'counted')::boolean, false) else x.counted end where x.id = o.id;
    delete from havuyacht.backs y where y.member = o.id; delete from havuyacht.push_subs y where y.member = o.id;
    -- מי שעזב לא משאיר בשרת גישה לחשבון הספוטיפיי שלו. אחר יכול לחבר מחדש
    if a = 'leave' and to_regclass('havuyacht.spotify') is not null then execute 'update havuyacht.spotify set refresh = null, access = null where member = $1' using o.id; end if;
    return '{"ok": true}';
  end if;
  return jsonb_build_object('error', 'פעולה לא מוכרת', 'status', 400);
end $$;
revoke all on function public.havuyacht_call(text, text, jsonb) from public, authenticated;
grant execute on function public.havuyacht_call(text, text, jsonb) to anon;
-- פתיחת קבוצה (מריצים בנפרד, והקוד לא נשמר בשום קובץ):
-- insert into havuyacht.groups (code_hash) values (encode(sha256(convert_to('הקוד', 'UTF8')), 'hex'));
