-- תקיפות על החיבור לספוטיפיי: מי שאינו השרת לא מגיע לאסימונים, וחבר אחר לא מחליף חיבור
do $$
declare t1 text; t2 text; t3 text; g uuid; bad text := ''; r jsonb; f text; c constant text := repeat('a', 32);
begin
  insert into havuyacht.groups (code_hash) values (encode(sha256('SPOTCODE1234'), 'hex')) returning id into g; insert into havuyacht.groups (code_hash) values (encode(sha256('SPOTOTHER123'), 'hex'));
  t1 := public.havuyacht_call('join', null, '{"sure":true,"code":"SPOTCODE1234","name":"א"}') ->> 'token'; t2 := public.havuyacht_call('join', null, '{"sure":true,"code":"SPOTCODE1234","name":"ב"}') ->> 'token'; t3 := public.havuyacht_call('join', null, '{"sure":true,"code":"SPOTOTHER123","name":"ג"}') ->> 'token';
  foreach f in array array['anon', 'authenticated'] loop execute 'set local role ' || f;
    begin perform public.havuyacht_spotify('begin', '{}'); bad := bad || f || ' הפעיל את פונקציית השרת;'; exception when insufficient_privilege then null; end;
    begin execute 'select 1 from havuyacht.spotify'; bad := bad || f || ' קרא אסימונים;'; exception when insufficient_privilege then null; end; reset role; end loop;
  set local role service_role;
  if public.havuyacht_spotify('start', '{"t":"x","state":"s","verifier":"v"}') ->> 'status' <> '401' then bad := bad || ' זר התחיל חיבור;'; end if;
  if public.havuyacht_spotify('start', jsonb_build_object('t', t1, 'client', 'x&y', 'state', 's', 'verifier', 'v')) ->> 'error' is null then bad := bad || ' מזהה פגום;'; end if;
  perform public.havuyacht_spotify('start', jsonb_build_object('t', t1, 'client', c, 'state', 's1', 'verifier', 'v'));
  if public.havuyacht_spotify('finish', '{"state":"אחר"}') ->> 'error' is null then bad := bad || ' מפתח מזויף התקבל;'; end if;
  r := public.havuyacht_spotify('finish', '{"state":"s1"}'); if r ->> 'verifier' <> 'v' then bad := bad || ' חזרה תקינה נכשלה;'; end if;
  if public.havuyacht_spotify('finish', '{"state":"s1"}') ->> 'error' is null then bad := bad || ' מפתח שימש פעמיים;'; end if;
  perform public.havuyacht_spotify('linked', jsonb_build_object('grp', g, 'member', r ->> 'member', 'client', c, 'usr', 'u', 'playlist', 'p', 'url', 'https://open.spotify.com/playlist/p', 'refresh', 'סודי', 'access', 'סודי', 'secs', 3600));
  if public.havuyacht_spotify('start', jsonb_build_object('t', t2, 'client', c, 'state', 's2', 'verifier', 'v')) ->> 'status' <> '403' then bad := bad || ' חבר אחר החליף חיבור;'; end if;
  if position('סודי' in public.havuyacht_spotify('status', jsonb_build_object('t', t2))::text) > 0 then bad := bad || ' אסימון דלף במצב;'; end if;
  if public.havuyacht_spotify('begin', jsonb_build_object('t', t3)) ->> 'off' is null then bad := bad || ' קבוצה אחרת הפעילה סנכרון;'; end if;
  if public.havuyacht_spotify('begin', jsonb_build_object('t', t1)) ->> 'grp' is null then bad := bad || ' סנכרון תקין נכשל;'; end if;
  if public.havuyacht_spotify('begin', jsonb_build_object('t', t2)) ->> 'busy' is null then bad := bad || ' שני סנכרונים יחד;'; end if;
  reset role; if position('סודי' in public.havuyacht_call('list', t2)::text) > 0 then bad := bad || ' אסימון דלף ברשימה;'; end if;
  if bad <> '' then raise exception 'נכשל:%', bad; end if; raise notice 'ספוטיפיי: כל התקיפות נחסמו';
end $$;
