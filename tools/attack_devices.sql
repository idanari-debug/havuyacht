-- תקיפות על שם, סיסמה וכמה מכשירים. רץ אחרי group.sql ו־push.sql, בארגז החול או בבלוק שמתבטל.
do $$
declare r jsonb; bad text := ''; q text; i int; A text; B text; C text; kA text := repeat('a', 64); kB text := repeat('b', 64); kC text := repeat('c', 64); k2 text := repeat('2', 64); k3 text := repeat('3', 64); k4 text := repeat('4', 64); g uuid; j jsonb;
  sub constant jsonb := jsonb_build_object('p256dh', repeat('B', 87), 'auth', repeat('A', 22)); id2 text;
begin
  insert into havuyacht.groups (code_hash) values (encode(sha256('PASSCODE1234'), 'hex')) returning id into g; insert into havuyacht.groups (code_hash) values (encode(sha256('PASSOTHER123'), 'hex'));
  set local role anon;
  j := jsonb_build_object('code', 'PASSCODE1234', 'sure', true);
  A := public.havuyacht_call('join', null, j || jsonb_build_object('name', 'מנהל', 'key', kA, 'pass', 'ים כחול 9', 'dev', 'אייפון')) ->> 'id';
  -- סיסמאות חלשות לא מתקבלות, ולא נפתח בגללן חשבון
  foreach q in array array['', '12345', '123456', '654321', '111111', 'דני כהן', 'password', repeat('א', 101)] loop if public.havuyacht_call('join', null, j || jsonb_build_object('name', 'דני כהן', 'key', kB, 'pass', q)) ->> 'weak' is distinct from 'true' then bad := bad || ' סיסמה חלשה: ' || left(q, 9); end if; end loop;
  if public.havuyacht_call('join', null, j || jsonb_build_object('name', 'דני כהן', 'key', kB, 'pass', null)) ->> 'weak' is distinct from 'true' then bad := bad || ' סיסמה ריקה;'; end if;
  if (select count(*) from jsonb_array_elements(public.havuyacht_call('list', kA) -> 'members')) <> 1 then bad := bad || ' נפתח חשבון עם סיסמה חלשה;'; end if;
  B := public.havuyacht_call('join', null, j || jsonb_build_object('name', 'דני כהן', 'key', kB, 'pass', 'Mast-77-ים', 'dev', 'מחשב')) ->> 'id';
  C := public.havuyacht_call('join', null, jsonb_build_object('code', 'PASSOTHER123', 'name', 'דני כהן', 'key', kC, 'pass', 'אחרת לגמרי 5')) ->> 'id';
  if A is null or B is null or C is null then bad := bad || ' הרשמה עם סיסמה;'; end if;
  -- אותו שם שוב: לא נפתח חשבון שני, ולא נכנסים בלי סיסמה
  r := public.havuyacht_call('join', null, j || jsonb_build_object('name', 'דני-כהן', 'key', k2, 'pass', 'משהו אחר 8')); if r ->> 'taken' is distinct from B or r ->> 'pass' <> 'true' or r ->> 'token' is not null then bad := bad || ' שם קיים;'; end if;
  -- כניסה
  if public.havuyacht_call('login', null, jsonb_build_object('code', 'BADCODE', 'name', 'דני כהן', 'key', k2, 'pass', 'Mast-77-ים')) ->> 'token' is not null then bad := bad || ' כניסה בלי הזמנה;'; end if;
  foreach q in array array['', 'mast-77-ים', 'Mast-77-ים ', 'אחרת לגמרי 5'] loop r := public.havuyacht_call('login', null, j || jsonb_build_object('name', 'דני כהן', 'key', k2, 'pass', q)); if r ->> 'token' is not null or r ->> 'wrong' <> 'true' then bad := bad || ' סיסמה שגויה התקבלה;'; end if; end loop;
  if public.havuyacht_call('login', null, j || jsonb_build_object('name', 'דני כהן', 'pass', 'Mast-77-ים')) ->> 'id' is not null then bad := bad || ' כניסה בלי מפתח;'; end if;
  if public.havuyacht_call('login', null, j || jsonb_build_object('name', 'אין כזה', 'key', k2, 'pass', 'Mast-77-ים')) ->> 'nobody' is distinct from 'true' then bad := bad || ' שם לא קיים;'; end if;
  r := public.havuyacht_call('login', null, j || jsonb_build_object('name', ' דני  כהן', 'key', k2, 'pass', 'Mast-77-ים', 'dev', 'אייפד')); if r ->> 'id' is distinct from B then bad := bad || ' כניסה ממכשיר שני;'; end if;
  if public.havuyacht_call('me', kB) ->> 'id' is distinct from B or public.havuyacht_call('me', k2) ->> 'id' is distinct from B then bad := bad || ' שני מכשירים יחד;'; end if;
  if public.havuyacht_call('login', null, j || jsonb_build_object('name', 'דני כהן', 'key', k2, 'pass', 'Mast-77-ים')) ->> 'id' is distinct from B then bad := bad || ' ניסיון חוזר;'; end if;
  -- הסיסמה וגיבובה לא יוצאים לאף אחד
  if public.havuyacht_call('list', kA)::text ~ '\$2[abxy]\$' or public.havuyacht_call('list', kB)::text ~ '\$2[abxy]\$' or public.havuyacht_call('devs', kB)::text ~ '(\$2|token|hash)' then bad := bad || ' דליפת גיבוב;'; end if;
  if public.havuyacht_call('list', kB) ->> 'pass' <> 'true' then bad := bad || ' סימון סיסמה;'; end if;
  -- רשימת המכשירים: רק שלי. אי אפשר לנתק מכשיר של אחר, ולא את זה שבשימוש
  r := public.havuyacht_call('devs', kB) -> 'devs'; if jsonb_array_length(r) <> 2 or r -> 0 ->> 'me' <> 'true' or r -> 0 ->> 'label' <> 'מחשב' or r -> 1 ->> 'label' <> 'אייפד' then bad := bad || ' רשימת מכשירים;'; end if; id2 := r -> 1 ->> 'id';
  perform public.havuyacht_call('dev_off', kA, jsonb_build_object('id', id2)); perform public.havuyacht_call('dev_off', kC, jsonb_build_object('id', id2)); if public.havuyacht_call('me', k2) ->> 'id' is distinct from B then bad := bad || ' אחר ניתק מכשיר;'; end if;
  if public.havuyacht_call('dev_off', kB, jsonb_build_object('id', r -> 0 ->> 'id')) ->> 'error' is null then bad := bad || ' ניתק את עצמו;'; end if;
  -- התראות יורדות יחד עם המכשיר
  perform public.havuyacht_call('push_on', kB, sub || '{"endpoint":"https://web.push.apple.com/b1"}'); perform public.havuyacht_call('push_on', k2, sub || '{"endpoint":"https://web.push.apple.com/b2"}');
  if public.havuyacht_call('push_test', kB) ->> 'phones' <> '2' then bad := bad || ' התראות לשני מכשירים;'; end if;
  perform public.havuyacht_call('dev_off', kB, jsonb_build_object('id', id2)); if public.havuyacht_call('me', k2) ->> 'status' is distinct from '401' or public.havuyacht_call('push_test', kB) ->> 'phones' <> '1' then bad := bad || ' ניתוק מכשיר;'; end if;
  -- החלפת סיסמה: רק עם הקודמת, ומשאירה את המכשיר הזה בלבד
  perform public.havuyacht_call('login', null, j || jsonb_build_object('name', 'דני כהן', 'key', k3, 'pass', 'Mast-77-ים'));
  if public.havuyacht_call('pass', k3, '{"pass":"חדשה לגמרי 3"}') ->> 'error' is null or public.havuyacht_call('pass', k3, '{"pass":"חדשה לגמרי 3","old":"לא נכון"}') ->> 'error' is null or public.havuyacht_call('pass', k3, '{"pass":"123456","old":"Mast-77-ים"}') ->> 'error' is null then bad := bad || ' סיסמה הוחלפה בלי הקודמת;'; end if;
  if public.havuyacht_call('pass', k3, '{"pass":"חדשה לגמרי 3","old":"Mast-77-ים"}') ->> 'ok' is null then bad := bad || ' החלפת סיסמה;'; end if;
  if public.havuyacht_call('me', kB) ->> 'status' is distinct from '401' or public.havuyacht_call('me', k3) ->> 'id' is distinct from B then bad := bad || ' מכשירים אחרי החלפה;'; end if;
  if public.havuyacht_call('login', null, j || jsonb_build_object('name', 'דני כהן', 'key', k4, 'pass', 'Mast-77-ים')) ->> 'id' is not null then bad := bad || ' הסיסמה הישנה עובדת;'; end if;
  -- שם קודם עדיין מזהה, וחשבון עם אותו שם בקבוצה אחרת לא מתערבב
  perform public.havuyacht_call('myname', k3, '{"name":"דנוש"}'); if public.havuyacht_call('login', null, j || jsonb_build_object('name', 'דני כהן', 'key', k4, 'pass', 'חדשה לגמרי 3')) ->> 'name' is distinct from 'דנוש' then bad := bad || ' כניסה בשם הקודם;'; end if;
  -- שכחתי: המנהל מאשר, הסיסמה מתאפסת, והמכשירים האחרים נשארים
  r := public.havuyacht_call('back', null, j || jsonb_build_object('id', B, 'key', k2)); perform public.havuyacht_call('yes', kA, jsonb_build_object('id', public.havuyacht_call('list', kA) -> 'backs' -> 0 ->> 'id'));
  if public.havuyacht_call('list', k2) ->> 'pass' <> 'false' or public.havuyacht_call('me', k3) ->> 'id' is distinct from B then bad := bad || ' חזרה באישור;'; end if;
  if public.havuyacht_call('login', null, j || jsonb_build_object('name', 'דנוש', 'key', kB, 'pass', '')) ->> 'nopass' is distinct from 'true' then bad := bad || ' כניסה כשאין סיסמה;'; end if;
  if public.havuyacht_call('pass', k2, '{"pass":"רוח גבית 4"}') ->> 'ok' is null or public.havuyacht_call('me', k3) ->> 'id' is distinct from B then bad := bad || ' בחירה מחדש;'; end if;
  -- ניחושים: נחסם אחרי שמונה, גם לסיסמה הנכונה. מי שמחובר לא מושפע, וגם לא חבר אחר
  for i in 1..9 loop r := public.havuyacht_call('login', null, j || jsonb_build_object('name', 'דנוש', 'key', kB, 'pass', 'ניחוש ' || i)); end loop;
  if public.havuyacht_call('login', null, j || jsonb_build_object('name', 'דנוש', 'key', kB, 'pass', 'רוח גבית 4')) ->> 'id' is not null then bad := bad || ' אין חסימת ניחושים;'; end if;
  if public.havuyacht_call('me', k2) ->> 'id' is distinct from B or public.havuyacht_call('login', null, j || jsonb_build_object('name', 'מנהל', 'key', kB, 'pass', 'ים כחול 9')) ->> 'id' is distinct from A then bad := bad || ' החסימה פגעה באחרים;'; end if;
  if public.havuyacht_call('bye', kB) ->> 'ok' is null or public.havuyacht_call('me', kB) ->> 'status' is distinct from '401' or public.havuyacht_call('me', kA) ->> 'id' is distinct from A then bad := bad || ' יציאה ממכשיר;'; end if;
  -- עשרה מכשירים לכל היותר, והנוכחי תמיד נשאר
  for i in 10..24 loop perform public.havuyacht_call('login', null, j || jsonb_build_object('name', 'מנהל', 'key', lpad(i::text, 64, '0'), 'pass', 'ים כחול 9')); end loop; r := public.havuyacht_call('devs', lpad('24', 64, '0')) -> 'devs'; if jsonb_array_length(r) <> 10 then bad := bad || ' מספר מכשירים;'; end if;
  -- הסרה מהחבורה סוגרת את כל המכשירים, וגם עם הסיסמה אין כניסה
  perform public.havuyacht_call('leave', lpad('24', 64, '0'), jsonb_build_object('id', B)); if public.havuyacht_call('me', k2) ->> 'status' is distinct from '401' or public.havuyacht_call('me', k3) ->> 'status' is distinct from '401' or public.havuyacht_call('login', null, j || jsonb_build_object('name', 'דנוש', 'key', kB, 'pass', 'רוח גבית 4')) ->> 'id' is not null then bad := bad || ' מי שהוסר נכנס;'; end if;
  begin perform 1 from havuyacht.devices; bad := bad || ' גישה ישירה למכשירים;'; exception when insufficient_privilege then null; end;
  begin perform havuyacht.who('x'); bad := bad || ' גישה ישירה לזיהוי;'; exception when insufficient_privilege then null; end;
  reset role;
  if exists (select 1 from havuyacht.members x where x.pass is not null and x.pass !~ '^\$2a\$10\$') then bad := bad || ' סיסמה לא מגובבת;'; end if;
  if bad <> '' then raise exception 'נכשל:%', bad; end if; raise notice 'סיסמה ומכשירים: כל התקיפות נחסמו';
end $$;
