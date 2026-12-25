-- הצבעה מתוזמנת: סודית עד השעה, צלצול אחד בזמן, ושום דרך לראות או להפיל. רץ אחרי group.sql, push.sql ו־launch.sql
do $$
declare bad text := ''; g uuid; a text := repeat('a1', 32); b text := repeat('b1', 32); c text := repeat('c1', 32); v text; id1 constant text := '55555555-0000-4000-8000-000000000001'; n int; fut text := to_char((now() + interval '2 hours') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS".000Z"');
begin
  update havuyacht.clock set v = '2020-01-01T00:00:00Z' where k = 'launch';
  insert into havuyacht.groups (code_hash) values (encode(sha256('POLLCODE1234'), 'hex')) returning id into g;
  for v in select unnest(array[a, b, c]) loop perform public.havuyacht_call('join', null, jsonb_build_object('code', 'POLLCODE1234', 'name', 'חבר ' || left(v, 1), 'key', v, 'sure', true)); perform public.havuyacht_call('push_on', v, jsonb_build_object('endpoint', 'https://web.push.apple.com/' || left(v, 5), 'p256dh', repeat('B', 87), 'auth', repeat('A', 22))); end loop;
  delete from havuyacht.push_queue; update havuyacht.members set notes = '{"quiet":false}';
  perform public.havuyacht_call('put', a, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', id1, 'body', jsonb_build_object('type', 'poll', 'title', 'סוד', 'opts', '["א","ב"]'::jsonb, 'open', fut, 'anon', true, 'multi', true)))));
  if public.havuyacht_call('list', a)::text not like '%סוד%' then bad := bad || ' היוצר לא רואה;'; end if;
  if public.havuyacht_call('list', b)::text like '%סוד%' or public.havuyacht_call('list', b)::text like '%' || id1 || '%' then bad := bad || ' דלף לפני הזמן;'; end if;
  perform havuyacht.tick(); if exists (select 1 from havuyacht.push_queue) then bad := bad || ' צלצל לפני הזמן;'; end if;
  perform public.havuyacht_call('put', a, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', id1, 'body', jsonb_build_object('type', 'poll', 'title', 'סוד2', 'opts', '["א","ב","ג"]'::jsonb, 'open', fut, 'anon', true, 'multi', true))))); if exists (select 1 from havuyacht.push_queue) then bad := bad || ' עריכה הדליפה;'; end if;
  -- הגיעה השעה
  update havuyacht.docs x set body = x.body || jsonb_build_object('open', to_char((now() - interval '1 minute') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS".000Z"')) where x.id = id1::uuid;
  if public.havuyacht_call('list', b)::text not like '%סוד2%' then bad := bad || ' לא נפתחה בזמן;'; end if;
  perform havuyacht.tick(); perform havuyacht.tick(); select count(*) into n from havuyacht.push_queue where title = 'הצבעה חדשה'; if n <> 2 then bad := bad || ' צלצולים: ' || n; end if;
  -- כמה תשובות באנונימית: רואים מה, לא מי
  perform public.havuyacht_call('put', b, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', '55555555-0000-4000-8000-000000000002', 'body', jsonb_build_object('type', 'vote', 'of', id1, 'opt', 0, 'picks', '[0,2]'::jsonb)))));
  select x ->> 'body' into v from jsonb_array_elements(public.havuyacht_call('list', c) -> 'docs') x where x ->> 'id' = '55555555-0000-4000-8000-000000000002'; if v is null or v not like '%[0, 2]%' or v like '%"by"%' then bad := bad || ' קול אנונימי: ' || coalesce(v, 'חסר'); end if;
  -- פתיחה ביד לפני הזמן: צלצול אחד, וגם השעון לא מוסיף
  delete from havuyacht.push_queue; perform public.havuyacht_call('put', a, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', '55555555-0000-4000-8000-000000000003', 'body', jsonb_build_object('type', 'poll', 'title', 'ידני', 'opts', '["א","ב"]'::jsonb, 'open', fut))))); perform public.havuyacht_call('put', a, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', '55555555-0000-4000-8000-000000000003', 'body', jsonb_build_object('type', 'poll', 'title', 'ידני', 'opts', '["א","ב"]'::jsonb, 'open', null))))); perform havuyacht.tick(); select count(*) into n from havuyacht.push_queue; if n <> 2 then bad := bad || ' פתיחה ביד: ' || n; end if;
  -- ערך משובש לא מפיל אף אחד
  for v in select unnest(array['zzz', '9999-99-99T99:99:99Z', '2027-02-31T00:00:00Z', '']) loop perform public.havuyacht_call('put', a, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', '55555555-0000-4000-8000-000000000004', 'body', jsonb_build_object('type', 'poll', 'title', 'שבור', 'opts', '["א"]'::jsonb, 'open', v))))); if public.havuyacht_call('list', b) -> 'docs' is null then bad := bad || ' הרשימה נפלה;'; end if; perform havuyacht.tick(); end loop;
  -- נמחקה לפני הזמן: שקט
  delete from havuyacht.push_queue; perform public.havuyacht_call('put', a, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', '55555555-0000-4000-8000-000000000005', 'body', jsonb_build_object('type', 'poll', 'title', 'נמחקת', 'open', fut))))); perform public.havuyacht_call('put', a, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', '55555555-0000-4000-8000-000000000005', 'deleted_at', now(), 'body', jsonb_build_object('type', 'poll', 'title', 'נמחקת', 'open', fut))))); update havuyacht.docs x set body = x.body || '{"open":"2026-12-25T10:00:00Z"}' where x.id::text = '55555555-0000-4000-8000-000000000005'; perform havuyacht.tick(); if exists (select 1 from havuyacht.push_queue) then bad := bad || ' מחוקה צלצלה;'; end if;
  if bad <> '' then raise exception '%', bad; end if;
end $$;
