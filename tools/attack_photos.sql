-- תקיפות על האלבום: מפתחות לא דולפים, זר וחבר שהוסר לא נכנסים, ואף אחד לא נוגע בקובץ של אחר
do $$
declare t1 text; t2 text; t3 text; g uuid; g2 uuid; bad text := ''; r jsonb; f text; k jsonb; c constant text := gen_random_uuid()::text; o jsonb;
begin
  insert into havuyacht.groups (code_hash) values (encode(sha256('PHOTCODE1234'), 'hex')) returning id into g; insert into havuyacht.groups (code_hash) values (encode(sha256('PHOTOTHER123'), 'hex')) returning id into g2;
  t1 := public.havuyacht_call('join', null, '{"sure":true,"code":"PHOTCODE1234","name":"א"}') ->> 'token'; t2 := public.havuyacht_call('join', null, '{"sure":true,"code":"PHOTCODE1234","name":"ב"}') ->> 'token'; t3 := public.havuyacht_call('join', null, '{"sure":true,"code":"PHOTOTHER123","name":"ג"}') ->> 'token';
  foreach f in array array['anon', 'authenticated'] loop execute 'set local role ' || f;
    begin perform public.havuyacht_photos('read', '{}'); bad := bad || f || ' הפעיל את פונקציית השרת;'; exception when insufficient_privilege then null; end;
    begin execute 'select 1 from havuyacht.photos'; bad := bad || f || ' קרא מפתחות;'; exception when insufficient_privilege then null; end; reset role; end loop;
  set local role service_role;
  k := jsonb_build_object('client', 'x.apps.googleusercontent.com', 'secret', 'סודיסודיסודי', 'reader', 'r@p.iam.gserviceaccount.com', 'reader_key', '-----BEGIN PRIVATE KEY-----סודי');
  if public.havuyacht_photos('status', '{"t":"x"}') ->> 'status' <> '401' then bad := bad || ' זר נכנס;'; end if;
  if public.havuyacht_photos('keys', k || jsonb_build_object('t', t2)) ->> 'status' <> '403' then bad := bad || ' חבר רגיל החליף מפתחות;'; end if;
  if public.havuyacht_photos('keys', k || jsonb_build_object('t', t1, 'client', 'evil.com')) ->> 'error' is null then bad := bad || ' מפתח פגום;'; end if;
  if public.havuyacht_photos('keys', k || jsonb_build_object('t', t1)) ->> 'ok' is null then bad := bad || ' מנהל נחסם;'; end if;
  if public.havuyacht_photos('start', jsonb_build_object('t', t2, 'state', 's', 'verifier', 'v')) ->> 'status' <> '403' then bad := bad || ' חבר רגיל חיבר;'; end if;
  if public.havuyacht_photos('read', jsonb_build_object('t', t1)) ->> 'kind' <> 'off' then bad := bad || ' צפייה לפני חיבור;'; end if;
  perform public.havuyacht_photos('start', jsonb_build_object('t', t1, 'state', 's1', 'verifier', 'v'));
  if public.havuyacht_photos('finish', '{"state":"אחר"}') ->> 'error' is null then bad := bad || ' מפתח מזויף התקבל;'; end if;
  if public.havuyacht_photos('finish', '{"state":"s1"}') ->> 'verifier' <> 'v' then bad := bad || ' חזרה תקינה נכשלה;'; end if;
  if public.havuyacht_photos('finish', '{"state":"s1"}') ->> 'error' is null then bad := bad || ' מפתח שימש פעמיים;'; end if;
  perform public.havuyacht_photos('linked', jsonb_build_object('grp', g, 'folder', 'F', 'refresh', 'סודי', 'access', 'סודי', 'secs', 3600));
  o := jsonb_build_object('id', 'A1', 'cid', c, 'name', '../x', 'mime', 'image/jpeg', 'size', 10, 'day', '2027-06-12');
  if public.havuyacht_photos('open', o || jsonb_build_object('t', t3)) ->> 'kind' <> 'off' then bad := bad || ' קבוצה אחרת העלתה;'; end if;
  if public.havuyacht_photos('open', o || jsonb_build_object('t', t1, 'mime', 'text/html')) ->> 'error' is null or public.havuyacht_photos('open', o || jsonb_build_object('t', t1, 'mime', 'image/svg+xml')) ->> 'error' is null then bad := bad || ' סוג קובץ מסוכן;'; end if;
  if public.havuyacht_photos('open', o || jsonb_build_object('t', t1, 'size', 9999999999)) ->> 'error' is null or public.havuyacht_photos('open', o || jsonb_build_object('t', t1, 'day', '2027-06-12''')) ->> 'error' is null then bad := bad || ' קלט פגום;'; end if;
  r := public.havuyacht_photos('open', o || jsonb_build_object('t', t1)); if r -> 'file' ->> 'id' <> 'A1' or r -> 'file' ->> 'name' like '%/%' then bad := bad || ' העלאה תקינה נכשלה;'; end if;
  if public.havuyacht_photos('open', o || jsonb_build_object('t', t1, 'id', 'A2')) -> 'file' ->> 'id' <> 'A1' then bad := bad || ' אותה העלאה נרשמה פעמיים;'; end if;
  if public.havuyacht_photos('open', o || jsonb_build_object('t', t2)) ->> 'status' <> '403' then bad := bad || ' חבר נכנס להעלאה של אחר;'; end if;
  if public.havuyacht_photos('mine', jsonb_build_object('t', t2, 'id', 'A1')) ->> 'status' <> '403' or public.havuyacht_photos('mine', jsonb_build_object('t', t3, 'id', 'A1')) ->> 'error' is null then bad := bad || ' מחק קובץ של אחר;'; end if;
  if jsonb_array_length(public.havuyacht_photos('list', jsonb_build_object('t', t2)) -> 'files') <> 0 then bad := bad || ' קובץ חלקי מוצג;'; end if;
  perform public.havuyacht_photos('done', '{"id":"A1"}'); r := public.havuyacht_photos('list', jsonb_build_object('t', t2)); if jsonb_array_length(r -> 'files') <> 1 or r::text like '%סודי%' then bad := bad || ' רשימה;'; end if;
  if public.havuyacht_photos('status', jsonb_build_object('t', t1))::text like '%סודי%' then bad := bad || ' מפתח דלף במצב;'; end if;
  if public.havuyacht_photos('day', jsonb_build_object('grp', g, 'day', '2027-06-12', 'folder', 'D1')) ->> 'folder' <> 'D1' or public.havuyacht_photos('day', jsonb_build_object('grp', g, 'day', '2027-06-12', 'folder', 'D2')) ->> 'folder' <> 'D1' then bad := bad || ' שתי תיקיות לאותו יום;'; end if;
  -- האלבום: תיקייה רק למנהל, בלי מפתחות, בלי מידע על קובץ של אחר שנמחק, ורק מה שהתחדש
  r := public.havuyacht_photos('album', jsonb_build_object('t', t2)); if r ? 'folder' or jsonb_array_length(r -> 'files') <> 1 or r::text like '%סודי%' or r::text like '%upload%' then bad := bad || ' אלבום של חבר;'; end if;
  if not public.havuyacht_photos('album', jsonb_build_object('t', t1)) ? 'folder' then bad := bad || ' תיקייה למנהל;'; end if;
  if public.havuyacht_photos('share', jsonb_build_object('t', t2)) ->> 'status' <> '403' then bad := bad || ' חבר רגיל פתח את התיקייה;'; end if;
  perform public.havuyacht_photos('opened', jsonb_build_object('grp', g, 'on', true)); if not public.havuyacht_photos('album', jsonb_build_object('t', t2)) ? 'folder' then bad := bad || ' תיקייה פתוחה לא נמסרה;'; end if; perform public.havuyacht_photos('opened', jsonb_build_object('grp', g, 'on', false)); if public.havuyacht_photos('album', jsonb_build_object('t', t2)) ? 'folder' then bad := bad || ' תיקייה שנסגרה נמסרה;'; end if;
  if public.havuyacht_photos('album', jsonb_build_object('t', t3)) ->> 'kind' <> 'off' or public.havuyacht_photos('album', '{"t":"x"}') ->> 'status' <> '401' then bad := bad || ' אלבום לזר;'; end if;
  if public.havuyacht_photos('open', o || jsonb_build_object('t', t1, 'cid', gen_random_uuid(), 'taken', '<b>')) ->> 'error' is null then bad := bad || ' שעת צילום פגומה;'; end if;
  perform public.havuyacht_photos('gone', '{"id":"A1"}'); r := public.havuyacht_photos('album', jsonb_build_object('t', t2, 'since', now())) -> 'files' -> 0; if not r ? 'gone' or r ? 'by' or r ? 'day' then bad := bad || ' מחיקה חשפה פרטים;'; end if;
  perform public.havuyacht_photos('back', '{"id":"A1"}'); if public.havuyacht_photos('album', jsonb_build_object('t', t2)) -> 'files' -> 0 ? 'gone' then bad := bad || ' שחזור;'; end if;
  -- העלאה שבוטלה באמצע לא חוזרת לחיים
  perform public.havuyacht_photos('open', o || jsonb_build_object('t', t1, 'id', 'A9', 'cid', gen_random_uuid())); perform public.havuyacht_photos('gone', '{"id":"A9"}'); perform public.havuyacht_photos('back', '{"id":"A9"}'); if jsonb_array_length(public.havuyacht_photos('album', jsonb_build_object('t', t2)) -> 'files') <> 1 then bad := bad || ' העלאה שבוטלה חזרה;'; end if;
  reset role; update havuyacht.members set left_at = now() where grp = g and name = 'ב'; set local role service_role;
  if public.havuyacht_photos('read', jsonb_build_object('t', t2)) ->> 'status' <> '401' then bad := bad || ' מי שהוסר עדיין רואה;'; end if;
  reset role; if public.havuyacht_call('list', t1)::text like '%סודי%' then bad := bad || ' מפתח דלף ברשימה הראשית;'; end if;
  if bad <> '' then raise exception 'נכשל:%', bad; end if; raise notice 'אלבום: כל התקיפות נחסמו';
end $$;
