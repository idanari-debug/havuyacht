-- אלבום משותף בגוגל דרייב. החיבור והמפתחות יושבים בסכמה הסגורה, ורק פונקציית השרת havuyacht-photos נוגעת בהם.
-- רק מוסיף טבלאות ופונקציה. לא משנה שום דבר קיים. להריץ אחרי group.sql
create table if not exists havuyacht.photos (grp uuid primary key references havuyacht.groups on delete cascade, client text, secret text, reader text, reader_key text, folder text, refresh text, access text, access_until timestamptz, view text, view_until timestamptz, linked_at timestamptz, state_hash text unique, verifier text, state_at timestamptz);
create table if not exists havuyacht.photos_days (grp uuid not null references havuyacht.groups on delete cascade, day date not null, folder text not null, primary key (grp, day));
-- id: המזהה של הקובץ בדרייב. cid: המזהה שהטלפון נתן, כדי שהעלאה שנקטעה תמשיך ולא תיכנס פעמיים
create table if not exists havuyacht.photos_files (id text primary key, grp uuid not null references havuyacht.groups on delete cascade, member uuid not null references havuyacht.members on delete cascade, cid uuid not null, name text not null, mime text not null, size bigint not null check (size > 0), day date not null, url text, state text not null default 'up' check (state in ('up', 'ok', 'gone')), created_at timestamptz not null default now(), done_at timestamptz, unique (grp, cid));
create index if not exists photos_files_grp on havuyacht.photos_files (grp, day, created_at) where state = 'ok';
alter table havuyacht.photos enable row level security; alter table havuyacht.photos_days enable row level security; alter table havuyacht.photos_files enable row level security;
revoke all on havuyacht.photos, havuyacht.photos_days, havuyacht.photos_files from public, anon, authenticated;

