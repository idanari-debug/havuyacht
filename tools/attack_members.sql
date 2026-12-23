-- תקיפות על כניסה, חזרה וניהול חברים. רץ אחרי group.sql, בארגז החול או בבלוק שמתבטל.
do $$
declare r jsonb; bad text := ''; q text; i int; A text; B text; C text; kA text := repeat('a', 64); kB text := repeat('b', 64); kC text := repeat('c', 64); kN text := repeat('d', 64); kX text := repeat('e', 64); g uuid;
begin
  insert into havuyacht.groups (code_hash) values (encode(sha256('GOODCODE1234'), 'hex')) returning id into g; insert into havuyacht.groups (code_hash) values (encode(sha256('OTHERCODE123'), 'hex'));
  set local role anon;
  A := public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', 'מנהל', 'key', kA)) ->> 'id';
  B := public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', '  דני   כהן ', 'key', kB, 'sure', true)) ->> 'id';
  C := public.havuyacht_call('join', null, jsonb_build_object('code', 'OTHERCODE123', 'name', 'זר', 'key', kC)) ->> 'id';
  if A is null or B is null or C is null then bad := bad || ' הצטרפות;'; end if;
  if public.havuyacht_call('me', kB) ->> 'name' <> 'דני כהן' then bad := bad || ' ניקוי שם;'; end if;
  if public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', 'דני כהן', 'key', kB)) ->> 'id' is distinct from B then bad := bad || ' ניסיון חוזר לא זוהה;'; end if;
  if public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', 'דני כהן', 'key', kN)) ->> 'taken' is distinct from B then bad := bad || ' שם תפוס;'; end if;
  if public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', 'קצר', 'key', 'abc')) ->> 'error' is null then bad := bad || ' מפתח קצר התקבל;'; end if;
  -- חשבון כפול: בלי "אני לא אף אחד מהם" אין הרשמה, וגם שם שנראה זהה נתפס
  if public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', 'דניאל', 'key', kN)) ->> 'status' is distinct from '409' then bad := bad || ' נרשם בלי בדיקת כפילות;'; end if;
  foreach q in array array['דני כהן' || chr(8207), 'דניכהן', 'ד' || chr(1463) || 'ני כהן', chr(8203) || 'דני-כהן'] loop if public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', q, 'key', kN, 'sure', true)) ->> 'taken' is distinct from B then bad := bad || ' שם כמעט זהה התקבל;'; end if; end loop;
  perform public.havuyacht_call('close', kA, '{"on":true}'); if public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', 'חדש', 'key', kN, 'sure', true)) ->> 'closed' is distinct from 'true' then bad := bad || ' נרשם כשהכל סגור;'; end if; perform public.havuyacht_call('close', kA, '{"on":false}');
  -- רק המנהל, ורק בקבוצה שלו
  foreach q in array array['rename', 'cut', 'leave', 'unleave', 'close', 'merge'] loop
    if public.havuyacht_call(q, kB, jsonb_build_object('id', A, 'name', 'פרוץ')) ->> 'status' is distinct from '403' then bad := bad || ' חבר רגיל: ' || q; end if;
    if public.havuyacht_call(q, kC, jsonb_build_object('id', B, 'to', A, 'name', 'פרוץ')) ->> 'error' is null and q <> 'close' then bad := bad || ' מנהל זר: ' || q; end if;
  end loop;
  if public.havuyacht_call('leave', kA, jsonb_build_object('id', A)) ->> 'error' is null or public.havuyacht_call('cut', kA, jsonb_build_object('id', A)) ->> 'error' is null then bad := bad || ' מנהל הסיר את עצמו;'; end if;
  if public.havuyacht_call('who', null, '{"code":"BAD"}') ->> 'names' is not null then bad := bad || ' שמות בלי קוד;'; end if;
  -- חזרה: בלי אישור אין כניסה, והמנהל לא ניתן לחטיפה
  if public.havuyacht_call('back', null, jsonb_build_object('code', 'OTHERCODE123', 'id', B, 'key', kN)) ->> 'error' is null then bad := bad || ' בקשה מקבוצה זרה;'; end if;
  r := public.havuyacht_call('back', null, jsonb_build_object('code', 'GOODCODE1234', 'id', B, 'key', kN)); if r ->> 'pin' !~ '^\d{4}$' then bad := bad || ' מספר;'; end if;
  if public.havuyacht_call('wait', null, jsonb_build_object('key', kN)) ->> 'state' <> 'wait' or public.havuyacht_call('me', kN) ->> 'status' is distinct from '401' then bad := bad || ' נכנס בלי אישור;'; end if;
  if jsonb_array_length(public.havuyacht_call('list', kB) -> 'backs') <> 0 then bad := bad || ' חבר רואה בקשות;'; end if;
  if public.havuyacht_call('list', kB) ->> 'admin' <> 'false' or public.havuyacht_call('list', kA) ->> 'admin' <> 'true' then bad := bad || ' סימון מנהל;'; end if;
  r := public.havuyacht_call('list', kA) -> 'backs' -> 0; if r ->> 'member' is distinct from B then bad := bad || ' המנהל לא רואה בקשה;'; end if;
  if public.havuyacht_call('yes', kB, jsonb_build_object('id', r ->> 'id')) ->> 'error' is null or public.havuyacht_call('yes', kC, jsonb_build_object('id', r ->> 'id')) ->> 'error' is null then bad := bad || ' אישור על ידי מי שלא מנהל;'; end if;
  perform public.havuyacht_call('no', kA, jsonb_build_object('id', r ->> 'id')); if public.havuyacht_call('wait', null, jsonb_build_object('key', kN)) ->> 'state' <> 'no' then bad := bad || ' דחייה;'; end if;
  if public.havuyacht_call('yes', kA, jsonb_build_object('id', r ->> 'id')) ->> 'error' is null then bad := bad || ' אישור אחרי דחייה;'; end if;
  perform public.havuyacht_call('back', null, jsonb_build_object('code', 'GOODCODE1234', 'id', B, 'key', kN)); r := public.havuyacht_call('list', kA) -> 'backs' -> 0; perform public.havuyacht_call('yes', kA, jsonb_build_object('id', r ->> 'id'));
  if public.havuyacht_call('me', kN) ->> 'id' is distinct from B or public.havuyacht_call('wait', null, jsonb_build_object('key', kN)) ->> 'state' <> 'ok' then bad := bad || ' האישור לא הכניס;'; end if;
  if public.havuyacht_call('me', kB) ->> 'status' is distinct from '401' then bad := bad || ' הטלפון הישן נשאר מחובר;'; end if;
  for i in 1..4 loop r := public.havuyacht_call('back', null, jsonb_build_object('code', 'GOODCODE1234', 'id', B, 'key', repeat(i::text, 64))); end loop; if r ->> 'status' is distinct from '429' then bad := bad || ' הצפת בקשות;'; end if;
  -- עזב: אין גישה, הרשומות והשם נשארים, ואין דרך חזרה בלי המנהל
  perform public.havuyacht_call('put', kN, '{"rows":[{"id":"22222222-0000-4000-8000-0000000000aa","body":{"type":"exp"}}]}');
  perform public.havuyacht_call('leave', kA, jsonb_build_object('id', B, 'counted', true)); r := public.havuyacht_call('list', kA);
  if public.havuyacht_call('put', kN, '{"rows":[]}') ->> 'status' is distinct from '401' or public.havuyacht_call('list', kN) ->> 'status' is distinct from '401' then bad := bad || ' מי שעזב עדיין בפנים;'; end if;
  if jsonb_array_length(r -> 'docs') <> 1 or not r -> 'members' @> jsonb_build_array(jsonb_build_object('id', B, 'left', true, 'counted', true)) then bad := bad || ' רשומות של מי שעזב;'; end if;
  if public.havuyacht_call('back', null, jsonb_build_object('code', 'GOODCODE1234', 'id', B, 'key', kX)) ->> 'error' is null or public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', 'דני כהן', 'key', kX)) ->> 'error' is null then bad := bad || ' מי שעזב חזר לבד;'; end if;
  perform public.havuyacht_call('unleave', kA, jsonb_build_object('id', B)); if public.havuyacht_call('back', null, jsonb_build_object('code', 'GOODCODE1234', 'id', B, 'key', kX)) ->> 'state' is distinct from 'wait' then bad := bad || ' החזרה של מי שעזב;'; end if;
  if public.havuyacht_call('rename', kA, jsonb_build_object('id', B, 'name', 'מנהל')) ->> 'error' is null or public.havuyacht_call('rename', kA, jsonb_build_object('id', B, 'name', ' ')) ->> 'error' is null or public.havuyacht_call('rename', kA, jsonb_build_object('id', B, 'name', 'דניאל')) ->> 'ok' is null then bad := bad || ' שינוי שם;'; end if;
  perform public.havuyacht_call('rotate', kA, jsonb_build_object('key', repeat('f', 64))); if public.havuyacht_call('me', kA) ->> 'status' is distinct from '401' or public.havuyacht_call('me', repeat('f', 64)) ->> 'admin' <> 'true' then bad := bad || ' החלפת מפתח;'; end if;
  begin perform 1 from havuyacht.backs; bad := bad || ' גישה ישירה לבקשות;'; exception when insufficient_privilege then null; end;
  if public.havuyacht_call('wait', null, '{}') ->> 'state' <> 'gone' then bad := bad || ' בלי מפתח;'; end if;
  -- כל אחד משנה את השם של עצמו: אותו מזהה, אותו מפתח, אותם רישומים, והשם הקודם נשמר לזיהוי
  declare kF text := repeat('f', 64); kQ text := repeat('7', 64); Q1 text; L jsonb; begin
    Q1 := public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', 'נועה', 'key', kQ, 'sure', true)) ->> 'id'; perform public.havuyacht_call('put', kQ, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', '55555555-0000-4000-8000-000000000001', 'body', jsonb_build_object('type', 'exp', 'cents', 500, 'payer', Q1, 'who', 'all')))));
    foreach q in array array['', '   ', chr(8207), 'מנהל', ' מנ הל', repeat('א', 21), '...'] loop if public.havuyacht_call('myname', kQ, jsonb_build_object('name', q)) ->> 'error' is null then bad := bad || ' שם אסור התקבל: ' || q; end if; end loop;
    if public.havuyacht_call('myname', kQ, '{"name":" נו  נה "}') ->> 'name' is distinct from 'נו נה' then bad := bad || ' שינוי שם עצמי;'; end if; perform public.havuyacht_call('myname', kQ, jsonb_build_object('name', 'נוני', 'id', A));
    L := public.havuyacht_call('list', kQ); if L ->> 'me' is distinct from Q1 or L ->> 'my' <> 'נוני' or (select x -> 'body' ->> 'payer' from jsonb_array_elements(L -> 'docs') x where x ->> 'id' = '55555555-0000-4000-8000-000000000001') is distinct from Q1 then bad := bad || ' השם פגע בחשבון;'; end if;
    if public.havuyacht_call('me', kF) ->> 'name' <> 'מנהל' then bad := bad || ' שינה שם של אחר;'; end if; if L::text like '%"old"%' then bad := bad || ' שמות קודמים גלויים לכולם;'; end if;
    if not public.havuyacht_call('who', null, '{"code":"GOODCODE1234"}') -> 'names' @> jsonb_build_array(jsonb_build_object('id', Q1, 'name', 'נוני', 'old', jsonb_build_array('נועה', 'נו נה'))) then bad := bad || ' השם הקודם לא מופיע בחזרה;'; end if;
    -- חזרה לחשבון אחרי שינוי שם
    r := public.havuyacht_call('back', null, jsonb_build_object('code', 'GOODCODE1234', 'id', Q1, 'key', repeat('8', 64))); perform public.havuyacht_call('yes', kF, jsonb_build_object('id', (select x ->> 'id' from jsonb_array_elements(public.havuyacht_call('list', kF) -> 'backs') x where x ->> 'member' = Q1)));
    if public.havuyacht_call('me', repeat('8', 64)) ->> 'id' is distinct from Q1 then bad := bad || ' אין חזרה אחרי שינוי שם;'; end if; perform public.havuyacht_call('leave', kF, jsonb_build_object('id', Q1)); if public.havuyacht_call('myname', repeat('8', 64), '{"name":"x"}') ->> 'status' is distinct from '401' then bad := bad || ' מי שעזב שינה שם;'; end if;
  end;
  -- איחוד חשבונות כפולים: כסף, רשימות והצבעות. לדני (B) נפתח בטעות חשבון שני
  declare D text := public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', 'דני הכפול', 'key', repeat('9', 64), 'sure', true)) ->> 'id'; kA2 text := repeat('f', 64); kD text := repeat('9', 64); L jsonb; e jsonb; begin
    perform public.havuyacht_call('yes', kA2, jsonb_build_object('id', public.havuyacht_call('list', kA2) -> 'backs' -> 0 ->> 'id'));   -- kX הוא עכשיו B
    perform public.havuyacht_call('put', kX, '{"rows":[{"id":"33333333-0000-4000-8000-000000000001","body":{"type":"poll","title":"x"}},{"id":"33333333-0000-4000-8000-000000000002","body":{"type":"vote","of":"33333333-0000-4000-8000-000000000001","opt":0}}]}');
    perform public.havuyacht_call('put', kD, jsonb_build_object('rows', jsonb_build_array(
      jsonb_build_object('id', '33333333-0000-4000-8000-000000000003', 'body', jsonb_build_object('type', 'vote', 'of', '33333333-0000-4000-8000-000000000001', 'opt', 1)),
      jsonb_build_object('id', '33333333-0000-4000-8000-000000000004', 'body', jsonb_build_object('type', 'exp', 'cents', 900, 'payer', D, 'who', 'some', 'ids', jsonb_build_array(A, B, D), 'not', '[]'::jsonb, 'raw', jsonb_build_object(A, 200, B, 300, D, 400))),
      jsonb_build_object('id', '33333333-0000-4000-8000-000000000005', 'body', jsonb_build_object('type', 'pay', 'from', D, 'to', B, 'eur', 5)),
      jsonb_build_object('id', '33333333-0000-4000-8000-000000000006', 'body', jsonb_build_object('type', 'exp', 'cents', 100, 'payer', A, 'who', 'all', 'not', jsonb_build_array(D))))));
    if public.havuyacht_call('merge', kX, jsonb_build_object('id', D, 'to', B)) ->> 'status' is distinct from '403' then bad := bad || ' חבר איחד;'; end if;
    if public.havuyacht_call('merge', kA2, jsonb_build_object('id', A, 'to', B)) ->> 'error' is null or public.havuyacht_call('merge', kA2, jsonb_build_object('id', D, 'to', D)) ->> 'error' is null or public.havuyacht_call('merge', kA2, jsonb_build_object('id', D, 'to', C)) ->> 'error' is null then bad := bad || ' איחוד אסור התקבל;'; end if;
    if public.havuyacht_call('merge', kA2, jsonb_build_object('id', D, 'to', B)) ->> 'ok' is null then bad := bad || ' איחוד;'; end if;
    L := public.havuyacht_call('list', kD); if L ->> 'me' is distinct from B or public.havuyacht_call('me', kX) ->> 'status' is distinct from '401' then bad := bad || ' הטלפון של הכפול לא עבר לחשבון;'; end if;
    if position(D in L::text) > 0 or (select count(*) from jsonb_array_elements(L -> 'members') x where x -> 'left' is null) <> 2 then bad := bad || ' נשאר זכר לכפול;'; end if;
    select x -> 'body' into e from jsonb_array_elements(L -> 'docs') x where x ->> 'id' = '33333333-0000-4000-8000-000000000004';
    if e -> 'raw' <> jsonb_build_object(A, 200, B, 700) or e -> 'ids' <> jsonb_build_array(A, B) or e ->> 'payer' <> B then bad := bad || ' סכומים אחרי איחוד;'; end if;
    perform public.havuyacht_call('put', kA2, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', '33333333-0000-4000-8000-000000000007', 'body', jsonb_build_object('type', 'exp', 'cents', 1, 'payer', D, 'who', 'all'))))); if position(D in (public.havuyacht_call('list', kA2) -> 'docs')::text) > 0 then bad := bad || ' טלפון ישן החזיר את הכפול;'; end if;
    select x -> 'body' into e from jsonb_array_elements(L -> 'docs') x where x ->> 'id' = '33333333-0000-4000-8000-000000000006'; if e -> 'not' <> '[]' then bad := bad || ' האדם יצא מהוצאה;'; end if;
    if (select count(*) from jsonb_array_elements(L -> 'docs') x where x -> 'body' ->> 'type' = 'vote' and x ->> 'deleted_at' is null) <> 1 or exists (select 1 from jsonb_array_elements(L -> 'docs') x where x -> 'body' ->> 'type' = 'pay' and x ->> 'deleted_at' is null) then bad := bad || ' הצבעה או העברה כפולה;'; end if;
  end;
  reset role; if bad <> '' then raise exception 'נכשל:%', bad; end if; raise notice 'כניסה, חזרה וניהול: כל התקיפות נחסמו';
end $$;
