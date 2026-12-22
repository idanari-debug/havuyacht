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
do $$ declare t text; begin foreach t in array array['groups','members','docs','history','fails'] loop execute format('alter table havuyacht.%I enable row level security', t); end loop; end $$;

create or replace function public.havuyacht_call(a text, t text default null, b jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m havuyacht.members; g havuyacht.groups; tok text; r jsonb; d havuyacht.docs; n int;
  h constant text := encode(sha256(convert_to(coalesce(t, ''), 'UTF8')), 'hex');
begin
  if a = 'join' then
    -- עד 30 ניסיונות שגויים בשעה לכל האפליקציה. עם קוד של 12 תווים אין דרך מעשית לנחש
    select count(*) into n from havuyacht.fails f where f.at > now() - interval '1 hour';
    if n >= 30 then return jsonb_build_object('error', 'יותר מדי ניסיונות. כדאי לחכות שעה', 'status', 429); end if;
    select * into g from havuyacht.groups x where x.code_hash = encode(sha256(convert_to(coalesce(b ->> 'code', ''), 'UTF8')), 'hex') for update;
    if g.id is null then
      insert into havuyacht.fails default values; delete from havuyacht.fails f where f.at < now() - interval '1 day';
      return jsonb_build_object('error', 'קוד ההזמנה לא נכון', 'status', 400);
    end if;
    if char_length(btrim(coalesce(b ->> 'name', ''))) not between 1 and 20 then return jsonb_build_object('error', 'השם צריך להיות באורך 1 עד 20 תווים', 'status', 400); end if;
    if (select count(*) from havuyacht.members x where x.grp = g.id) >= g.max_members then return jsonb_build_object('error', 'הקבוצה מלאה', 'status', 400); end if;
    tok := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    begin insert into havuyacht.members (grp, name, token_hash) values (g.id, btrim(b ->> 'name'), encode(sha256(convert_to(tok, 'UTF8')), 'hex')) returning * into m;
    exception when unique_violation then return jsonb_build_object('error', 'השם הזה כבר תפוס', 'status', 400); end;
    return jsonb_build_object('id', m.id, 'token', tok);
  end if;
  select * into m from havuyacht.members x where x.token_hash = h;
  if m.id is null then return jsonb_build_object('error', 'צריך להצטרף מחדש', 'status', 401); end if;
  select * into g from havuyacht.groups x where x.id = m.grp;
  if a = 'me' then return jsonb_build_object('id', m.id, 'name', m.name); end if;
  if a = 'list' then
    return jsonb_build_object(
      'members', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name) order by x.created_at), '[]') from havuyacht.members x where x.grp = m.grp),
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
  return jsonb_build_object('error', 'פעולה לא מוכרת', 'status', 400);
end $$;
revoke all on function public.havuyacht_call(text, text, jsonb) from public, authenticated;
grant execute on function public.havuyacht_call(text, text, jsonb) to anon;
-- פתיחת קבוצה (מריצים בנפרד, והקוד לא נשמר בשום קובץ):
-- insert into havuyacht.groups (code_hash) values (encode(sha256(convert_to('הקוד', 'UTF8')), 'hex'));
