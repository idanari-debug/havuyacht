-- התראות לטלפון. מריצים אחרי group.sql. מי מקבל, מה כתוב ומתי נקבע כאן. הפונקציה havuyacht-push רק מצפינה ושולחת.
-- המפתח הפרטי נוצר בפונקציה ונשמר כאן, בטבלה סגורה. הוא לא מופיע בשום קובץ ולא יוצא לאפליקציה.
create table if not exists havuyacht.push_keys (one boolean primary key default true check (one), pub text not null, priv jsonb not null);
create table if not exists havuyacht.push_queue (n bigint generated always as identity primary key, member uuid not null references havuyacht.members on delete cascade, kind text not null, typ text not null, title text not null, body text not null, url text not null, doc uuid, alive boolean not null default true, at timestamptz not null default now(), due timestamptz not null, lock_until timestamptz, tries int not null default 0, sent_at timestamptz);
create index if not exists push_queue_due on havuyacht.push_queue (due) where sent_at is null;
alter table havuyacht.push_keys enable row level security; alter table havuyacht.push_queue enable row level security;

-- שעות שקט: 23:00 עד 8:00, לפי שעון ישראל (זהה ליוון). מה שמחכה נשלח בבוקר
create or replace function havuyacht.quiet(notes jsonb, at timestamptz default now()) returns boolean language sql stable set search_path = '' as $$ select coalesce((notes ->> 'quiet')::boolean, true) and (extract(hour from at at time zone 'Asia/Jerusalem') >= 23 or extract(hour from at at time zone 'Asia/Jerusalem') < 8) $$;
create or replace function havuyacht.kick() returns void language plpgsql set search_path = '' as $$ begin
  if current_setting('havuyacht.kicked', true) = pg_catalog.txid_current()::text then return; end if; perform pg_catalog.set_config('havuyacht.kicked', pg_catalog.txid_current()::text, true);
  if exists (select 1 from pg_catalog.pg_extension where extname = 'pg_net') then execute $q$select net.http_post(url := 'https://nxhxxujhcvvbbrydjopl.supabase.co/functions/v1/havuyacht-push', body := '{"a":"run"}'::jsonb)$q$; end if;
end $$;
-- רישום התראה לאדם אחד. סוגים: me נוגע אליי · money כסף · new מקובץ, חצי שעה אחרי הראשון · must, test תמיד
create or replace function havuyacht.tell(who uuid, k text, ti text, bo text, u text, d uuid, ty text, live boolean default true) returns void language plpgsql set search_path = '' as $$ declare m havuyacht.members; begin
  select * into m from havuyacht.members x where x.id = who and x.left_at is null; if m.id is null or not exists (select 1 from havuyacht.push_subs x where x.member = m.id) then return; end if;
  -- רוח רפאים לא מקבלת התראות על מה שלא פתוח לה
  if m.ghost and ty in ('exp', 'pay', 'poll', 'ask', 'fill', 'gear', 'task', 'shop', 'offer', 'pass', 'claim', 'taken', 'due') then return; end if;
  if k in ('me', 'new', 'money') and not coalesce((m.notes ->> k)::boolean, true) then return; end if;
  if (select count(*) from havuyacht.push_queue q where q.member = m.id and q.at > now() - interval '1 hour') >= 200 then return; end if;
  insert into havuyacht.push_queue (member, kind, typ, title, body, url, doc, alive, due) values (m.id, k, ty, left(ti, 90), left(bo, 160), u, d, live, case when k = 'new' then coalesce((select min(q.due) from havuyacht.push_queue q where q.member = m.id and q.kind = 'new' and q.sent_at is null), now() + interval '30 minutes') else now() end);
  if k <> 'new' then perform havuyacht.kick(); end if;
