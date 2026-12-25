-- אחרי group.sql, push.sql, launch.sql. רוח רפאים: רק המנהל, שום דבר מהכסף, ומתי נחשבים מחוברים
do $$ declare g uuid; a text := repeat('a', 64); b text := repeat('b', 64); c text := repeat('c', 64); ia uuid; ib uuid; ic uuid; r jsonb; d uuid := gen_random_uuid(); n int; t text; begin
  update havuyacht.clock set v = (now() - interval '1 day')::text where k = 'launch';
  insert into havuyacht.groups (code_hash) values (encode(sha256('GHOSTCODE123'), 'hex')) returning id into g;
  ia := public.havuyacht_call('join', null, jsonb_build_object('code', 'GHOSTCODE123', 'name', 'א', 'key', a, 'sure', true)) ->> 'id'; ib := public.havuyacht_call('join', null, jsonb_build_object('code', 'GHOSTCODE123', 'name', 'ב', 'key', b, 'sure', true)) ->> 'id'; ic := public.havuyacht_call('join', null, jsonb_build_object('code', 'GHOSTCODE123', 'name', 'ג', 'key', c, 'sure', true)) ->> 'id';
  insert into havuyacht.push_subs (endpoint, member, p256dh, auth) values ('g1', ia, 'x', 'y'), ('g2', ib, 'x', 'y'), ('g3', ic, 'x', 'y');
  assert public.havuyacht_call('ghost', b, jsonb_build_object('id', ic, 'on', true)) ->> 'status' = '403', 'רק המנהל';
  assert public.havuyacht_call('ghost', b, jsonb_build_object('id', ib, 'on', false)) ->> 'status' = '403', 'לא לעצמי';
  assert public.havuyacht_call('ghost', a, jsonb_build_object('id', ia, 'on', true)) ->> 'status' = '400', 'לא המנהל עצמו';
  assert public.havuyacht_call('ghost', a, jsonb_build_object('id', ic)) ->> 'status' = '400', 'בלי ערך';
  assert public.havuyacht_call('ghost', a, jsonb_build_object('id', ic, 'on', true)) ->> 'ok' = 'true', 'המנהל סימן';
  r := public.havuyacht_call('list', b); assert exists (select 1 from jsonb_array_elements(r -> 'members') x where x ->> 'id' = ic::text and x ->> 'ghost' = 'true' and x ->> 'left' = 'true' and x ->> 'counted' = 'false' and x ->> 'on' = 'true'), 'מסומן לכולם, ומחוץ לחישוב גם בגרסה ישנה: ' || r::text;
  assert (select count(*) from jsonb_array_elements(r -> 'members') x where x ? 'ghost') = 1, 'רק הוא';
  foreach t in array array['exp', 'pay', 'gear', 'task', 'shop', 'claim', 'offer', 'pass', 'poll', 'vote', 'ask', 'fill'] loop assert public.havuyacht_call('put', c, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'body', jsonb_build_object('type', t))))) ->> 'status' = '403', 'נחסם: ' || t; end loop;
  foreach t in array array['me', 'song', 'reel', 'say', 'react'] loop assert public.havuyacht_call('put', c, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'body', jsonb_build_object('type', t))))) ->> 'ok' = 'true', 'פתוח: ' || t; end loop;
  delete from havuyacht.push_queue;
  perform public.havuyacht_call('put', b, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', d, 'body', jsonb_build_object('type', 'exp', 'title', 'דלק', 'cents', 9000, 'cur', 'ILS', 'payer', ib, 'who', 'all')), jsonb_build_object('id', gen_random_uuid(), 'body', jsonb_build_object('type', 'poll', 'title', 'לאן', 'opts', '["א","ב"]'::jsonb)))));
  select count(*) into n from havuyacht.push_queue where member = ic; assert n = 0, 'רוח רפאים לא מקבלת התראת כסף או הצבעה'; select count(*) into n from havuyacht.push_queue where member = ia; assert n = 2, 'והאחרים כן: ' || n;
  delete from havuyacht.push_queue; assert public.havuyacht_call('ghost', a, jsonb_build_object('id', ic, 'on', false)) ->> 'ok' = 'true', 'מגיע בוודאות';
  select count(*) into n from havuyacht.push_queue where member in (ib, ic); assert n = 2, 'הודעה לו ולאחרים: ' || n; perform public.havuyacht_call('ghost', a, jsonb_build_object('id', ic, 'on', false)); select count(*) into n from havuyacht.push_queue; assert n = 2, 'לחיצה כפולה לא מכפילה';
  r := public.havuyacht_call('list', b); assert not exists (select 1 from jsonb_array_elements(r -> 'members') x where x ? 'ghost' or x ? 'left'), 'וחוזר להיות כמו כולם';
  assert (select body ->> 'who' from havuyacht.docs where id = d) = 'all', 'ההוצאה עצמה לא השתנתה';
  assert public.havuyacht_call('put', c, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'body', jsonb_build_object('type', 'vote'))))) ->> 'ok' = 'true', 'ומצביע';
  update havuyacht.devices set seen = now() - interval '3 minutes' where member = ib; r := public.havuyacht_call('list', a); assert exists (select 1 from jsonb_array_elements(r -> 'members') x where x ->> 'id' = ib::text and not x ? 'on') and exists (select 1 from jsonb_array_elements(r -> 'members') x where x ->> 'id' = ia::text and x ->> 'on' = 'true'), 'מי שסגר לא מופיע כמחובר';
  perform public.havuyacht_call('ghost', a, jsonb_build_object('id', ic, 'on', true)); perform public.havuyacht_call('leave', a, jsonb_build_object('id', ic, 'counted', false)); r := public.havuyacht_call('list', a); assert exists (select 1 from jsonb_array_elements(r -> 'members') x where x ->> 'id' = ic::text and x ->> 'left' = 'true' and not x ? 'ghost'), 'מי שהוסר הוא קודם כל מי שהוסר';
  raise notice 'רוח רפאים בשרת: עבר';
end $$;