create or replace function public.havuyacht_photos(a text, b jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m havuyacht.members; s havuyacht.photos; f havuyacht.photos_files; own boolean; x text; h constant text := encode(sha256(convert_to(coalesce(b ->> 't', ''), 'UTF8')), 'hex');
begin
  -- פעולות פנימיות של השרת. הפונקציה סגורה לכל מי שאינו השרת
  if a = 'finish' then   -- חזרה מגוגל: המפתח החד־פעמי תקף רבע שעה ונמחק בשימוש
    select * into s from havuyacht.photos y where y.state_hash = encode(sha256(convert_to(coalesce(b ->> 'state', ''), 'UTF8')), 'hex') and y.state_at > now() - interval '15 minutes' for update;
    if s.grp is null then return '{"error":"expired"}'; end if;
    update havuyacht.photos y set state_hash = null, verifier = null where y.grp = s.grp;
    return jsonb_build_object('grp', s.grp, 'client', s.client, 'secret', s.secret, 'verifier', s.verifier, 'reader', s.reader, 'folder', s.folder);
  end if;
  if a = 'linked' then
    select * into s from havuyacht.photos y where y.grp = (b ->> 'grp')::uuid for update;
    if s.folder is distinct from b ->> 'folder' then delete from havuyacht.photos_days y where y.grp = s.grp; end if;
    update havuyacht.photos y set folder = b ->> 'folder', refresh = b ->> 'refresh', access = b ->> 'access', access_until = now() + make_interval(secs => (b ->> 'secs')::int - 120), linked_at = now() where y.grp = s.grp; return '{"ok":true}';
  end if;
  if a = 'token' then update havuyacht.photos y set access = b ->> 'access', access_until = now() + make_interval(secs => (b ->> 'secs')::int - 120), refresh = coalesce(b ->> 'refresh', y.refresh) where y.grp = (b ->> 'grp')::uuid; return '{"ok":true}'; end if;
  if a = 'view' then update havuyacht.photos y set view = b ->> 'view', view_until = now() + make_interval(secs => (b ->> 'secs')::int - 600) where y.grp = (b ->> 'grp')::uuid; return '{"ok":true}'; end if;
  if a = 'broken' then update havuyacht.photos y set refresh = null, access = null where y.grp = (b ->> 'grp')::uuid; return '{"ok":true}'; end if;
  if a = 'day' then   -- שני טלפונים יחד ביום חדש: רק המזהה הראשון נקלט, ושניהם מקבלים אותו
    insert into havuyacht.photos_days (grp, day, folder) values ((b ->> 'grp')::uuid, (b ->> 'day')::date, b ->> 'folder') on conflict do nothing;
    select y.folder into x from havuyacht.photos_days y where y.grp = (b ->> 'grp')::uuid and y.day = (b ->> 'day')::date; return jsonb_build_object('folder', x);
  end if;
  if a = 'url' then update havuyacht.photos_files y set url = b ->> 'url' where y.id = b ->> 'id' and y.state = 'up'; return '{"ok":true}'; end if;
  if a = 'done' then update havuyacht.photos_files y set state = 'ok', url = null, done_at = coalesce(y.done_at, now()) where y.id = b ->> 'id' and y.state = 'up'; return '{"ok":true}'; end if;
  if a = 'gone' then update havuyacht.photos_files y set state = 'gone', url = null where y.id = b ->> 'id'; return '{"ok":true}'; end if;

  -- מכאן: פעולות של חבר, לפי המפתח האישי שלו. מי שהוסר מהחבורה לא נכנס
  select * into m from havuyacht.members y where y.token_hash = h and y.left_at is null;
  if m.id is null then return jsonb_build_object('error', 'צריך להצטרף מחדש', 'status', 401); end if;
  select * into s from havuyacht.photos y where y.grp = m.grp;
  select y.owner = m.id into own from havuyacht.groups y where y.id = m.grp; own := coalesce(own, false);
  if a = 'status' then return jsonb_build_object('linked', s.refresh is not null, 'broken', s.folder is not null and s.refresh is null, 'keys', s.client is not null and s.reader_key is not null, 'owner', own, 'folder', case when own then s.folder end); end if;
  if a in ('keys', 'start') and not own then return jsonb_build_object('error', 'רק מי שמנהל את החבורה יכול לחבר את האלבום', 'status', 403); end if;
  if a = 'keys' then
    if coalesce(b ->> 'client', '') !~ '^[\w.-]+\.apps\.googleusercontent\.com$' or length(coalesce(b ->> 'secret', '')) not between 10 and 200 then return jsonb_build_object('error', 'הקובץ הראשון לא נראה נכון', 'status', 400); end if;
    if coalesce(b ->> 'reader', '') !~ '^[\w.-]+@[\w.-]+\.iam\.gserviceaccount\.com$' or coalesce(b ->> 'reader_key', '') not like ('-----BEGIN ' || 'PRIVATE KEY-----%') or length(b ->> 'reader_key') > 8000 then return jsonb_build_object('error', 'הקובץ השני לא נראה נכון', 'status', 400); end if;
    insert into havuyacht.photos as y (grp, client, secret, reader, reader_key) values (m.grp, b ->> 'client', b ->> 'secret', b ->> 'reader', b ->> 'reader_key')
      on conflict (grp) do update set client = excluded.client, secret = excluded.secret, reader = excluded.reader, reader_key = excluded.reader_key, refresh = null, access = null, view = null, view_until = null;
    return '{"ok":true}';
  end if;
  if a = 'start' then
    if s.client is null then return jsonb_build_object('error', 'קודם צריך להעלות את שני הקבצים', 'status', 400); end if;
    update havuyacht.photos y set state_hash = encode(sha256(convert_to(b ->> 'state', 'UTF8')), 'hex'), verifier = b ->> 'verifier', state_at = now() where y.grp = m.grp;
    return jsonb_build_object('client', s.client);
  end if;
  if s.refresh is null then return jsonb_build_object('error', 'האלבום עוד לא מחובר', 'status', 409, 'kind', 'off'); end if;
  if a = 'list' then return jsonb_build_object('files', (select coalesce(jsonb_agg(jsonb_build_object('id', y.id, 'by', y.member, 'name', y.name, 'mime', y.mime, 'size', y.size, 'day', y.day, 'mine', y.member = m.id) order by y.day, y.created_at), '[]') from havuyacht.photos_files y where y.grp = m.grp and y.state = 'ok')); end if;
  if a = 'open' then
    if b ->> 'mime' !~ '^(image|video)/[\w.+-]{1,60}$' or b ->> 'mime' is null or b ->> 'mime' like '%svg%' then return jsonb_build_object('error', 'אפשר להעלות רק תמונות וסרטונים', 'status', 400); end if;
    if coalesce(b ->> 'size', '') !~ '^\d{1,10}$' or (b ->> 'size')::bigint not between 1 and 4294967296 then return jsonb_build_object('error', 'הקובץ גדול מדי. עד 4 ג׳יגה', 'status', 400); end if;
    if coalesce(b ->> 'day', '') !~ '^20\d\d-\d\d-\d\d$' or coalesce(b ->> 'cid', '') !~ '^[0-9a-f-]{36}$' then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 400); end if;
    insert into havuyacht.photos_files (id, grp, member, cid, name, mime, size, day) values (b ->> 'id', m.grp, m.id, (b ->> 'cid')::uuid, left(coalesce(nullif(regexp_replace(b ->> 'name', '[[:cntrl:]/\\]', '', 'g'), ''), 'קובץ'), 120), b ->> 'mime', (b ->> 'size')::bigint, (b ->> 'day')::date) on conflict (grp, cid) do nothing;
    select * into f from havuyacht.photos_files y where y.grp = m.grp and y.cid = (b ->> 'cid')::uuid;
    if f.member <> m.id then return jsonb_build_object('error', 'בקשה לא תקינה', 'status', 403); end if;
  elsif a in ('file', 'mine') then
    select * into f from havuyacht.photos_files y where y.grp = m.grp and y.id = b ->> 'id';
    if f.id is null then return jsonb_build_object('error', 'הקובץ לא נמצא', 'status', 404); end if;
    if f.member <> m.id then return jsonb_build_object('error', 'כל אחד משנה רק מה שהעלה', 'status', 403); end if;
  elsif a <> 'read' then return jsonb_build_object('error', 'פעולה לא מוכרת', 'status', 400); end if;
  return jsonb_build_object('grp', s.grp, 'client', s.client, 'secret', s.secret, 'refresh', s.refresh, 'access', case when s.access_until > now() then s.access end, 'folder', s.folder, 'by', m.name)
    || case when a = 'read' then jsonb_build_object('reader', s.reader, 'reader_key', s.reader_key, 'view', case when s.view_until > now() then s.view end, 'left', greatest(0, extract(epoch from s.view_until - now()))::int) else jsonb_build_object('file', to_jsonb(f) - 'grp' - 'member') end;
end $$;
revoke all on function public.havuyacht_photos(text, jsonb) from public, anon, authenticated;
grant execute on function public.havuyacht_photos(text, jsonb) to service_role;