end $$;
create or replace function havuyacht.sum(c numeric, cur text) returns text language sql immutable set search_path = '' as $$ select to_char(c / 100, case when c % 100 = 0 then 'FM999,999,990' else 'FM999,999,990.00' end) || case when cur = 'ILS' then ' ₪' else ' €' end $$;
-- מי נמצא בהוצאה: המשתתפים ומי ששילם. "כולם" הם מי שבחבורה עכשיו
create or replace function havuyacht.in_exp(b jsonb, g uuid) returns setof uuid language sql stable set search_path = '' as $$
  select x.id from havuyacht.members x where x.grp = g and x.left_at is null and b is not null and (x.id::text = b ->> 'payer' or case when b ->> 'who' = 'all' then not coalesce(b -> 'not' ? x.id::text, false) else coalesce(b -> 'ids' ? x.id::text, false) or coalesce((b -> 'raw' ->> x.id::text)::numeric, (b -> 'amt' ->> x.id::text)::numeric, 0) > 0 end) $$;

-- הצבעה חדשה מצלצלת פעם אחת בלבד, מיד או בשעה שתוזמנה. ההרשמה בשעון (poll_מזהה) מונעת צלצול כפול
create or replace function havuyacht.poll_ring(d havuyacht.docs) returns void language plpgsql set search_path = '' as $$ begin
  insert into havuyacht.clock (k, v) values ('poll_' || d.id, coalesce(d.body ->> 'open', '')) on conflict (k) do nothing; if not found then return; end if;
  perform havuyacht.tell(x.id, 'me', 'הצבעה חדשה' || case when d.body ->> 'mins' ~ '^\d{1,3}$' and d.body ->> 'until' ~ '^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$' and (d.body ->> 'mins')::int <= 300 then ', עד ' || to_char((d.body ->> 'until')::timestamptz at time zone 'Asia/Jerusalem', 'HH24:MI') else '' end, coalesce(nullif(btrim(d.body ->> 'title'), ''), 'בלי שם'), d.id::text, d.id, 'poll') from havuyacht.members x where x.grp = d.grp and x.id <> d.member and x.left_at is null;
