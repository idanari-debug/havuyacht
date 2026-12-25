-- גיבוי ושחזור על עותק: אובדן מלא, רשומה שנהרסה, חשבונות שאוחדו, קוד שגוי והרשאות. אחרי group, spotify, push, photos, backup
create temp table box (k text, v text);
do $$ declare g uuid; a uuid; b uuid; c uuid; g2 uuid; r jsonb; s0 text; s1 text; k text; d text; n int; ta text := repeat('a', 64); tb text := repeat('b', 64); tc text := repeat('c', 64); tx text := repeat('d', 64); begin
  insert into havuyacht.groups (code_hash) values (encode(sha256('GOODCODE1234'), 'hex')) returning id into g; insert into havuyacht.groups (code_hash, max_members) values (encode(sha256('OTHERCODE123'), 'hex'), 2) returning id into g2;
  a := (public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', 'אלון', 'key', ta)) ->> 'id')::uuid;
  b := (public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', 'נועה', 'key', tb, 'sure', true)) ->> 'id')::uuid;
  c := (public.havuyacht_call('join', null, jsonb_build_object('code', 'GOODCODE1234', 'name', 'נועה 2', 'key', tc, 'sure', true)) ->> 'id')::uuid;
  perform public.havuyacht_call('join', null, jsonb_build_object('code', 'OTHERCODE123', 'name', 'זר', 'key', tx));
  for n in 1..300 loop perform public.havuyacht_call('put', case n % 3 when 0 then ta when 1 then tb else tc end, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', md5('d' || n)::uuid, 'body', jsonb_build_object('type', 'exp', 'title', 'הוצאה "' || n || E'" \n 🍋', 'cents', n * 137, 'cur', 'EUR', 'payer', a, 'amt', jsonb_build_object(b, 50, c, 70)))))); end loop;
  perform public.havuyacht_call('put', ta, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', md5('d3')::uuid, 'body', '{"type":"exp","title":"תוקן","cents":5}'::jsonb))));
  insert into havuyacht.spotify (grp, member, refresh, access, usr) values (g, a, 'SECRETREFRESH', 'SECRETACCESS', 'u');
  insert into havuyacht.photos (grp, client, secret, reader, reader_key, folder, refresh, access, view) values (g, 'cl', 'SECRETGOOGLE', 'rd', 'SECRETKEY', 'FOLDER', 'SECRETREF', 'SECRETACC', 'SECRETVIEW');
  insert into havuyacht.photos_days (grp, day, folder) values (g, '2027-06-12', 'D1'); insert into havuyacht.photos_files (id, grp, member, cid, name, mime, size, day, url, state) values ('F1', g, a, gen_random_uuid(), 'x', 'image/jpeg', 5, '2027-06-12', null, 'ok'), ('F2', g, c, gen_random_uuid(), 'y', 'video/mp4', 6, '2027-06-12', 'https://SECRETURL', 'up');
  perform havuyacht.backup(); select code into k from havuyacht.backup_key; select data into d from havuyacht.backups order by day desc limit 1;
  assert char_length(k) = 28 and position('אלון' in d) = 0 and position(ta in d) = 0, 'מוצפן';
  assert position('SECRET' in extensions.pgp_sym_decrypt(extensions.dearmor(d), k)) = 0, 'בלי חיבור ספוטיפיי';
  begin perform havuyacht.restore(d, 'WRONG', 'missing'); raise exception 'BAD'; exception when others then assert sqlerrm <> 'BAD', 'קוד שגוי חייב להיכשל'; end;
  assert public.havuyacht_backup(ta) ? 'data' and public.havuyacht_backup(tb) ->> 'status' = '403' and public.havuyacht_backup(null) ->> 'status' = '403' and public.havuyacht_backup('') ->> 'status' = '403', 'רק מנהל';
  assert position(k in public.havuyacht_backup(ta)::text) = 0, 'הקוד לא יוצא';
  -- אובדן מלא
  s0 := (select md5(string_agg(x::text, '|' order by x.id)) from havuyacht.docs x) || (select md5(string_agg(x::text, '|' order by x.id)) from havuyacht.members x) || (select md5(string_agg(x::text, '|' order by x.id)) from havuyacht.groups x) || (select md5(string_agg(x::text, '|' order by x.n)) from havuyacht.history x);
  delete from havuyacht.groups; delete from havuyacht.history; assert (select count(*) from havuyacht.docs) = 0, 'ריק';
  r := havuyacht.restore(d, k); 
  s1 := (select md5(string_agg(x::text, '|' order by x.id)) from havuyacht.docs x) || (select md5(string_agg(x::text, '|' order by x.id)) from havuyacht.members x) || (select md5(string_agg(x::text, '|' order by x.id)) from havuyacht.groups x) || (select md5(string_agg(x::text, '|' order by x.n)) from havuyacht.history x);
  assert s0 = s1, 'שחזור מלא זהה, כולל מנהל ומפתחות: ' || r::text;
  assert (select count(*) from havuyacht.photos_files) = 2 and (select folder from havuyacht.photos) = 'FOLDER' and (select refresh is null and reader_key is null from havuyacht.photos) and (select folder from havuyacht.photos_days) = 'D1', 'האלבום חזר, בלי מפתחות';
  assert public.havuyacht_call('me', ta) ->> 'admin' = 'true' and jsonb_array_length(public.havuyacht_call('list', tb) -> 'docs') = 300, 'הטלפונים נשארו מחוברים';
  perform public.havuyacht_call('put', ta, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', md5('d3')::uuid, 'body', '{"type":"exp","title":"אחרי"}'::jsonb)))); 
  -- רשומה חדשה ורשומה ששונתה: missing לא נוגע, back מחזיר, והחדשה נשארת
  perform public.havuyacht_call('put', tb, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', md5('new')::uuid, 'body', '{"type":"exp","title":"חדשה"}'::jsonb))));
  s0 := (select md5(data) from havuyacht.backups where kind = 'night'); perform havuyacht.restore(d, k); assert s0 = (select md5(data) from havuyacht.backups where kind = 'night') and exists (select 1 from havuyacht.backups where kind = 'before'), 'שחזור לא דורס גיבוי לילי'; assert (select body ->> 'title' from havuyacht.docs where id = md5('d3')::uuid) = 'אחרי', 'missing לא דורס';
  r := havuyacht.restore(d, k, 'back'); assert (select body ->> 'title' from havuyacht.docs where id = md5('d3')::uuid) = 'תוקן' and (r ->> 'changed')::int = 1 and exists (select 1 from havuyacht.docs where id = md5('new')::uuid) and exists (select 1 from havuyacht.history where id = md5('d3')::uuid and body ->> 'title' = 'אחרי'), 'back';
  -- איחוד ואז שחזור: הכפול לא חוזר
  perform public.havuyacht_call('merge', ta, jsonb_build_object('id', c, 'to', b)); assert (select member from havuyacht.photos_files where id = 'F2') = b, 'איחוד מעביר תמונות'; delete from havuyacht.photos_files where id = 'F2'; delete from havuyacht.docs where id = md5('d2')::uuid; perform havuyacht.restore(d, k, 'back');
  assert (select member from havuyacht.photos_files where id = 'F2') = b, 'תמונות של חשבון שאוחד חוזרות לחשבון שנשאר';
  assert not exists (select 1 from havuyacht.members where id = c) and (select member from havuyacht.docs where id = md5('d2')::uuid) = b and not exists (select 1 from havuyacht.docs where position(c::text in body::text) > 0) and (select (body -> 'amt' ->> b::text)::int from havuyacht.docs where id = md5('d2')::uuid) = 120, 'איחוד נשמר';
  -- מכשיר שנותק בכוונה לא חוזר משחזור
  perform public.havuyacht_call('cut', ta, jsonb_build_object('id', b)); perform havuyacht.restore(d, k, 'back'); assert public.havuyacht_call('me', tb) ->> 'status' = '401', 'טלפון שנותק נשאר בחוץ';
  -- ניקוי ישנים
  insert into havuyacht.backups (day, data, docs, sum) select current_date - i, 'x', 0, 'x' from generate_series(2, 120) i; perform havuyacht.backup(); select count(*) into n from havuyacht.backups where kind = 'night'; assert n between 20 and 22, 'ניקוי ' || n;
  -- כישלון לא מוחק את הקיים
  update havuyacht.backup_key set code = null where false; alter table havuyacht.backups add constraint broken check (docs < 0) not valid; perform havuyacht.backup_step(); assert (select count(*) from havuyacht.backups where kind = 'night') = n, 'כישלון לא פוגע בקיים'; alter table havuyacht.backups drop constraint broken;
end $$;
do $$ begin assert not has_function_privilege('anon', 'havuyacht.restore(text,text,text)', 'execute') and not has_function_privilege('anon', 'havuyacht.backup(text)', 'execute') and not has_schema_privilege('anon', 'havuyacht', 'usage') and not has_table_privilege('anon', 'havuyacht.backup_key', 'select') and not has_function_privilege('authenticated', 'public.havuyacht_backup(text)', 'execute'), 'הרשאות'; end $$;
