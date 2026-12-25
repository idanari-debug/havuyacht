-- הצבעות שנסגרות לבד ומוכרעות, "על ההגה" (דירוג והכתרה), והתראה שבועית על מה שאף אחד לא לקח. מריצים אחרי launch.sql. רק מוסיף, ואפשר להריץ שוב.
-- ההכרעה וההכתרה הן רשומות רגילות (verdict, helm) שרק השרת כותב: put דוחה אותן. לכן הן מגיעות לכולם, נשמרות במכשיר ונכנסות לגיבוי בלי שום טבלה חדשה.

-- מזהה קבוע לכל הכרעה ולכל שבוע: הרצה כפולה לא יוצרת רשומה שנייה
create or replace function havuyacht.fixed(s text) returns uuid language sql immutable set search_path = '' as $$ select md5('havuyacht ' || s)::uuid $$;
create or replace function havuyacht.iso(t timestamptz) returns text language sql stable set search_path = '' as $$ select to_char(t at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS".000Z"') $$;
-- זמן שכתוב ברשומה. ערך משובש: ריק, ולא שגיאה שמפילה את השעון
create or replace function havuyacht.stamp(s text) returns timestamptz language plpgsql stable set search_path = '' as $$ begin if s ~ '^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$' then return s::timestamptz; end if; return null; exception when others then return null; end $$;

-- ---------- הכרעה ----------
-- סופרים, מכריעים וסוגרים. בתיקו הים מכריע: הגרלה אחת בשרת, ולכן כולם רואים אותה תוצאה. הספירה נשמרת כמו שהייתה ברגע הסגירה, בלי מי בחר מה
create or replace function havuyacht.votes_of(d havuyacht.docs) returns table (m uuid, o int) language sql stable set search_path = '' as $$ select distinct x.member, p.o::int from havuyacht.docs x join havuyacht.members m on m.id = x.member and m.left_at is null and not m.ghost
  cross join lateral (select jsonb_array_elements_text(case when jsonb_typeof(x.body -> 'picks') = 'array' then x.body -> 'picks' else jsonb_build_array(x.body -> 'opt') end) o) p
  where x.grp = d.grp and x.deleted_at is null and x.body ->> 'type' = 'vote' and x.body ->> 'of' = d.id::text and p.o ~ '^\d{1,2}$' and case when p.o ~ '^\d{1,2}$' then p.o::int < jsonb_array_length(d.body -> 'opts') else false end $$;
create or replace function havuyacht.poll_shut(pid uuid, auto boolean default false) returns void language plpgsql set search_path = '' as $$
declare d havuyacht.docs; c int[]; n int; al int; top int; tie int[]; w int; nm text; vid uuid; begin
  select * into d from havuyacht.docs x where x.id = pid and x.deleted_at is null and x.body ->> 'type' = 'poll' for update; if d.id is null or auto and d.body ->> 'closed' = 'true' or havuyacht.waits(d.body) or jsonb_typeof(d.body -> 'opts') is distinct from 'array' then return; end if;
  select count(distinct v.m) into n from havuyacht.votes_of(d) v; select count(*) into al from havuyacht.members m where m.grp = d.grp and m.left_at is null and not m.ghost;
  select array_agg(q.k order by q.i), max(q.k) into c, top from (select i, (select count(*) from havuyacht.votes_of(d) v where v.o = i)::int k from generate_series(0, jsonb_array_length(d.body -> 'opts') - 1) i) q;
  if n > 0 then select array_agg(i - 1 order by i) into tie from generate_subscripts(c, 1) i where c[i] = top; w := tie[1 + floor(random() * array_length(tie, 1))::int]; end if;
  vid := havuyacht.fixed('verdict ' || d.id);
  insert into havuyacht.docs as x (id, grp, member, body) values (vid, d.grp, d.member, jsonb_strip_nulls(jsonb_build_object('type', 'verdict', 'of', d.id, 'at', havuyacht.iso(now()), 'win', w, 'cnt', to_jsonb(c), 'n', n, 'all', al, 'sea', case when array_length(tie, 1) > 1 then true end, 'tie', case when array_length(tie, 1) > 1 then to_jsonb(tie) end)))
    on conflict (id) do update set body = excluded.body, member = excluded.member, deleted_at = null, updated_at = now();
  update havuyacht.docs x set body = x.body || '{"closed":true}', updated_at = now() where x.id = d.id and x.body ->> 'closed' is distinct from 'true';
  if w is null then perform havuyacht.tell(d.member, 'me', 'ההצבעה נסגרה בלי תשובות', coalesce(d.body ->> 'title', ''), d.id::text, d.id, 'poll'); return; end if;
  nm := d.body -> 'opts' ->> w; if jsonb_typeof(d.body -> 'ppl') = 'array' and jsonb_array_length(d.body -> 'ppl') = jsonb_array_length(d.body -> 'opts') then nm := coalesce((select m.name from havuyacht.members m where m.id::text = d.body -> 'ppl' ->> w), nm); end if;
  perform havuyacht.tell(m.id, 'me', case when array_length(tie, 1) > 1 then 'היה תיקו, והים הכריע: ' else 'הוכרע: ' end || nm, coalesce(d.body ->> 'title', ''), 'home', d.id, 'poll') from havuyacht.members m where m.grp = d.grp and m.left_at is null;
end $$;

-- נקרא מ־put. כל הצבעה פתוחה מקבלת זמן סיום. סגרו ביד: מכריעים מיד. closed שחזר מטלפון שלא ראה את הסגירה לא פותח מחדש: רק re חדש פותח
create or replace function havuyacht.poll_put(pid uuid, old jsonb) returns void language plpgsql set search_path = '' as $$ declare d havuyacht.docs; begin
  select * into d from havuyacht.docs x where x.id = pid and x.deleted_at is null and x.body ->> 'type' = 'poll'; if d.id is null then return; end if;
  if d.body ->> 'closed' = 'true' then if old ->> 'closed' is distinct from 'true' then perform havuyacht.poll_shut(pid); end if; return; end if;
  if old ->> 'closed' = 'true' and d.body ->> 're' is not distinct from old ->> 're' and exists (select 1 from havuyacht.docs v where v.id = havuyacht.fixed('verdict ' || pid)) then update havuyacht.docs x set body = x.body || '{"closed":true}', updated_at = now() where x.id = pid; end if;
end $$;

-- השעון: מה שהגיע זמנו נסגר. כולם הצביעו: נסגרת אחרי דקה של שקט, כדי שהאחרון יספיק לתקן או לסמן עוד תשובה. g: רק החבורה הזאת (נקרא גם מ־list, כדי שהצבעה של כמה דקות תיסגר בזמן אצל מי שמסתכל). בלי זמן סיום (הצבעה ישנה, או טלפון שלא התעדכן): 48 שעות מעכשיו
create or replace function havuyacht.polls_step(g uuid default null) returns void language plpgsql set search_path = '' as $$ declare d record; begin
  update havuyacht.docs x set body = x.body || jsonb_build_object('until', havuyacht.iso(now() + interval '48 hours')), updated_at = now() where (g is null or x.grp = g) and x.deleted_at is null and x.body ->> 'type' = 'poll' and x.body ->> 'closed' is distinct from 'true' and not havuyacht.waits(x.body) and havuyacht.stamp(x.body ->> 'until') is null;
  for d in select x.id from havuyacht.docs x where (g is null or x.grp = g) and x.deleted_at is null and x.body ->> 'type' = 'poll' and x.body ->> 'closed' is distinct from 'true' and not havuyacht.waits(x.body) and (havuyacht.stamp(x.body ->> 'until') <= now()
      or not exists (select 1 from havuyacht.members m where m.grp = x.grp and m.left_at is null and not m.ghost and not exists (select 1 from havuyacht.docs v where v.grp = x.grp and v.member = m.id and v.deleted_at is null and v.body ->> 'type' = 'vote' and v.body ->> 'of' = x.id::text))
        and (select max(v.updated_at) from havuyacht.docs v where v.grp = x.grp and v.body ->> 'type' = 'vote' and v.body ->> 'of' = x.id::text) < now() - interval '1 minute') loop
    begin perform havuyacht.poll_shut(d.id, true); exception when others then raise warning 'havuyacht poll_shut: %', sqlerrm; end;
  end loop;
end $$;

-- ---------- על ההגה ----------
-- השבוע מתחיל ונגמר במוצאי שבת ב־20:00. השבוע הראשון נמתח מההשקה עד השבת שאחרי, כדי שלכולם יהיה זמן להכיר
create or replace function havuyacht.week_of(t timestamptz) returns date language sql stable set search_path = '' as $$ select greatest(l - ((extract(dow from l)::int + 1) % 7), date '2026-12-26') from (select ((t at time zone 'Asia/Jerusalem') - interval '20 hours')::date l) z $$;
create or replace function havuyacht.week_end(w date) returns timestamptz language sql stable set search_path = '' as $$ select (w + 7 + time '20:00') at time zone 'Asia/Jerusalem' $$;
-- הניקוד. take לקחת, done לסיים, add להוסיף לרשימות, ask לפתוח הצבעה. לכל סוג תקרה בשבוע, כדי שיהיה שווה לעזור ולא להציף.
-- הצבעה אנונימית לא נספרת בכלל: נקודה הייתה מגלה מי הצביע
create or replace function havuyacht.points(g uuid) returns table (m uuid, w date, k text, p int, at timestamptz) language sql stable set search_path = '' as $$
  with l as (select coalesce(havuyacht.launch_at(), '-infinity'::timestamptz) t), d as (select x.id, x.member, x.body, x.body ->> 'type' ty, x.created_at c, x.updated_at u from havuyacht.docs x where x.grp = g and x.deleted_at is null),
  e as (
    select d.member m, 'take' k, 3 v, d.c at from d join d i on i.id::text = d.body ->> 'of' where d.ty = 'claim' and i.ty in ('gear', 'task') and i.body ->> 'each' is distinct from 'true'
    union all select d.member, 'done', case when i.ty in ('gear', 'task') and i.body ->> 'each' is distinct from 'true' then 3 else 1 end, d.u from d join d i on i.id::text = d.body ->> 'of' where d.ty = 'claim' and d.body ->> 'st' = 'done' and i.ty in ('gear', 'task', 'shop')
    union all select d.member, 'add', 1, d.c from d where d.ty in ('gear', 'task', 'shop')
    union all select d.member, 'exp', 2, d.c from d where d.ty = 'exp'
    union all select d.member, 'ask', 2, d.c from d where d.ty = 'poll' and not havuyacht.waits(d.body)
    union all select d.member, 'vote', 2, d.c from d join d i on i.id::text = d.body ->> 'of' where d.ty = 'vote' and i.ty = 'poll' and i.body ->> 'anon' is distinct from 'true'
    union all select d.member, 'song', 2, d.c from d where d.ty = 'song' union all select d.member, 'reel', 2, d.c from d where d.ty = 'reel'
    union all select d.member, 'say', 1, d.c from d where d.ty in ('say', 'react')
    union all select f.member, 'photo', 1, coalesce(f.done_at, f.created_at) from havuyacht.photos_files f where f.grp = g and f.state = 'ok')
  select e.m, havuyacht.week_of(e.at), e.k, least(sum(e.v), case e.k when 'take' then 30 when 'done' then 30 when 'add' then 5 when 'exp' then 10 when 'ask' then 4 when 'vote' then 10 when 'song' then 8 when 'reel' then 8 when 'say' then 6 else 10 end)::int, max(e.at) from e, l where e.at >= l.t group by 1, 2, 3 $$;
-- טבלה מסודרת: נקודות, ובשוויון מי שלקח וסיים יותר, ואז מי שהגיע לשם קודם. wk ריק: כל הדרך
create or replace function havuyacht.board(g uuid, wk date) returns table (m uuid, p int, parts jsonb) language sql stable set search_path = '' as $$
  select x.id, coalesce(sum(q.p), 0)::int, coalesce(jsonb_object_agg(q.k, q.p) filter (where q.k is not null), '{}') from havuyacht.members x left join (select z.m, z.k, sum(z.p)::int p, max(z.at) at from havuyacht.points(g) z where wk is null or z.w = wk group by 1, 2) q on q.m = x.id
  where x.grp = g and x.left_at is null and not x.ghost group by x.id, x.created_at order by 2 desc, coalesce(sum(q.p) filter (where q.k in ('take', 'done')), 0) desc, max(q.at) nulls last, x.created_at $$;
-- מה שנמסר לאפליקציה, יחד עם הרשימה. שעון ולא סוד: את אותן פעולות כולם כבר רואים
create or replace function havuyacht.rank(g uuid) returns jsonb language sql stable set search_path = '' as $$ select jsonb_build_object('end', havuyacht.iso(havuyacht.week_end(havuyacht.week_of(now()))), 'week', (select coalesce(jsonb_agg(jsonb_build_object('id', b.m, 'p', b.p, 'k', b.parts)), '[]') from havuyacht.board(g, havuyacht.week_of(now())) b), 'way', (select coalesce(jsonb_agg(jsonb_build_object('id', b.m, 'p', b.p, 'k', b.parts)), '[]') from havuyacht.board(g, null) b)) $$;
-- ההכתרה. at: לבדיקות בלבד. שבוע שאף אחד לא הגיע בו לחמש נקודות עובר בלי הכתרה. way: מצטיין הדרך, פעם אחת, בצהרי יום ההפלגה
create or replace function havuyacht.crown(g uuid, w date, way boolean default false) returns void language plpgsql set search_path = '' as $$ declare b record; id1 uuid := havuyacht.fixed(case when way then 'way ' else 'helm ' || w || ' ' end || g); begin
  if exists (select 1 from havuyacht.docs x where x.id = id1) then return; end if; select * into b from havuyacht.board(g, case when way then null else w end) limit 1; if b.m is null or b.p < 5 then return; end if;
  insert into havuyacht.docs (id, grp, member, body) values (id1, g, b.m, jsonb_build_object('type', 'helm', 'at', havuyacht.iso(now()), 'week', w, 'way', way, 'p', b.p, 'board', (select jsonb_object_agg(z.m, z.p) from havuyacht.board(g, case when way then null else w end) z where z.p > 0)));
  perform havuyacht.tell(x.id, 'me', case when x.id = b.m then case when way then 'מצטיין הדרך: זה הכתר שלך' else 'ההגה שלך השבוע' end when way then 'מצטיין הדרך: ' || (select m.name from havuyacht.members m where m.id = b.m) else (select m.name from havuyacht.members m where m.id = b.m) || ' על ההגה השבוע' end, case when x.id = b.m then b.p || ' נקודות. הדמות שלך מחכה ליד ההגה' else 'נכנסים לראות את ההכתרה' end, 'home', id1, 'helm') from havuyacht.members x where x.grp = g and x.left_at is null;
end $$;
create or replace function havuyacht.helm_step(at timestamptz default now()) returns void language plpgsql set search_path = '' as $$ declare g uuid; w date; sail constant timestamptz := '2027-06-12T12:00:00+03:00'; begin
  for g in select x.id from havuyacht.groups x loop
    -- השבוע שהסתיים. איחור של יותר מיומיים (השרת היה כבוי): מדלגים, כדי שלא יוכתר מישהו באמצע השבוע
    w := havuyacht.week_of(at) - 7; if w >= date '2026-12-26' and at < havuyacht.week_end(w) + interval '2 days' then perform havuyacht.crown(g, w); end if;
    if at >= sail and at < sail + interval '3 days' then perform havuyacht.crown(g, date '2027-06-12', true); end if;
  end loop;
end $$;

-- ---------- פעם בשבוע: מה שאף אחד לא לקח ----------
-- חמישי ב־18:00, התראה אחת. הכל נלקח? שקט
create or replace function havuyacht.nag_step(at timestamptz default now()) returns void language plpgsql set search_path = '' as $$ declare l timestamp := at at time zone 'Asia/Jerusalem'; g uuid; n int; t text; begin
  if extract(dow from l) <> 4 or extract(hour from l) not between 18 and 21 or exists (select 1 from havuyacht.clock x where x.k = 'nag' and x.v = l::date::text) then return; end if;
  insert into havuyacht.clock as x (k, v) values ('nag', l::date::text) on conflict (k) do update set v = excluded.v, at = now();
  for g in select x.id from havuyacht.groups x loop
    select count(*), string_agg(q.ti, ', ' order by q.r) filter (where q.r <= 3) into n, t from (select btrim(d.body ->> 'title') ti, row_number() over (order by d.body ->> 'due' nulls last, d.created_at desc) r from havuyacht.docs d where d.grp = g and d.deleted_at is null and d.body ->> 'type' in ('gear', 'task') and d.body ->> 'each' is distinct from 'true'
      and (select count(*) from havuyacht.docs c join havuyacht.members m on m.id = c.member and m.left_at is null and not m.ghost where c.grp = g and c.deleted_at is null and c.body ->> 'type' = 'claim' and c.body ->> 'of' = d.id::text) < greatest(1, case when d.body ->> 'need' ~ '^\d{1,3}$' then (d.body ->> 'need')::int else 1 end)) q;
    if n > 0 then perform havuyacht.tell(m.id, 'me', case when n = 1 then 'דבר אחד עוד מחכה למישהו' else n || ' דברים עוד מחכים למישהו' end, t || case when n > 3 then ' ועוד ' || (n - 3) else '' end, 'lists', null, 'due') from havuyacht.members m where m.grp = g and m.left_at is null; end if;
  end loop;
end $$;

-- השעון הקיים, כל חמש דקות. כל חלק לבד: תקלה באחד לא עוצרת את האחרים
create or replace function havuyacht.tick() returns void language plpgsql set search_path = '' as $$ begin
  begin perform havuyacht.launch_step(); exception when others then raise warning 'havuyacht launch: %', sqlerrm; end;
  begin perform havuyacht.polls_step(); exception when others then raise warning 'havuyacht polls: %', sqlerrm; end;
  begin perform havuyacht.helm_step(); exception when others then raise warning 'havuyacht helm: %', sqlerrm; end;
  begin perform havuyacht.nag_step(); exception when others then raise warning 'havuyacht nag: %', sqlerrm; end;
  perform havuyacht.tick_base(); end $$;
revoke all on all functions in schema havuyacht from public, anon, authenticated;
-- הצבעות כל דקה, כי אפשר לפתוח גם הצבעה של כמה דקות. השאר נשאר כל חמש
do $$ begin if exists (select 1 from pg_extension where extname = 'pg_cron') then execute $q$select cron.schedule('havuyacht-polls', '* * * * *', 'select havuyacht.polls_step()')$q$; end if; end $$;