end $$;
-- הצבעות שהגיעה השעה שלהן. נקרא מהשעון, כל חמש דקות. איחור של יותר מיממה: לא מצלצלים
create or replace function havuyacht.poll_step() returns void language plpgsql set search_path = '' as $$ declare d havuyacht.docs; begin
  for d in select x.* from havuyacht.docs x where x.deleted_at is null and x.body ->> 'type' = 'poll' and x.body ->> 'open' ~ '^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$' and not havuyacht.waits(x.body) and not coalesce(x.body ->> 'closed' = 'true', false) and x.body ->> 'open' > to_char((now() - interval '1 day') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') and not exists (select 1 from havuyacht.clock c where c.k = 'poll_' || x.id) loop perform havuyacht.poll_ring(d); end loop;
end $$;

create or replace function havuyacht.notify(id uuid, old jsonb, was_deleted boolean, actor uuid) returns void language plpgsql set search_path = '' as $$
declare d havuyacht.docs; b jsonb; t text; me text; i havuyacht.docs; fresh constant boolean := old is null; gone boolean; ti text; it text; amt text;
begin
  select * into d from havuyacht.docs x where x.id = notify.id; b := d.body; t := b ->> 'type'; gone := d.deleted_at is not null; select x.name into me from havuyacht.members x where x.id = actor;
  if gone and (fresh or was_deleted) then return; end if;
  ti := coalesce(nullif(btrim(b ->> 'title'), ''), 'בלי שם');
  if t = 'exp' then
    amt := havuyacht.sum(coalesce((b ->> 'cents')::numeric, (b ->> 'eur')::numeric, 0), coalesce(b ->> 'cur', 'EUR'));
    if not fresh and not gone and not was_deleted and (b - 'icon' - 'eur') = (old - 'icon' - 'eur') then return; end if;
    perform havuyacht.tell(p, 'money', case when gone then 'הוצאה נמחקה: ' when fresh or was_deleted then 'הוצאה חדשה: ' else 'הוצאה עודכנה: ' end || ti, amt || case when gone then '' when b ->> 'payer' = 'kitty' then ', שולם מהקופה' else coalesce(', שולם על ידי ' || (select x.name from havuyacht.members x where x.id::text = b ->> 'payer'), '') end, case when gone then 'money' else d.id::text end, d.id, t, not gone)
      from (select havuyacht.in_exp(b, d.grp) p union select havuyacht.in_exp(old, d.grp)) z where p <> actor; return;
  end if;
  if t = 'pay' then
    if not fresh and not gone and not was_deleted and b = old then return; end if;
    amt := case when b ? 'ils' then havuyacht.sum((b ->> 'ils')::numeric, 'ILS') else havuyacht.sum(coalesce((b ->> 'eur')::numeric, 0), 'EUR') end;
    perform havuyacht.tell(x.id, 'money', case when gone then 'העברה נמחקה: ' when fresh or was_deleted then 'העברה נרשמה: ' else 'העברה עודכנה: ' end || amt, case when b ->> 'from' = x.id::text then 'ממך אל ' || me else 'מאת ' || me || ' אליך' end, 'money', d.id, t, not gone) from havuyacht.members x where x.grp = d.grp and x.id <> actor and x.id::text in (b ->> 'from', b ->> 'to'); return;
  end if;
  if b ? 'of' and b ->> 'of' ~ '^[0-9a-f-]{36}$' then select * into i from havuyacht.docs x where x.id = (b ->> 'of')::uuid and x.grp = d.grp and x.deleted_at is null; end if;
  it := coalesce(nullif(btrim(i.body ->> 'title'), ''), case when i.body ->> 'type' = 'reel' then 'הסרטון שלך' else '' end);
  -- פריט שמישהו לקח ונמחק, או משימה שהתאריך שלה זז: רק למי שלקח
  if t in ('gear', 'task') and (gone or not fresh and b ->> 'due' is distinct from old ->> 'due') then
    perform havuyacht.tell(x.member, 'me', case when gone then 'ירד מהרשימה: ' else 'התאריך השתנה: ' end || ti, case when gone then 'זה היה ברשימה שלך, וכבר לא נחוץ' else coalesce('עד ' || to_char((b ->> 'due')::date, 'DD.MM'), 'בלי תאריך יעד') end, case when gone then 'lists' else d.id::text end, d.id, 'taken', not gone) from (select distinct y.member from havuyacht.docs y where y.grp = d.grp and y.deleted_at is null and y.body ->> 'type' = 'claim' and y.body ->> 'of' = d.id::text and y.member <> actor and coalesce(y.body ->> 'st', '') <> 'done') x; return;
  end if;
  -- מה קורה עם מה שהוספתי: נלקח, נסגר או חזר לרשימה
  if t = 'claim' and i.id is not null and i.member <> actor and not coalesce((i.body ->> 'each')::boolean, false) then
    if gone and i.body ->> 'type' <> 'reel' then perform havuyacht.tell(i.member, 'new', 'חזר לרשימה: ' || it, 'מאת ' || me, i.id::text, d.id, 'taken', false);
    elsif not gone and (fresh or b ->> 'st' = 'done' and old ->> 'st' is distinct from 'done') then perform havuyacht.tell(i.member, 'new', case when i.body ->> 'type' = 'reel' then 'הצטרפות לרעיון שהעלית' when b ->> 'st' = 'done' then case when i.body ->> 'type' = 'gear' then 'כבר ארוז: ' else 'בוצע: ' end || it else 'יש מי ש' || case when i.body ->> 'type' = 'gear' then 'מביא: ' else 'עושה: ' end || it end, case when i.body ->> 'type' = 'reel' or b ->> 'st' = 'done' then 'על ידי ' || me else me || case when i.body ->> 'type' = 'gear' then ': אני אביא' else ': אני אעשה' end end, i.id::text, d.id, 'taken'); end if;
  end if;
  if gone then return; end if;
  -- מתוזמנת: שקט עד השעה שלה. נפתחה ביד לפני הזמן: מצלצלים כמו חדשה
  if t = 'poll' and havuyacht.waits(b) then return; end if;
  if t = 'poll' and (fresh or havuyacht.waits(old)) then perform havuyacht.poll_ring(d); return; end if;
  if t = 'poll' and not fresh and (coalesce((old ->> 'closed')::boolean, false) and not coalesce((b ->> 'closed')::boolean, false) or b -> 'opts' is distinct from old -> 'opts') then perform havuyacht.tell(x.id, 'me', case when b -> 'opts' is distinct from old -> 'opts' then 'ההצבעה השתנתה' else 'ההצבעה נפתחה שוב' end, ti, d.id::text, d.id, t) from havuyacht.members x where x.grp = d.grp and x.id <> actor; return; end if;
  if not fresh then return; end if;
  if t = 'ask' then perform havuyacht.tell(x.id, 'me', 'בקשת פרטים מאת ' || me, ti, d.id::text, d.id, t) from havuyacht.members x where x.grp = d.grp and x.id <> actor;
  elsif t in ('song', 'reel', 'gear', 'task', 'shop', 'photo') then perform havuyacht.tell(x.id, 'new', case t when 'song' then 'שיר חדש: ' || ti when 'reel' then 'סרטון חדש בפיד' when 'photo' then 'תמונה חדשה באלבום' when 'task' then 'משימה חדשה: ' || ti when 'shop' then 'נוסף לסופר: ' || ti else 'נוסף לציוד: ' || ti end, case when t = 'reel' then coalesce(nullif(b ->> 'note', '') || ' · ', '') else '' end || 'מאת ' || me, d.id::text, d.id, t) from havuyacht.members x where x.grp = d.grp and x.id <> actor;
  elsif t = 'plist' then perform havuyacht.tell(x.id, 'new', 'יש פלייליסט משותף ב' || case when b ->> 'app' = 'spotify' then 'ספוטיפיי' else 'אפל מיוזיק' end, 'אפשר לשמוע את כל השירים', 'music', d.id, t) from havuyacht.members x where x.grp = d.grp and x.id <> actor;
  elsif i.id is null then return;
  elsif t = 'offer' then perform havuyacht.tell(x.id, 'me', 'בקשה אישית: ' || coalesce(i.body ->> 'title', ''), 'מאת ' || me || '. אפשר להסכים או לסרב', i.id::text, d.id, t) from havuyacht.members x where x.grp = d.grp and x.id <> actor and x.id::text = b ->> 'to';
  elsif t = 'pass' and i.member <> actor then perform havuyacht.tell(i.member, 'me', 'לא הפעם', me || ': ' || coalesce((select x.body ->> 'title' from havuyacht.docs x where x.id::text = i.body ->> 'of' and x.grp = d.grp), ''), coalesce(i.body ->> 'of', 'home'), d.id, t);
  elsif t = 'claim' then
    perform havuyacht.tell(x.member, 'me', 'יש תשובה: כן', me || ': ' || coalesce(i.body ->> 'title', ''), i.id::text, d.id, t) from (select distinct y.member from havuyacht.docs y where y.grp = d.grp and y.deleted_at is null and y.body ->> 'type' = 'offer' and y.body ->> 'of' = i.id::text and y.body ->> 'to' = actor::text and y.member <> actor) x;
  elsif t = 'say' then perform havuyacht.tell(x.member, 'me', 'תגובה מאת ' || me, coalesce(b ->> 't', ''), i.id::text, d.id, t) from (select i.member union select y.member from havuyacht.docs y where y.grp = d.grp and y.deleted_at is null and y.body ->> 'type' = 'say' and y.body ->> 'of' = i.id::text) x where x.member <> actor;
  elsif t = 'react' and i.member <> actor then perform havuyacht.tell(i.member, 'new', me || ' ' || coalesce(b ->> 'e', ''), coalesce('על ' || nullif(i.body ->> 'title', ''), 'על הסרטון שלך'), i.id::text, d.id, t);
  elsif t = 'shot' and i.member <> actor then perform havuyacht.tell(i.member, 'new', 'צילמנו את הרעיון שהעלית', 'סומן על ידי ' || me, i.id::text, d.id, t);
  elsif t = 'fill' and i.member <> actor then perform havuyacht.tell(i.member, 'me', 'התקבלו פרטים', me || ': ' || coalesce(i.body ->> 'title', ''), i.id::text, d.id, t);
  end if;
end $$;

-- קיבוץ: שורה אחת שאומרת כמה דברים חדשים יש ומאיזה סוג
create or replace function havuyacht.digest(l text[]) returns text language sql immutable set search_path = '' as $$
  select string_agg(case when c = 1 then one else c || ' ' || many end, ', ' order by o) from (select case when t in ('gear', 'task', 'shop') then 'list' when t in ('join', 'song', 'reel', 'photo', 'react', 'exp', 'pay', 'poll', 'say', 'offer', 'back', 'ask', 'claim', 'pass', 'fill', 'name', 'taken', 'shot', 'plist', 'due') then t else 'other' end k, count(*) c from unnest(l) t group by 1) z
  join (values (1, 'join', 'הצטרפות אחת', 'הצטרפויות'), (2, 'song', 'שיר אחד', 'שירים'), (3, 'reel', 'סרטון אחד', 'סרטונים'), (4, 'photo', 'תמונה אחת', 'תמונות'), (5, 'list', 'פריט אחד ברשימות', 'פריטים ברשימות'), (6, 'react', 'תגובה אחת', 'תגובות'), (7, 'exp', 'הוצאה אחת', 'הוצאות'), (8, 'pay', 'העברה אחת', 'העברות'), (9, 'poll', 'הצבעה אחת', 'הצבעות'), (10, 'say', 'תגובה כתובה אחת', 'תגובות כתובות'), (11, 'offer', 'בקשה אישית אחת', 'בקשות אישיות'), (12, 'back', 'בקשה לחזור', 'בקשות לחזור'), (13, 'ask', 'בקשת פרטים', 'בקשות פרטים'), (14, 'claim', 'בקשה שהתקבלה', 'בקשות שהתקבלו'), (15, 'pass', 'בקשה שנענתה בלא', 'בקשות שנענו בלא'), (16, 'fill', 'תשובה אחת', 'תשובות'), (17, 'name', 'שינוי שם', 'שינויי שם'), (18, 'taken', 'עדכון על פריט', 'עדכונים על פריטים'), (19, 'shot', 'סרטון שצולם', 'סרטונים שצולמו'), (20, 'plist', 'פלייליסט משותף', 'פלייליסטים'), (21, 'due', 'תזכורת אחת', 'תזכורות'), (99, 'other', 'עדכון אחד', 'עדכונים')) n (o, k, one, many) using (k) $$;

-- רק הפונקציה בשרת מגיעה לכאן
create or replace function public.havuyacht_push(a text, b jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare out jsonb := '[]'; m record; q record; begin
  if a = 'key' then
    if b ? 'pub' then insert into havuyacht.push_keys (pub, priv) values (b ->> 'pub', b -> 'priv') on conflict do nothing; end if;
    return (select jsonb_build_object('pub', x.pub, 'priv', x.priv) from havuyacht.push_keys x);
  end if;
  if a = 'take' then
    delete from havuyacht.push_queue x where x.sent_at < now() - interval '3 days' or x.tries >= 6 and x.sent_at is null or x.at < now() - interval '2 days' and x.sent_at is null;
    delete from havuyacht.push_queue x where x.sent_at is null and x.alive and x.doc is not null and not exists (select 1 from havuyacht.docs y where y.id = x.doc and y.deleted_at is null);
    for m in select distinct on (x.id) x.id, x.notes from havuyacht.members x join havuyacht.push_queue y on y.member = x.id where x.left_at is null and y.sent_at is null and y.due <= now() and (y.lock_until is null or y.lock_until < now()) and (y.kind = 'test' or not havuyacht.quiet(x.notes)) limit 40 loop
      perform 1 from havuyacht.members x where x.id = m.id for update skip locked; if not found then continue; end if;
      -- עד שלוש התראות אישיות נשלחות אחת אחת. יותר מזה, או דברים חדשים, מתאחדים להתראה אחת
      for q in with d as (select y.*, count(*) filter (where y.kind not in ('new', 'test')) over () c from havuyacht.push_queue y where y.member = m.id and y.sent_at is null and y.due <= now() and (y.lock_until is null or y.lock_until < now()) and (y.kind = 'test' or not havuyacht.quiet(m.notes)))
        select array_agg(d.n order by d.n) ns, count(*) c, array_agg(d.typ) typs, min(d.title) title, min(d.body) body, min(d.url) url, count(distinct d.url) us, bool_or(d.kind = 'new') isnew from d group by case when d.kind = 'new' then 'new' when d.kind <> 'test' and d.c > 3 then 'many' else d.n::text end order by min(d.n) loop
        update havuyacht.push_queue y set lock_until = now() + interval '2 minutes', tries = y.tries + 1 where y.n = any (q.ns);
        out := out || jsonb_build_object('ns', q.ns, 'title', case when q.c = 1 then q.title when q.isnew then 'חדש על הסיפון' else 'מה שקרה בינתיים' end, 'body', case when q.c = 1 then q.body else havuyacht.digest(q.typs) end, 'url', case when q.us = 1 then q.url else 'home' end, 'tag', case when q.c = 1 then 'n' || q.ns[1] else 'g' || q.ns[1] end, 'subs', (select coalesce(jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)), '[]') from havuyacht.push_subs s where s.member = m.id));
      end loop;
    end loop; return out;
  end if;
  if a = 'done' then update havuyacht.push_queue x set sent_at = now() where x.n in (select v::bigint from jsonb_array_elements_text(b -> 'ns') v); return '{"ok": true}'; end if;
  if a = 'later' then update havuyacht.push_queue x set lock_until = null, due = now() + interval '5 minutes' * x.tries where x.n in (select v::bigint from jsonb_array_elements_text(b -> 'ns') v); return '{"ok": true}'; end if;
  if a = 'gone' then delete from havuyacht.push_subs x where x.endpoint = b ->> 'endpoint'; return '{"ok": true}'; end if;
  return null;
