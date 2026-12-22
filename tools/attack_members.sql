-- תקיפות על כניסה, חזרה וניהול חברים. רץ אחרי group.sql, בארגז החול או בבלוק שמתבטל.
do $$
declare r jsonb; bad text := ''; q text; i int; A text; B text; C text; kA text := repeat('a', 64); kB text := repeat('b', 64); kC text := repeat('c', 64); kN text := repeat('d', 64); kX text := repeat('e', 64); g uuid;
begin
  insert into havuyacht.groups (code_hash) values (encode(sha256('GOODCODE1234'), 'hex')) returning id into g; insert into havuyacht.groups (code_hash) values (encode(sha256('OTHERCODE123'), 'hex'));
  set local role anon;
  A := public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', 'מנהל', 'key', kA)) ->> 'id';
  B := public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', '  דני   כהן ', 'key', kB)) ->> 'id';
  C := public.havuyacht_call('join', null, jsonb_build_object('code', 'OTHERCODE123', 'name', 'זר', 'key', kC)) ->> 'id';
  if A is null or B is null or C is null then bad := bad || ' הצטרפות;'; end if;
  if public.havuyacht_call('me', kB) ->> 'name' <> 'דני כהן' then bad := bad || ' ניקוי שם;'; end if;
  if public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', 'דני כהן', 'key', kB)) ->> 'id' is distinct from B then bad := bad || ' ניסיון חוזר לא זוהה;'; end if;
  if public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', 'דני כהן', 'key', kN)) ->> 'taken' is distinct from B then bad := bad || ' שם תפוס;'; end if;
  if public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', 'קצר', 'key', 'abc')) ->> 'error' is null then bad := bad || ' מפתח קצר התקבל;'; end if;
  -- רק המנהל, ורק בקבוצה שלו
  foreach q in array array['rename', 'cut', 'leave', 'unleave'] loop
    if public.havuyacht_call(q, kB, jsonb_build_object('id', A, 'name', 'פרוץ')) ->> 'status' is distinct from '403' then bad := bad || ' חבר רגיל: ' || q; end if;
    if public.havuyacht_call(q, kC, jsonb_build_object('id', B, 'name', 'פרוץ')) ->> 'error' is null then bad := bad || ' מנהל זר: ' || q; end if;
  end loop;
  if public.havuyacht_call('leave', kA, jsonb_build_object('id', A)) ->> 'error' is null or public.havuyacht_call('cut', kA, jsonb_build_object('id', A)) ->> 'error' is null then bad := bad || ' מנהל הסיר את עצמו;'; end if;
  if public.havuyacht_call('who', null, '{"code":"BAD"}') ->> 'names' is not null then bad := bad || ' שמות בלי קוד;'; end if;
  -- חזרה: בלי אישור אין כניסה, והמנהל לא ניתן לחטיפה
  if public.havuyacht_call('back', null, jsonb_build_object('code', 'GOODCODE1234', 'id', A, 'key', kN)) ->> 'error' is null then bad := bad || ' בקשה לחשבון המנהל;'; end if;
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
  reset role; if bad <> '' then raise exception 'נכשל:%', bad; end if; raise notice 'כניסה, חזרה וניהול: כל התקיפות נחסמו';
end $$;
