-- אחרי group.sql, push.sql, launch.sql. ההשקה: מי מצלצל, מתי, ופעם אחת בלבד
do $$ declare g uuid; a uuid; b uuid; c uuid; n int; t text; begin
  insert into havuyacht.groups (code_hash) values ('launch-test') returning id into g;
  insert into havuyacht.members (grp, name, token_hash) values (g, 'א', 'la') returning id into a; insert into havuyacht.members (grp, name, token_hash) values (g, 'ב', 'lb') returning id into b; insert into havuyacht.members (grp, name, token_hash) values (g, 'ג', 'lc') returning id into c;
  insert into havuyacht.push_subs (endpoint, member, p256dh, auth) values ('e1', a, 'x', 'y'), ('e2', b, 'x', 'y');
  update havuyacht.clock set v = (now() + interval '1 day')::text where k = 'launch';
  perform havuyacht.tell(a, 'new', 'שיר חדש', '', 'home', null, 'song'); perform havuyacht.tell(a, 'money', 'הוצאה', '', 'home', null, 'exp');
  select count(*) into n from havuyacht.push_queue where member in (a, b); assert n = 0, 'תוכן צלצל לפני ההשקה';
  perform havuyacht.tell(a, 'new', 'ב על הסיפון', '', 'home', null, 'join'); select count(*) into n from havuyacht.push_queue where member = a and due <= now(); assert n = 1, 'הצטרפות לא מיידית'; delete from havuyacht.push_queue;
  perform havuyacht.launch_step(havuyacht.launch_at() - interval '11 minutes'); select count(*) into n from havuyacht.push_queue; assert n = 0, 'צלצל מוקדם מדי';
  perform havuyacht.launch_step(havuyacht.launch_at() - interval '10 minutes'); perform havuyacht.launch_step(havuyacht.launch_at() - interval '5 minutes'); select count(*) into n from havuyacht.push_queue; assert n = 2, 'עשר דקות לפני: ' || n;
  perform havuyacht.launch_step(havuyacht.launch_at()); perform havuyacht.launch_step(havuyacht.launch_at() + interval '5 minutes'); select count(*) into n from havuyacht.push_queue; assert n = 4, 'ברגע עצמו: ' || n;
  update havuyacht.clock set v = (now() + interval '2 days')::text where k = 'launch'; perform havuyacht.launch_step(havuyacht.launch_at()); select count(*) into n from havuyacht.push_queue; assert n = 6, 'אחרי דחייה מצלצל שוב: ' || n;
  delete from havuyacht.push_queue; update havuyacht.clock set v = (now() - interval '2 hours')::text where k = 'launch'; perform havuyacht.launch_step(); select count(*) into n from havuyacht.push_queue; assert n = 0, 'איחור גדול לא מצלצל';
  perform havuyacht.tell(a, 'money', 'הוצאה', '', 'home', null, 'exp'); perform havuyacht.tell(a, 'new', 'שיר', '', 'home', null, 'song'); select count(*) into n from havuyacht.push_queue where member = a; assert n = 2, 'אחרי ההשקה הכל כרגיל'; select count(*) into n from havuyacht.push_queue where due > now(); assert n = 1, 'והמקובץ מקובץ';
  perform havuyacht.tick(); raise notice 'ההשקה בשרת: עבר';
end $$;
