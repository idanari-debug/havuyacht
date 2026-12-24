-- תקיפות על אפליקציה קבוצתית. מחליפים APP בקידומת.
do $$
declare r jsonb; t1 text; t2 text; t3 text; t4 text; bad text := ''; q text; i int; X constant text := '22222222-0000-4000-8000-000000000001';
  put constant jsonb := jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', X, 'body', '{"v":1}'::jsonb)));
begin
  insert into APP.groups (code_hash) values (encode(sha256('GOODCODE1234'), 'hex')), (encode(sha256('OTHERCODE123'), 'hex'));
  set local role anon;
  t1 := public.APP_call('join', null, '{"sure":true,"code":"GOODCODE1234","name":"א"}') ->> 'token'; t2 := public.APP_call('join', null, '{"sure":true,"code":"GOODCODE1234","name":"ב"}') ->> 'token'; t3 := public.APP_call('join', null, '{"sure":true,"code":"OTHERCODE123","name":"ג"}') ->> 'token';
  if t1 is null or t2 is null or t3 is null then bad := bad || ' הצטרפות נכשלה;'; end if;
  if public.APP_call('put', t1, put) ->> 'ok' is null then bad := bad || ' שמירה נכשלה;'; end if;
  if public.APP_call('join', null, '{"sure":true,"code":"GOODCODE1234","name":"א"}') ->> 'error' is null then bad := bad || ' שם כפול;'; end if;
  if public.APP_call('put', t2, put) ->> 'error' is null then bad := bad || ' חבר דרס רשומה של אחר;'; end if;
  if public.APP_call('put', t3, put) ->> 'error' is null then bad := bad || ' זר דרס רשומה;'; end if;
  if jsonb_array_length(public.APP_call('list', t2) -> 'docs') <> 1 then bad := bad || ' חבר לא רואה;'; end if;
  if jsonb_array_length(public.APP_call('list', t3) -> 'docs') <> 0 then bad := bad || ' זר רואה;'; end if;
  -- א מבקש פרטים, ב ממלא: א ו־ב רואים, חבר שלישי לא
  t4 := public.APP_call('join', null, '{"sure":true,"code":"GOODCODE1234","name":"ד"}') ->> 'token';
  perform public.APP_call('put', t1, '{"rows":[{"id":"22222222-0000-4000-8000-000000000002","body":{"type":"ask"}}]}'); perform public.APP_call('put', t2, '{"rows":[{"id":"22222222-0000-4000-8000-000000000003","body":{"type":"fill","of":"22222222-0000-4000-8000-000000000002","v":["סודי"]}}]}');
  if position('סודי' in public.APP_call('list', t1)::text) = 0 or position('סודי' in public.APP_call('list', t2)::text) = 0 then bad := bad || ' פרטים לא הגיעו למי שצריך;'; end if;
  if position('סודי' in public.APP_call('list', t4)::text) > 0 or position('סודי' in public.APP_call('list', t3)::text) > 0 then bad := bad || ' פרטים אישיים דלפו;'; end if;
  perform public.APP_call('put', t4, '{"rows":[{"id":"22222222-0000-4000-8000-000000000004","body":{"type":"ask","of":"22222222-0000-4000-8000-000000000002"}}]}');
  if position('סודי' in public.APP_call('list', t4)::text) > 0 then bad := bad || ' בקשה מזויפת חשפה פרטים;'; end if;
  -- הצבעה אנונימית: רואים מה נבחר, ולא מי ומתי. גם מי שפתח אותה, גם אחרי ניסיון להפוך אותה לגלויה או למשהו אחר
  perform public.APP_call('put', t1, '{"rows":[{"id":"22222222-0000-4000-8000-000000000005","body":{"type":"poll","anon":true,"title":"ש","opts":["כן","לא"]}},{"id":"22222222-0000-4000-8000-000000000006","body":{"type":"poll","title":"ש","opts":["כן","לא"]}}]}');
  perform public.APP_call('put', t2, '{"rows":[{"id":"22222222-0000-4000-8000-000000000007","body":{"type":"vote","of":"22222222-0000-4000-8000-000000000005","opt":1,"at":"2027-01-01"}},{"id":"22222222-0000-4000-8000-000000000008","body":{"type":"vote","of":"22222222-0000-4000-8000-000000000006","opt":1}}]}');
  for i in 1..4 loop
    if i = 2 then perform public.APP_call('put', t1, '{"rows":[{"id":"22222222-0000-4000-8000-000000000005","body":{"type":"poll","anon":false,"title":"ש","opts":["כן","לא"]}}]}'); end if;
    if i = 3 then perform public.APP_call('put', t1, '{"rows":[{"id":"22222222-0000-4000-8000-000000000005","body":{"type":"say"}}]}'); end if;
    if i = 4 then perform public.APP_call('put', t1, '{"rows":[{"id":"22222222-0000-4000-8000-000000000005","body":{"type":"poll"},"deleted_at":"2027-01-01"}]}'); end if;
    select z.v into r from jsonb_array_elements(public.APP_call('list', t1) -> 'docs') z(v) where z.v ->> 'id' = '22222222-0000-4000-8000-000000000007';
    if r is null or r -> 'body' <> '{"type":"vote","of":"22222222-0000-4000-8000-000000000005","opt":1}' or r ->> 'updated_at' !~ '^[0-9a-f]{64}$' then bad := bad || ' הצבעה אנונימית נחשפה (' || i || ');'; end if;
  end loop;
  select z.v into r from jsonb_array_elements(public.APP_call('list', t2) -> 'docs') z(v) where z.v ->> 'id' = '22222222-0000-4000-8000-000000000007'; if r -> 'body' ->> 'by' is null then bad := bad || ' המצביע לא מזהה את הקול שלו;'; end if;
  select z.v into r from jsonb_array_elements(public.APP_call('list', t1) -> 'docs') z(v) where z.v ->> 'id' = '22222222-0000-4000-8000-000000000008'; if r -> 'body' ->> 'by' is null then bad := bad || ' הצבעה רגילה איבדה את השם;'; end if;
  if (public.APP_call('list', 'x') ->> 'status') <> '401' or (public.APP_call('list', null) ->> 'status') <> '401' then bad := bad || ' בלי מפתח;'; end if;
  foreach q in array array['select 1 from APP.members', 'select 1 from APP.docs', 'delete from APP.docs'] loop begin execute q; bad := bad || ' גישה ישירה: ' || q; exception when insufficient_privilege then null; end; end loop;
  for i in 1..31 loop r := public.APP_call('join', null, '{"sure":true,"code":"BAD","name":"ד"}'); end loop; if r ->> 'status' <> '429' then bad := bad || ' אין חסימת ניחושים;'; end if;
  reset role; if bad <> '' then raise exception 'נכשל:%', bad; end if; raise notice 'כל התקיפות נחסמו';
end $$;