end $$;
revoke all on function public.havuyacht_push(text, jsonb) from public, anon, authenticated; grant execute on function public.havuyacht_push(text, jsonb) to service_role;
-- זיכרון קטן לשעון: מתי ביקשנו שער, ומתי נשלחו תזכורות
create table if not exists havuyacht.clock (k text primary key, v text not null, at timestamptz not null default now());
alter table havuyacht.clock enable row level security;
-- שער האירו של הבנק המרכזי האירופי. מבקשים כל שש שעות, ואוספים את התשובה בסיבוב הבא
create or replace function havuyacht.rate_step() returns void language plpgsql set search_path = '' as $$ declare c havuyacht.clock; st int; tx text; j jsonb; n bigint; begin
  if to_regclass('net._http_response') is null then return; end if; select * into c from havuyacht.clock x where x.k = 'rate';
  if c.v is not null and c.v <> '' then
    execute 'select status_code, content::text from net._http_response where id = $1' into st, tx using c.v::bigint;
    if st = 200 then j := tx::jsonb; if (j -> 'rates' ->> 'ILS')::numeric between 2 and 7 and (j ->> 'date')::date between current_date - 15 and current_date + 1 then insert into havuyacht.rates as r (day, v) values ((j ->> 'date')::date, round((j -> 'rates' ->> 'ILS')::numeric * 10000)::int) on conflict (day) do update set v = excluded.v, at = now(); end if; end if;
    if st is not null or c.at < now() - interval '20 minutes' then update havuyacht.clock x set v = '' where x.k = 'rate'; end if;
  end if;
  if c.k is null or c.at < now() - interval '6 hours' then
    execute $q$select net.http_get(url := 'https://api.frankfurter.dev/v1/latest?base=EUR&symbols=ILS')$q$ into n;
    insert into havuyacht.clock as x (k, v) values ('rate', n::text) on conflict (k) do update set v = excluded.v, at = now();
  end if;
