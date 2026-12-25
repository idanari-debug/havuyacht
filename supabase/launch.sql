-- ההשקה: צלצול לכולם עשר דקות לפני וברגע עצמו, ושקט על התוכן עד אז. מריצים אחרי push.sql. רק מוסיף: אף טבלה ואף רשומה לא משתנות.
-- לדחות או להקדים: משנים את השעה כאן וגם ב־launch.json. אחרי ההשקה אפשר להשאיר, זה לא עושה כלום.
insert into havuyacht.clock as x (k, v) values ('launch', '2026-12-25T15:00:00+02:00') on conflict (k) do update set v = excluded.v, at = now();
create or replace function havuyacht.launch_at() returns timestamptz language sql stable set search_path = '' as $$ select x.v::timestamptz from havuyacht.clock x where x.k = 'launch' $$;

-- זהה לקודמת, ועוד שני דברים עד ההשקה: מצלצלים רק הצטרפות, חזרה לחשבון, שם וניסיון, והצטרפות מגיעה מיד ולא אחרי חצי שעה
create or replace function havuyacht.tell(who uuid, k text, ti text, bo text, u text, d uuid, ty text, live boolean default true) returns void language plpgsql set search_path = '' as $$ declare m havuyacht.members; pre constant boolean := coalesce(now() < havuyacht.launch_at(), false); begin
  if pre and ty not in ('join', 'back', 'name', 'test', 'launch') then return; end if;
  select * into m from havuyacht.members x where x.id = who and x.left_at is null; if m.id is null or not exists (select 1 from havuyacht.push_subs x where x.member = m.id) then return; end if;
  -- רוח רפאים לא מקבלת התראות על מה שלא פתוח לה
  if m.ghost and ty in ('exp', 'pay', 'poll', 'ask', 'fill', 'gear', 'task', 'shop', 'offer', 'pass', 'claim', 'taken', 'due') then return; end if;
  if k in ('me', 'new', 'money') and not coalesce((m.notes ->> k)::boolean, true) then return; end if;
  if (select count(*) from havuyacht.push_queue q where q.member = m.id and q.at > now() - interval '1 hour') >= 200 then return; end if;
  insert into havuyacht.push_queue (member, kind, typ, title, body, url, doc, alive, due) values (m.id, k, ty, left(ti, 90), left(bo, 160), u, d, live, case when k = 'new' and not pre then coalesce((select min(q.due) from havuyacht.push_queue q where q.member = m.id and q.kind = 'new' and q.sent_at is null), now() + interval '30 minutes') else now() end);
  if k <> 'new' or pre then perform havuyacht.kick(); end if;
end $$;

-- כל צלצול נשלח פעם אחת. איחור של יותר משעה: לא מצלצלים
create or replace function havuyacht.launch_step(at timestamptz default now()) returns void language plpgsql set search_path = '' as $$ declare l timestamptz := havuyacht.launch_at(); s record; begin
  if l is null then return; end if;
  for s in select * from (values ('launch_10', l - interval '10 minutes', l - interval '1 minute', 'עוד עשר דקות', 'היאכטה מוכנה. כדאי להיות ליד הטלפון'), ('launch_0', l, l + interval '1 hour', 'זה נפתח', 'כולם על הסיפון. נכנסים?')) z (key, a, b, ti, bo) loop
    if at >= s.a and at < s.b and not exists (select 1 from havuyacht.clock x where x.k = s.key and x.v = l::text) then
      insert into havuyacht.clock as x (k, v) values (s.key, l::text) on conflict (k) do update set v = excluded.v, at = now();
      perform havuyacht.tell(x.id, 'must', s.ti, s.bo, 'home', null, 'launch') from havuyacht.members x where x.left_at is null;
    end if;
  end loop;
end $$;

-- השעון הקיים, כל חמש דקות. ההשקה ראשונה, ותקלה בה לא עוצרת את השאר
do $do$ begin if to_regprocedure('havuyacht.tick_base()') is null then alter function havuyacht.tick() rename to tick_base; end if; end $do$;
create or replace function havuyacht.tick() returns void language plpgsql set search_path = '' as $$ begin
  begin perform havuyacht.launch_step(); exception when others then raise warning 'havuyacht launch: %', sqlerrm; end; perform havuyacht.tick_base(); end $$;
revoke all on all functions in schema havuyacht from public, anon, authenticated;
