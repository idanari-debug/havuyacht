-- הכרעת הצבעות, "על ההגה" והתראה שבועית. רץ אחרי group.sql, push.sql, photos.sql, launch.sql ו־helm.sql
do $$
declare bad text := ''; g uuid; a text := repeat('a1', 32); b text := repeat('b1', 32); c text := repeat('c1', 32); v text; n int; j jsonb; ia uuid; ib uuid; ic uuid; T text; i int; s1 int := 0;
  P constant text := '66666666-0000-4000-8000-0000000000';
begin
  update havuyacht.clock set v = '2020-01-01T00:00:00Z' where k = 'launch';
  insert into havuyacht.groups (code_hash) values (encode(sha256('HELMCODE1234'), 'hex')) returning id into g;
  for v in select unnest(array[a, b, c]) loop perform public.havuyacht_call('join', null, jsonb_build_object('code', 'HELMCODE1234', 'name', 'חבר ' || left(v, 1), 'key', v, 'sure', true)); perform public.havuyacht_call('push_on', v, jsonb_build_object('endpoint', 'https://web.push.apple.com/' || left(v, 5), 'p256dh', repeat('B', 87), 'auth', repeat('A', 22))); end loop;
  select id into ia from havuyacht.who(encode(sha256(convert_to(a, 'UTF8')), 'hex')); select id into ib from havuyacht.who(encode(sha256(convert_to(b, 'UTF8')), 'hex')); select id into ic from havuyacht.who(encode(sha256(convert_to(c, 'UTF8')), 'hex'));
  create temp table z (n int); create function pg_temp.pu(k text, i text, b jsonb) returns jsonb language sql as $f$ select public.havuyacht_call('put', k, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', '66666666-0000-4000-8000-0000000000' || i, 'body', b)))) $f$;
  create function pg_temp.bo(i text) returns jsonb language sql as $f$ select body from havuyacht.docs where id = ('66666666-0000-4000-8000-0000000000' || i)::uuid $f$;
  create function pg_temp.ve(i text) returns jsonb language sql as $f$ select body from havuyacht.docs where id = havuyacht.fixed('verdict 66666666-0000-4000-8000-0000000000' || i) $f$;
  delete from havuyacht.push_queue; update havuyacht.members set notes = '{"quiet":false}';
  -- הצבעה בלי זמן סיום מקבלת 48 שעות, ולא נסגרת
  perform pg_temp.pu(a, '01', '{"type":"poll","title":"איפה?","opts":["ים","נמל","חוף"]}'); perform havuyacht.tick();
  if havuyacht.stamp(pg_temp.bo('01') ->> 'until') not between now() + interval '47 hours 59 minutes' and now() + interval '48 hours 1 minute' or pg_temp.bo('01') ->> 'closed' = 'true' then bad := bad || ' 48 שעות;'; end if;
  perform pg_temp.pu(a, '02', '{"type":"vote","of":"66666666-0000-4000-8000-000000000001","opt":1}'); perform pg_temp.pu(b, '03', '{"type":"vote","of":"66666666-0000-4000-8000-000000000001","opt":1}');
  perform havuyacht.tick(); if pg_temp.ve('01') is not null then bad := bad || ' נסגרה מוקדם;'; end if;
  -- כולם הצביעו: לא מיד, ורק אחרי דקה של שקט
  perform pg_temp.pu(c, '04', '{"type":"vote","of":"66666666-0000-4000-8000-000000000001","opt":0}'); perform havuyacht.tick(); if pg_temp.ve('01') is not null then bad := bad || ' לא חיכתה לאחרון;'; end if;
  update havuyacht.docs set updated_at = now() - interval '4 minutes' where body ->> 'type' = 'vote'; delete from havuyacht.push_queue; perform havuyacht.tick(); perform havuyacht.tick(); j := pg_temp.ve('01');
  if j is null or j ->> 'win' <> '1' or j -> 'cnt' <> '[1,2,0]' or j ->> 'n' <> '3' or j ? 'sea' or pg_temp.bo('01') ->> 'closed' <> 'true' then bad := bad || ' הכרעה: ' || coalesce(j::text, 'אין'); end if;
  select count(*) into n from havuyacht.push_queue where title = 'הוכרע: נמל'; if n <> 3 or (select count(*) from havuyacht.push_queue) <> 3 then bad := bad || ' צלצולי הכרעה: ' || n || '/' || (select count(*) from havuyacht.push_queue); end if;
  -- הצבעה מהירה: ההתראה אומרת עד מתי, ומי שפותח את הרשימה בדיוק אז כבר מקבל את ההכרעה
  delete from havuyacht.push_queue; perform pg_temp.pu(a, '07', jsonb_build_object('type', 'poll', 'title', 'עכשיו?', 'opts', '["כן","לא"]'::jsonb, 'mins', 10, 'until', havuyacht.iso(now() + interval '10 minutes'))); if (select count(*) from havuyacht.push_queue where title ~ '^הצבעה חדשה, עד \d\d:\d\d$') <> 2 then bad := bad || ' צלצול מהיר;'; end if;
  perform pg_temp.pu(a, '08', '{"type":"vote","of":"66666666-0000-4000-8000-000000000007","opt":0}'); update havuyacht.docs set body = body || jsonb_build_object('until', havuyacht.iso(now() - interval '1 second')) where id = (P || '07')::uuid;
  if public.havuyacht_call('list', c)::text not like '%"win": 0%' then bad := bad || ' לא הוכרעה בכניסה;'; end if; perform pg_temp.pu(a, '07', '{"type":"poll","title":"עכשיו?","closed":true}'); delete from havuyacht.docs where id in ((P || '07')::uuid, (P || '08')::uuid, havuyacht.fixed('verdict ' || P || '07'));
  -- טלפון ישן ששומר את ההצבעה בלי closed לא פותח אותה מחדש. re חדש כן פותח, ואז מוכרעת שוב
  perform pg_temp.pu(a, '01', '{"type":"poll","title":"איפה??","opts":["ים","נמל","חוף"]}'); if pg_temp.bo('01') ->> 'closed' is distinct from 'true' then bad := bad || ' נפתחה בטעות;'; end if;
  perform pg_temp.pu(a, '01', jsonb_build_object('type', 'poll', 'title', 'איפה??', 'opts', '["ים","נמל","חוף"]'::jsonb, 'closed', false, 're', 'x1', 'until', havuyacht.iso(now() + interval '1 day'))); if pg_temp.bo('01') ->> 'closed' = 'true' then bad := bad || ' לא נפתחה מחדש;'; end if;
  -- סגירה ביד: מוכרע באותו רגע, צלצול אחד לאדם
  delete from havuyacht.push_queue; perform pg_temp.pu(a, '01', '{"type":"poll","title":"איפה??","opts":["ים","נמל","חוף"],"closed":true,"re":"x1"}'); if (select count(*) from havuyacht.push_queue) <> 3 or (select count(*) from havuyacht.docs where grp = g and body ->> 'type' = 'verdict') <> 1 then bad := bad || ' סגירה ביד: ' || (select count(*) from havuyacht.push_queue); end if;
  -- תיקו: הים מכריע, רק בין המובילים, ולא תמיד אותו אחד
  perform pg_temp.pu(b, '10', '{"type":"poll","title":"תיקו","opts":["א","ב","ג"],"multi":true}'); perform pg_temp.pu(a, '11', '{"type":"vote","of":"66666666-0000-4000-8000-000000000010","opt":0,"picks":[0,2]}'); perform pg_temp.pu(b, '12', '{"type":"vote","of":"66666666-0000-4000-8000-000000000010","opt":0,"picks":[0,2]}');
  for i in 1..40 loop perform havuyacht.poll_shut((P || '10')::uuid); j := pg_temp.ve('10'); if j ->> 'win' not in ('0', '2') or j ->> 'sea' <> 'true' or j -> 'tie' <> '[0,2]' then bad := bad || ' תיקו: ' || j; exit; end if; s1 := s1 + (j ->> 'win')::int; end loop; if s1 in (0, 80) then bad := bad || ' הים תמיד בוחר אותו דבר;'; end if;
  -- אף אחד לא הצביע: נסגרת בזמן, בלי מנצח ובלי צלצול לכולם
  perform pg_temp.pu(c, '20', jsonb_build_object('type', 'poll', 'title', 'ריקה', 'opts', '["א","ב"]'::jsonb, 'until', havuyacht.iso(now() - interval '1 minute'))); delete from havuyacht.push_queue; perform havuyacht.tick(); if pg_temp.ve('20') is null or pg_temp.ve('20') ? 'win' or (select count(*) from havuyacht.push_queue) <> 1 then bad := bad || ' ריקה: ' || coalesce(pg_temp.ve('20')::text, 'אין') || (select count(*) from havuyacht.push_queue); end if;
  -- ערכים משובשים לא מפילים
  for v in select unnest(array['zzz', '9999-99-99T99:99:99Z', '2027-02-31T00:00:00Z', '']) loop perform pg_temp.pu(c, '21', jsonb_build_object('type', 'poll', 'title', 'שבור', 'opts', '["א","ב"]'::jsonb, 'until', v)); perform havuyacht.tick(); end loop; perform pg_temp.pu(c, '22', '{"type":"poll","title":"בלי","until":"2020-01-01T00:00:00Z"}'); perform pg_temp.pu(c, '23', '{"type":"vote","of":"66666666-0000-4000-8000-000000000021","opt":"99999999999"}'); perform pg_temp.pu(c, '24', '{"type":"vote","of":"66666666-0000-4000-8000-000000000021","picks":["x",7,null]}');
  perform havuyacht.poll_shut((P || '21')::uuid); if pg_temp.ve('21') is null or pg_temp.ve('21') ? 'win' then bad := bad || ' קול משובש נספר: ' || coalesce(pg_temp.ve('21')::text, 'אין'); end if; perform havuyacht.tick();
  -- אי אפשר לזייף הכרעה או הכתרה
  if pg_temp.pu(c, '30', '{"type":"helm","p":999}') ->> 'status' is distinct from '403' or pg_temp.pu(c, '31', '{"type":"verdict","win":1}') ->> 'status' is distinct from '403' then bad := bad || ' זיוף עבר;'; end if;
  j := public.havuyacht_call('put', a, jsonb_build_object('rows', jsonb_build_array(jsonb_build_object('id', havuyacht.fixed('verdict ' || P || '01'), 'body', '{"type":"song"}'::jsonb)))); if j ->> 'status' is distinct from '403' then bad := bad || ' הכרעה נדרסה;'; end if;
  -- ---------- דירוג ----------
  delete from havuyacht.docs where grp = g; perform pg_temp.pu(a, '40', '{"type":"task","title":"מונית","need":1,"due":"2027-05-01"}'); perform pg_temp.pu(a, '41', '{"type":"gear","title":"פותחן","need":2}'); perform pg_temp.pu(a, '42', '{"type":"gear","title":"קרם","each":true}');
  perform pg_temp.pu(b, '43', '{"type":"claim","of":"66666666-0000-4000-8000-000000000040","st":"done"}'); for i in 50..69 loop perform pg_temp.pu(c, i::text, '{"type":"song","title":"ש"}'); end loop;
  perform pg_temp.pu(a, '44', '{"type":"poll","title":"סודית","opts":["א","ב"],"anon":true}'); perform pg_temp.pu(b, '45', '{"type":"vote","of":"66666666-0000-4000-8000-000000000044","opt":0}');
  j := public.havuyacht_call('list', a) -> 'rank' -> 'week'; if j -> 0 ->> 'id' <> ic::text or j -> 0 ->> 'p' <> '8' then bad := bad || ' תקרה: ' || j; end if; if j -> 1 ->> 'id' <> ib::text or j -> 1 -> 'k' <> '{"take":3,"done":3}' then bad := bad || ' ניקוד או דליפה אנונימית: ' || (j -> 1); end if; if j -> 2 ->> 'p' <> '5' then bad := bad || ' הוספה: ' || (j -> 2); end if;
  -- לפני ההשקה לא נספר
  update havuyacht.clock set v = havuyacht.iso(now() + interval '1 hour') where k = 'launch'; if (public.havuyacht_call('list', a) -> 'rank' -> 'way' -> 0 ->> 'p')::int <> 0 then bad := bad || ' לפני ההשקה נספר;'; end if; update havuyacht.clock set v = '2020-01-01T00:00:00Z' where k = 'launch';
  -- השבועות: ראשון נמתח, ובשבת בשמונה מתחלף
  if havuyacht.week_of('2026-12-25T22:00:00+02:00') <> '2026-12-26' or havuyacht.week_of('2027-01-02T19:59:00+02:00') <> '2026-12-26' or havuyacht.week_of('2027-01-02T20:00:00+02:00') <> '2027-01-02' or havuyacht.week_of('2027-01-08T12:00:00+02:00') <> '2027-01-02' or havuyacht.week_end('2027-03-20') <> '2027-03-27T20:00:00+03:00'::timestamptz then bad := bad || ' שבועות;'; end if;
  update havuyacht.docs set created_at = '2026-12-30T12:00:00+02:00', updated_at = '2026-12-30T12:00:00+02:00' where grp = g; delete from havuyacht.push_queue;
  perform havuyacht.helm_step('2027-01-02T19:55:00+02:00'); if exists (select 1 from havuyacht.docs where grp = g and body ->> 'type' = 'helm') then bad := bad || ' הכתרה מוקדמת;'; end if;
  perform havuyacht.helm_step('2027-01-02T20:01:00+02:00'); perform havuyacht.helm_step('2027-01-02T20:06:00+02:00'); select count(*) into n from havuyacht.docs where grp = g and body ->> 'type' = 'helm' and member = ic; if n <> 1 or (select count(*) from havuyacht.push_queue) <> 3 then bad := bad || ' הכתרה: ' || n || '/' || (select count(*) from havuyacht.push_queue); end if;
  perform havuyacht.helm_step('2027-01-09T20:01:00+02:00'); if (select count(*) from havuyacht.docs where grp = g and body ->> 'type' = 'helm') <> 1 then bad := bad || ' הוכתר שבוע ריק;'; end if;
  perform havuyacht.helm_step('2027-06-12T11:59:00+03:00'); perform havuyacht.helm_step('2027-06-12T12:01:00+03:00'); perform havuyacht.helm_step('2027-06-12T12:06:00+03:00'); if (select count(*) from havuyacht.docs where grp = g and body ->> 'way' = 'true') <> 1 then bad := bad || ' מצטיין הדרך;'; end if;
  -- ---------- חמישי ----------
  delete from havuyacht.push_queue; perform havuyacht.nag_step('2026-12-30T18:10:00+02:00'); perform havuyacht.nag_step('2026-12-31T17:55:00+02:00'); if exists (select 1 from havuyacht.push_queue) then bad := bad || ' לא בזמן;'; end if;
  perform havuyacht.nag_step('2026-12-31T18:03:00+02:00'); perform havuyacht.nag_step('2026-12-31T18:08:00+02:00'); select count(*) into n from havuyacht.push_queue where title = 'דבר אחד עוד מחכה למישהו' and body = 'פותחן' and url = 'lists'; if n <> 3 or (select count(*) from havuyacht.push_queue) <> 3 then bad := bad || ' חמישי: ' || (select coalesce(string_agg(title || '/' || body, ';'), 'כלום') from havuyacht.push_queue); end if;
  perform pg_temp.pu(b, '46', '{"type":"claim","of":"66666666-0000-4000-8000-000000000041","st":"doing"}'); perform pg_temp.pu(c, '47', '{"type":"claim","of":"66666666-0000-4000-8000-000000000041","st":"doing"}'); delete from havuyacht.push_queue; perform havuyacht.nag_step('2027-01-07T18:03:00+02:00'); if exists (select 1 from havuyacht.push_queue) then bad := bad || ' הכל נלקח וצלצל;'; end if;
  if bad <> '' then raise exception '%', bad; end if;
end $$;