end $$;
-- תזכורות, פעם ביום בעשר בבוקר: משימה עד מחר, והצבעה שנסגרת ביממה הקרובה למי שעוד לא ענה
create or replace function havuyacht.remind(today date) returns void language plpgsql set search_path = '' as $$ begin
  perform havuyacht.tell(m.id, 'me', 'עד מחר: ' || coalesce(d.body ->> 'title', ''), case when k.mine then 'משימה ברשימה שלך' else 'עוד אין מי שיעשה' end, d.id::text, d.id, 'due')
    from havuyacht.docs d join havuyacht.members m on m.grp = d.grp and m.left_at is null
    cross join lateral (select coalesce(bool_or(y.member = m.id and y.body ->> 'st' is distinct from 'done'), false) mine, count(*) c from havuyacht.docs y join havuyacht.members z on z.id = y.member and z.left_at is null and not z.ghost where y.grp = d.grp and y.deleted_at is null and y.body ->> 'type' = 'claim' and y.body ->> 'of' = d.id::text) k
    where d.deleted_at is null and d.body ->> 'type' = 'task' and d.body ->> 'due' = (today + 1)::text and (k.mine or k.c = 0);
  perform havuyacht.tell(m.id, 'me', 'ההצבעה נסגרת בקרוב', coalesce(d.body ->> 'title', '') || '. עוד אין תשובה ממך', d.id::text, d.id, 'due')
    from havuyacht.docs d join havuyacht.members m on m.grp = d.grp and m.left_at is null and m.id <> d.member
    where d.deleted_at is null and d.body ->> 'type' = 'poll' and not coalesce((d.body ->> 'closed')::boolean, false) and not havuyacht.waits(d.body) and d.body ->> 'until' ~ '^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$' and d.body ->> 'until' > to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') and d.body ->> 'until' <= to_char((now() + interval '24 hours') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') and d.created_at < now() - interval '3 hours'
    and not exists (select 1 from havuyacht.docs v where v.grp = d.grp and v.member = m.id and v.deleted_at is null and v.body ->> 'type' = 'vote' and v.body ->> 'of' = d.id::text);
