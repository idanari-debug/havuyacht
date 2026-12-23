-- התראות: מי מקבל, מה, מתי, ומה חסום. רץ אחרי group.sql ו־push.sql
do $$
declare bad text := ''; g uuid; A text; B text; C text; kA text := repeat('a1', 32); kB text := repeat('b1', 32); kC text := repeat('c1', 32); j jsonb; o text; cnt int; v text;
begin
  insert into havuyacht.groups (code_hash) values (encode(sha256('PUSHCODE1234'), 'hex')) returning id into g;
  A := public.havuyacht_call('join', null, jsonb_build_object('code', 'PUSHCODE1234', 'name', 'מנהל', 'key', kA)) ->> 'id';
  for v in select unnest(array[kA, kB, kC]) loop
    if v = kB then B := public.havuyacht_call('join', null, jsonb_build_object('code', 'PUSHCODE1234', 'name', 'דני', 'key', kB, 'sure', true)) ->> 'id'; elsif v = kC then C := public.havuyacht_call('join', null, jsonb_build_object('code', 'PUSHCODE1234', 'name', 'נועה', 'key', kC, 'sure', true)) ->> 'id'; end if;
    if public.havuyacht_call('push_on', v, jsonb_build_object('endpoint', 'https://web.push.apple.com/' || left(v, 5), 'p256dh', repeat('B', 87), 'auth', repeat('A', 22))) ->> 'ok' is null then bad := bad || ' הפעלה;'; end if;
  end loop;
  foreach v in array array['https://evil.com/x', 'http://web.push.apple.com/x', 'https://web.push.apple.com.evil.com/x', 'https://169.254.169.254/x', 'https://evilpush.apple.com/x', 'https://x@evil.com/.push.apple.com/'] loop if public.havuyacht_call('push_on', kB, jsonb_build_object('endpoint', v, 'p256dh', repeat('B', 87), 'auth', repeat('A', 22))) ->> 'ok' is not null then bad := bad || ' כתובת אסורה: ' || v; end if; end loop;
  if (select count(*) from havuyacht.push_queue q where q.member::text = A and q.typ = 'join' and q.kind = 'must') <> 2 then bad := bad || ' המנהל לא יודע על הצטרפות;'; end if;
  delete from havuyacht.push_queue; update havuyacht.members set notes = '{"quiet":false}';
  -- כל פעולה: מי אמור לקבל. נועה (C) עושה, חוץ מהמקומות שכתוב אחרת
  create temp table want (k text, id text, body jsonb, who text[], first text) on commit drop;
  insert into want values
    (kC, '01', jsonb_build_object('type', 'exp', 'title', 'דלק', 'cents', 123450, 'cur', 'ILS', 'payer', C, 'who', 'all', 'not', jsonb_build_array(B)), array[A], 'הוצאה חדשה: דלק'),
    (kC, '02', jsonb_build_object('type', 'exp', 'title', 'מונית', 'cents', 3000, 'cur', 'EUR', 'payer', A, 'who', 'some', 'ids', jsonb_build_array(B, C)), array[A, B], 'הוצאה חדשה: מונית'),
    (kC, '03', jsonb_build_object('type', 'pay', 'from', C, 'to', B, 'ils', 10000, 'eur', 2564), array[B], 'העברה נרשמה: 100 ₪'),
    (kC, '04', jsonb_build_object('type', 'poll', 'title', 'איפה אוכלים?'), array[A, B], 'הצבעה חדשה'),
    (kC, '05', jsonb_build_object('type', 'gear', 'title', 'רמקול'), array[A, B], 'נוסף לציוד: רמקול'),
    (kC, '06', jsonb_build_object('type', 'offer', 'of', '44444444-0000-4000-8000-000000000005', 'to', B), array[B], 'הצעה אישית: רמקול'),
    (kB, '07', jsonb_build_object('type', 'claim', 'of', '44444444-0000-4000-8000-000000000005', 'st', 'doing'), array[C], 'ההצעה התקבלה'),
    (kB, '08', jsonb_build_object('type', 'pass', 'of', '44444444-0000-4000-8000-000000000006'), array[C], 'ההצעה לא נלקחה'),
    (kC, '09', jsonb_build_object('type', 'song', 'title', 'שיר'), array[A, B], 'שיר חדש: שיר'),
    (kC, '10', jsonb_build_object('type', 'reel', 'note', 'וואו'), array[A, B], 'סרטון חדש בפיד'),
    (kB, '11', jsonb_build_object('type', 'say', 'of', '44444444-0000-4000-8000-000000000010', 't', 'יאללה'), array[C], 'תגובה מאת דני'),
    (kA, '12', jsonb_build_object('type', 'say', 'of', '44444444-0000-4000-8000-000000000010', 't', 'גם אני'), array[B, C], 'תגובה מאת מנהל'),
    (kB, '13', jsonb_build_object('type', 'react', 'of', '44444444-0000-4000-8000-000000000009', 'e', '🔥'), array[C], 'דני 🔥'),
    (kC, '14', jsonb_build_object('type', 'task', 'title', 'ביטוח'), array[A, B], 'משימה חדשה: ביטוח'),
    (kC, '15', jsonb_build_object('type', 'shop', 'title', 'מים'), array[A, B], 'נוסף לסופר: מים'),
    (kC, '16', jsonb_build_object('type', 'photo'), array[A, B], 'תמונה חדשה באלבום'),
    (kC, '17', jsonb_build_object('type', 'ask', 'title', 'צוות'), array[A, B], 'בקשת פרטים מאת נועה'),
    (kB, '18', jsonb_build_object('type', 'fill', 'of', '44444444-0000-4000-8000-000000000017', 'v', jsonb_build_array('SECRET123')), array[C], 'התקבלו פרטים'),
    (kB, '19', jsonb_build_object('type', 'vote', 'of', '44444444-0000-4000-8000-000000000004', 'opt', 0), array[]::text[], null),
    (kB, '20', jsonb_build_object('type', 'me', 'look', '{}'::jsonb), array[]::text[], null);
  declare w record; got text[]; begin for w in select * from want order by id loop
    select coalesce(max(q.n), 0) into cnt from havuyacht.push_queue q;
    j := public.havuyacht_call('put', w.k, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', '44444444-0000-4000-8000-0000000000' || w.id, 'body', w.body)))); if j ->> 'ok' is null then bad := bad || ' שמירה ' || w.id; end if;
    select array_agg(q.member::text order by q.member::text), min(q.title) into got, v from havuyacht.push_queue q where q.n > cnt;
    if coalesce(got, '{}') <> (select coalesce(array_agg(x order by x), '{}') from unnest(w.who) x) or v is distinct from w.first then bad := bad || format(' %s: %s %s;', w.id, v, cardinality(got)); end if;
  end loop; end;
  if exists (select 1 from havuyacht.push_queue where title || body like '%SECRET%') then bad := bad || ' פרט אישי בהתראה;'; end if;
  if not exists (select 1 from havuyacht.push_queue where body = '1,234.50 ₪, שולם על ידי נועה') then bad := bad || ' סכום;'; end if;
  -- עריכה ומחיקה של הוצאה, ועריכה שלא משנה כלום
  select max(q.n) into cnt from havuyacht.push_queue q;
  perform public.havuyacht_call('put', kC, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', '44444444-0000-4000-8000-000000000002', 'body', jsonb_build_object('type', 'exp', 'title', 'מונית', 'cents', 3000, 'cur', 'EUR', 'payer', A, 'who', 'some', 'ids', jsonb_build_array(B, C)))))); if (select count(*) from havuyacht.push_queue q where q.n > cnt) <> 0 then bad := bad || ' התראה בלי שינוי;'; end if;
  perform public.havuyacht_call('put', kC, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', '44444444-0000-4000-8000-000000000002', 'body', jsonb_build_object('type', 'exp', 'title', 'מונית', 'cents', 4000, 'cur', 'EUR', 'payer', A, 'who', 'some', 'ids', jsonb_build_array(C)))))); if (select count(*) from havuyacht.push_queue q where q.n > cnt and q.title = 'הוצאה עודכנה: מונית') <> 2 then bad := bad || ' עדכון הוצאה, גם למי שיצא ממנה;'; end if;
  perform public.havuyacht_call('put', kC, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', '44444444-0000-4000-8000-000000000002', 'deleted_at', now(), 'body', jsonb_build_object('type', 'exp', 'title', 'מונית', 'cents', 4000, 'cur', 'EUR', 'payer', A, 'who', 'some', 'ids', jsonb_build_array(C)))))); if (select count(*) from havuyacht.push_queue q where q.n > cnt and q.title = 'הוצאה נמחקה: מונית') <> 1 then bad := bad || ' מחיקת הוצאה;'; end if;
  -- שליחה: יותר משלוש מתאחדות, ודברים חדשים מחכים חצי שעה
  j := public.havuyacht_push('take'); select count(*) into cnt from jsonb_array_elements(j) x where x -> 'subs' -> 0 ->> 'endpoint' = 'https://web.push.apple.com/b1b1b'; if cnt <> 1 then bad := bad || ' איחוד: ' || cnt; end if;
  if j::text like '%שיר חדש%' or jsonb_array_length(public.havuyacht_push('take')) <> 0 then bad := bad || ' נשלח פעמיים או מוקדם;'; end if;
  if j::text like '%הוצאה חדשה: מונית%' then bad := bad || ' התראה על מה שנמחק;'; end if;
  perform public.havuyacht_push('done', jsonb_build_object('ns', (select jsonb_agg(y) from jsonb_array_elements(j) x, jsonb_array_elements(x -> 'ns') y)));
  update havuyacht.push_queue set due = now() where sent_at is null; j := public.havuyacht_push('take'); if not j::text like '%שיר אחד, סרטון אחד, תמונה אחת, 3 פריטים ברשימות%' then bad := bad || ' קיבוץ: ' || j::text; end if;
  -- מתג כבוי, שעות שקט, ומחיקת טלפון שנותק
  delete from havuyacht.push_queue; perform public.havuyacht_call('notes', kB, '{"k":"money","on":false}'); perform public.havuyacht_call('put', kC, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', '44444444-0000-4000-8000-000000000021', 'body', jsonb_build_object('type', 'exp', 'title', 'א', 'cents', 1, 'payer', C, 'who', 'all'))))); if exists (select 1 from havuyacht.push_queue q where q.member::text = B) or not exists (select 1 from havuyacht.push_queue q where q.member::text = A) then bad := bad || ' מתג כסף;'; end if;
  if havuyacht.quiet('{}', '2027-06-13 23:30+03') is not true or havuyacht.quiet('{}', '2027-06-13 07:59+03') is not true or havuyacht.quiet('{}', '2027-06-13 08:00+03') or havuyacht.quiet('{"quiet":false}', '2027-06-13 03:00+03') then bad := bad || ' שעות שקט;'; end if;
  if public.havuyacht_call('notes', kB, '{"k":"admin","on":true}') ->> 'error' is null then bad := bad || ' מתג זר;'; end if;
  perform public.havuyacht_call('cut', kA, jsonb_build_object('id', B)); if exists (select 1 from havuyacht.push_subs s where s.member::text = B) then bad := bad || ' טלפון שנותק עדיין מקבל;'; end if;
  set local role anon; foreach v in array array['select public.havuyacht_push(''key'')', 'select havuyacht.tick()', 'select 1 from havuyacht.push_keys'] loop begin execute v; bad := bad || ' פתוח לכולם: ' || v; exception when insufficient_privilege then null; end; end loop; reset role;
  if bad <> '' then raise exception 'נכשל:%', bad; end if; raise notice 'התראות: הכל עבר';
end $$;
