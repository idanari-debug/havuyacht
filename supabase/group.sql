-- אפליקציה לכמה אנשים: קוד הזמנה ושם, בלי מייל. סכמה סגורה, ופונקציה אחת שבודקת כל בקשה.
-- השרת שומר רק גיבוב של הקוד ושל המפתח האישי. הקוד עצמו לא נכתב כאן ולא במאגר.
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
create table if not exists havuyacht.backs (id uuid primary key default gen_random_uuid(), member uuid not null references havuyacht.members on delete cascade, key_hash text not null unique, pin text not null, state text not null default 'wait' check (state in ('wait', 'no')), at timestamptz not null default now());
create index if not exists backs_member on havuyacht.backs (member);
update havuyacht.groups g set owner = (select m.id from havuyacht.members m where m.grp = g.id order by m.created_at limit 1) where g.owner is null;
do $$ declare t text; begin foreach t in array array['groups','members','docs','history','fails','backs'] loop execute format('alter table havuyacht.%I enable row level security', t); end loop; end $$;

create or replace function public.havuyacht_call(a text, t text default null, b jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m havuyacht.members; g havuyacht.groups; o havuyacht.members; w havuyacht.backs; tok text; r jsonb; d havuyacht.docs; n int; nm text;
  -- המפתח האישי נוצר בטלפון. כך ניסיון חוזר אחרי ניתוק באמצע מזהה את אותו אדם, ולא נתקע על "השם תפוס"
  k constant text := b ->> 'key'; kh constant text := encode(sha256(convert_to(coalesce(b ->> 'key', ''), 'UTF8')), 'hex');
  h constant text := encode(sha256(convert_to(coalesce(t, ''), 'UTF8')), 'hex');
begin
  if k is not null and k !~ '^[0-9a-f]{64}$' then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 400); end if;
  -- הטלפון שמבקש לחזור שואל אם כבר אושר. המפתח הארוך הוא ההוכחה, ולכן אין צורך בקוד
  if a = 'wait' then
    select * into m from havuyacht.members x where x.token_hash = kh and x.left_at is null; if k is not null and m.id is not null then return jsonb_build_object('state', 'ok', 'id', m.id, 'name', m.name); end if;
    select * into w from havuyacht.backs x where x.key_hash = kh and x.at > now() - interval '3 days'; return jsonb_build_object('state', coalesce(w.state, 'gone'), 'pin', w.pin);
  end if;
  if a in ('join', 'who', 'back') then
    -- עד 30 ניסיונות שגויים בשעה לכל האפליקציה. עם קוד של 12 תווים אין דרך מעשית לנחש
    select count(*) into n from havuyacht.fails f where f.at > now() - interval '1 hour';
    if n >= 30 then return jsonb_build_object('error', 'יותר מדי ניסיונות. כדאי לחכות שעה', 'status', 429); end if;
    select * into g from havuyacht.groups x where x.code_hash = encode(sha256(convert_to(coalesce(b ->> 'code', ''), 'UTF8')), 'hex') for update;
    if g.id is null then
      insert into havuyacht.fails default values; delete from havuyacht.fails f where f.at < now() - interval '1 day';
      return jsonb_build_object('error', 'קוד ההזמנה לא נכון', 'status', 400);
    end if;
    if a = 'who' then return jsonb_build_object('names', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name) order by x.name), '[]') from havuyacht.members x where x.grp = g.id and x.left_at is null and x.id is distinct from g.owner), 'owner', (select x.name from havuyacht.members x where x.id = g.owner)); end if;
    if a = 'back' then
      select * into m from havuyacht.members x where x.grp = g.id and x.left_at is null and x.id::text = b ->> 'id';
      if m.id is null or k is null then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 400); end if;
      -- לחשבון המנהל אין מי שיאשר, ולכן חוזרים אליו רק עם הקישור האישי
      if m.id = g.owner then return jsonb_build_object('error', 'לחשבון הזה חוזרים רק עם הקישור האישי', 'status', 403); end if;
      delete from havuyacht.backs x where x.at < now() - interval '3 days';
      select * into w from havuyacht.backs x where x.key_hash = kh;
      if w.id is not null and w.member <> m.id then delete from havuyacht.backs x where x.id = w.id; w := null; end if;
      if w.id is null then
        if (select count(*) from havuyacht.backs x where x.member = m.id and x.state = 'wait') >= 3 then return jsonb_build_object('error', 'כבר יש בקשות שמחכות לאישור בשם הזה', 'status', 429); end if;
        insert into havuyacht.backs (member, key_hash, pin) values (m.id, kh, lpad((('x' || substr(encode(sha256(convert_to(gen_random_uuid()::text, 'UTF8')), 'hex'), 1, 7))::bit(28)::int % 10000)::text, 4, '0')) returning * into w;
      elsif w.state = 'no' then update havuyacht.backs x set state = 'wait', at = now() where x.id = w.id returning * into w; end if;
      return jsonb_build_object('state', w.state, 'pin', w.pin);
    end if;
    if k is not null then
      select * into m from havuyacht.members x where x.token_hash = kh; if m.id is not null and m.grp = g.id and m.left_at is null then return jsonb_build_object('id', m.id, 'token', k, 'name', m.name); end if;
    end if;
    nm := btrim(regexp_replace(coalesce(b ->> 'name', ''), '\s+', ' ', 'g'));
    if char_length(nm) not between 1 and 20 then return jsonb_build_object('error', 'השם צריך להיות באורך 1 עד 20 תווים', 'status', 400); end if;
    if (select count(*) from havuyacht.members x where x.grp = g.id and x.left_at is null) >= g.max_members then return jsonb_build_object('error', 'הקבוצה מלאה', 'status', 400); end if;
    select * into o from havuyacht.members x where x.grp = g.id and lower(x.name) = lower(nm);
    if o.id is not null then return jsonb_build_object('error', 'השם הזה כבר תפוס', 'status', 400, 'taken', case when o.left_at is null and o.id is distinct from g.owner then o.id end); end if;
    tok := coalesce(k, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));
    begin insert into havuyacht.members (grp, name, token_hash) values (g.id, nm, encode(sha256(convert_to(tok, 'UTF8')), 'hex')) returning * into m;
    exception when unique_violation then return jsonb_build_object('error', 'השם הזה כבר תפוס', 'status', 400); end;
    update havuyacht.groups x set owner = m.id where x.id = g.id and x.owner is null;
    return jsonb_build_object('id', m.id, 'token', tok, 'name', m.name);
  end if;
  select * into m from havuyacht.members x where x.token_hash = h and x.left_at is null;
  if m.id is null then return jsonb_build_object('error', 'צריך להצטרף מחדש', 'status', 401); end if;
  select * into g from havuyacht.groups x where x.id = m.grp;
  if a = 'me' then return jsonb_build_object('id', m.id, 'name', m.name, 'admin', g.owner = m.id); end if;
  if a = 'list' then
    return jsonb_build_object(
      'members', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name) || case when x.left_at is null then '{}' else jsonb_build_object('left', true, 'counted', x.counted) end order by x.created_at), '[]') from havuyacht.members x where x.grp = m.grp),
      'admin', g.owner = m.id,
      'backs', case when g.owner = m.id then (select coalesce(jsonb_agg(jsonb_build_object('id', y.id, 'member', y.member, 'pin', y.pin, 'at', y.at) order by y.at), '[]') from havuyacht.backs y join havuyacht.members x on x.id = y.member where x.grp = m.grp and x.left_at is null and y.state = 'wait' and y.at > now() - interval '3 days') else '[]' end,
      'docs', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'body', x.body || jsonb_build_object('by', x.member), 'updated_at', x.updated_at, 'deleted_at', x.deleted_at) order by x.id), '[]') from (select * from havuyacht.docs y where y.grp = m.grp
        -- פרטים אישיים (fill) יוצאים מהשרת רק אל מי שמילא ואל מי שביקש
        and (y.body ->> 'type' is distinct from 'fill' or y.member = m.id or exists (select 1 from havuyacht.docs q where q.grp = m.grp and q.member = m.id and q.body ->> 'type' = 'ask' and q.id::text = y.body ->> 'of'))
        order by y.id limit 1000 offset greatest(0, coalesce((b ->> 'off')::int, 0))) x));
  end if;
  if a = 'put' then
    if jsonb_typeof(b -> 'rows') is distinct from 'array' or jsonb_array_length(b -> 'rows') > 50 then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 400); end if;
    -- קודם בודקים הכל, ורק אחר כך כותבים, כדי שלא יישמר חצי
    for r in select * from jsonb_array_elements(b -> 'rows') loop
      select * into d from havuyacht.docs x where x.id = (r ->> 'id')::uuid;
      if d.id is not null and (d.grp <> m.grp or (d.member <> m.id and not g.shared_edit)) then return jsonb_build_object('error', 'אפשר לשנות רק מה שרשמת בעצמך', 'status', 403); end if;
      if jsonb_typeof(r -> 'body') is distinct from 'object' then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 400); end if;
    end loop;
    for r in select * from jsonb_array_elements(b -> 'rows') loop
      insert into havuyacht.history (id, body) select x.id, x.body from havuyacht.docs x where x.id = (r ->> 'id')::uuid and x.body is distinct from (r -> 'body') - 'by';
      delete from havuyacht.history x where x.id = (r ->> 'id')::uuid and x.n <= (select y.n from havuyacht.history y where y.id = (r ->> 'id')::uuid order by y.n desc offset 10 limit 1);
      insert into havuyacht.docs as x (id, grp, member, body, deleted_at) values ((r ->> 'id')::uuid, m.grp, m.id, (r -> 'body') - 'by', (r ->> 'deleted_at')::timestamptz)
        on conflict (id) do update set body = excluded.body, deleted_at = excluded.deleted_at, updated_at = now() where x.grp = m.grp;
    end loop;
    return '{"ok": true}';
  end if;
  -- מפתח חדש לעצמי: כל טלפון אחר שמחובר בשמי מתנתק, וגם הקישור האישי הישן
  if a = 'rotate' then
    if k is null then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 400); end if;
    update havuyacht.members x set token_hash = kh where x.id = m.id; return '{"ok": true}';
  end if;
  -- ניהול החבורה: רק מי שמנהל, ורק בתוך הקבוצה שלו
  if a in ('rename', 'cut', 'leave', 'unleave', 'yes', 'no') then
    if g.owner is distinct from m.id then return jsonb_build_object('error', 'רק מי שמנהל את החבורה יכול לשנות את זה', 'status', 403); end if;
    if a in ('yes', 'no') then
      select y.* into w from havuyacht.backs y join havuyacht.members x on x.id = y.member where y.id::text = b ->> 'id' and x.grp = m.grp and x.left_at is null and y.state = 'wait' and y.at > now() - interval '3 days';
      if w.id is null then return jsonb_build_object('error', 'הבקשה כבר לא פתוחה', 'status', 400); end if;
      if a = 'no' then update havuyacht.backs y set state = 'no' where y.id = w.id; return '{"ok": true}'; end if;
      -- המפתח מתחלף, ולכן הטלפון הקודם מתנתק באותו רגע
      update havuyacht.members x set token_hash = w.key_hash where x.id = w.member; delete from havuyacht.backs y where y.member = w.member; return '{"ok": true}';
    end if;
    select * into o from havuyacht.members x where x.id::text = b ->> 'id' and x.grp = m.grp for update;
    if o.id is null or (o.id = m.id and a <> 'rename') then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 400); end if;
    if a = 'rename' then
      nm := btrim(regexp_replace(coalesce(b ->> 'name', ''), '\s+', ' ', 'g'));
      if char_length(nm) not between 1 and 20 then return jsonb_build_object('error', 'השם צריך להיות באורך 1 עד 20 תווים', 'status', 400); end if;
      if exists (select 1 from havuyacht.members x where x.grp = m.grp and x.id <> o.id and lower(x.name) = lower(nm)) then return jsonb_build_object('error', 'השם הזה כבר תפוס', 'status', 400); end if;
      update havuyacht.members x set name = nm where x.id = o.id; return '{"ok": true}';
    end if;
    if a = 'unleave' then
      if (select count(*) from havuyacht.members x where x.grp = g.id and x.left_at is null) >= g.max_members then return jsonb_build_object('error', 'הקבוצה מלאה', 'status', 400); end if;
      update havuyacht.members x set left_at = null, counted = false where x.id = o.id; return '{"ok": true}';
    end if;
    -- ניתוק והסרה: מפתח שאף אחד לא מכיר. שום רשומה לא נמחקת
    update havuyacht.members x set token_hash = encode(sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text, 'UTF8')), 'hex'), left_at = case when a = 'leave' then coalesce(x.left_at, now()) else x.left_at end, counted = case when a = 'leave' then coalesce((b ->> 'counted')::boolean, false) else x.counted end where x.id = o.id;
    delete from havuyacht.backs y where y.member = o.id;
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