end $$;
-- השעון: כל חמש דקות. תקלה בחלק אחד לא עוצרת את האחרים, והפונקציה ששולחת מתעוררת רק אם יש מה לשלוח
create or replace function havuyacht.tick() returns void language plpgsql set search_path = '' as $$ declare l timestamp := now() at time zone 'Asia/Jerusalem'; begin
  begin perform havuyacht.rate_step(); exception when others then raise warning 'havuyacht rate: %', sqlerrm; update havuyacht.clock x set v = '' where x.k = 'rate'; end;
  begin perform havuyacht.poll_step(); exception when others then raise warning 'havuyacht poll: %', sqlerrm; end;
  if extract(hour from l) between 10 and 20 and not exists (select 1 from havuyacht.clock x where x.k = 'remind' and x.v = l::date::text) then
    insert into havuyacht.clock as x (k, v) values ('remind', l::date::text) on conflict (k) do update set v = excluded.v, at = now();
    begin perform havuyacht.remind(l::date); exception when others then raise warning 'havuyacht remind: %', sqlerrm; end;
  end if;
  if exists (select 1 from havuyacht.push_queue y join havuyacht.members x on x.id = y.member where y.sent_at is null and y.due <= now() and (y.lock_until is null or y.lock_until < now()) and (y.kind = 'test' or not havuyacht.quiet(x.notes))) then perform havuyacht.kick(); end if; end $$;
revoke all on all functions in schema havuyacht from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_extension where extname = 'pg_cron') then execute $q$select cron.schedule('havuyacht-push', '*/5 * * * *', 'select havuyacht.tick()')$q$; end if; end $$;
