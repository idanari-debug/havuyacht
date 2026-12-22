-- תקיפות על אפליקציה אישית. מחליפים APP בקידומת. בשרת האמיתי מריצים רק בתוך בלוק שמסתיים בשגיאה, כדי שהכל יתבטל.
do $$
declare A constant text := '{"sub":"00000000-0000-0000-0000-00000000000a","aal":"aal2"}'; A1 constant text := '{"sub":"00000000-0000-0000-0000-00000000000a","aal":"aal1"}'; B constant text := '{"sub":"00000000-0000-0000-0000-00000000000b","aal":"aal2"}';
  n int; who text; q text; bad text := '';
begin
  perform set_config('request.jwt.claims', A, true); set local role authenticated;
  insert into public.APP_docs (id, body) values ('11111111-0000-4000-8000-000000000001', '{"v":0}');
  for i in 1..14 loop update public.APP_docs set body = jsonb_build_object('v', i); end loop;
  select count(*) into n from public.APP_docs; if n <> 1 then bad := bad || ' הבעלים לא רואה את שלו;'; end if;
  foreach who in array array['owner-no-code', 'other', 'anon'] loop
    reset role; perform set_config('request.jwt.claims', case who when 'owner-no-code' then A1 when 'other' then B else '' end, true);
    if who = 'anon' then set local role anon; else set local role authenticated; end if;
    begin select count(*) into n from public.APP_docs; if n > 0 then bad := bad || who || ' קרא;'; end if; exception when insufficient_privilege then null; end;
    begin update public.APP_docs set body = '{"x":1}'; get diagnostics n = row_count; if n > 0 then bad := bad || who || ' שינה;'; end if; exception when insufficient_privilege then null; end;
    begin insert into public.APP_docs (id, owner, body) values (gen_random_uuid(), '00000000-0000-0000-0000-00000000000a', '{}'); bad := bad || who || ' שתל;'; exception when insufficient_privilege then null; end;
    foreach q in array array['delete from public.APP_docs', 'truncate public.APP_docs', 'select 1 from public.APP_history', 'select public.APP_touch()'] loop
      begin execute q; bad := bad || who || ' הריץ: ' || q || ';'; exception when insufficient_privilege or feature_not_supported then null; when others then null; end; end loop;
  end loop;
  reset role; select count(*) into n from public.APP_history; if n <> 10 then bad := bad || ' היסטוריה: ' || n || ';'; end if;
  if (select max(coalesce((body ->> 'v')::int, -1)) from public.APP_docs) <> 14 then bad := bad || ' הנתון השתנה;'; end if;
  if bad <> '' then raise exception 'נכשל:%', bad; end if; raise notice 'כל התקיפות נחסמו';
end $$;
