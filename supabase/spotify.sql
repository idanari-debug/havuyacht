-- פלייליסט אוטומטי בספוטיפיי. החיבור של חבר אחד יושב בסכמה הסגורה, ורק פונקציית השרת havuyacht-spotify נוגעת בו.
create table if not exists havuyacht.spotify (grp uuid primary key references havuyacht.groups on delete cascade, member uuid references havuyacht.members on delete set null, client text, usr text, playlist text, refresh text, access text, access_until timestamptz, linked_at timestamptz, new_member uuid, new_client text, state_hash text unique, verifier text, state_at timestamptz, lock_until timestamptz not null default '-infinity');
create table if not exists havuyacht.spotify_songs (song uuid primary key, grp uuid not null references havuyacht.groups on delete cascade, k text not null, uri text, at timestamptz not null default now());
create index if not exists spotify_songs_grp on havuyacht.spotify_songs (grp);
alter table havuyacht.spotify enable row level security; alter table havuyacht.spotify_songs enable row level security;

create or replace function public.havuyacht_spotify(a text, b jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m havuyacht.members; s havuyacht.spotify; x jsonb; h constant text := encode(sha256(convert_to(coalesce(b ->> 't', ''), 'UTF8')), 'hex');
begin
  -- חזרה מספוטיפיי: המפתח החד־פעמי תקף רבע שעה ונמחק בשימוש
  if a = 'finish' then
    select * into s from havuyacht.spotify y where y.state_hash = encode(sha256(convert_to(coalesce(b ->> 'state', ''), 'UTF8')), 'hex') and y.state_at > now() - interval '15 minutes' for update;
    if s.grp is null then return '{"error":"expired"}'; end if;
    update havuyacht.spotify y set state_hash = null, verifier = null where y.grp = s.grp;
    return jsonb_build_object('grp', s.grp, 'member', s.new_member, 'client', s.new_client, 'verifier', s.verifier, 'usr', s.usr, 'playlist', s.playlist);
  end if;
  if a = 'linked' then
    select * into s from havuyacht.spotify y where y.grp = (b ->> 'grp')::uuid for update;
    if s.playlist is distinct from b ->> 'playlist' then delete from havuyacht.spotify_songs y where y.grp = s.grp; end if;
    update havuyacht.spotify y set member = (b ->> 'member')::uuid, client = b ->> 'client', usr = b ->> 'usr', playlist = b ->> 'playlist', refresh = b ->> 'refresh', access = b ->> 'access', access_until = now() + make_interval(secs => (b ->> 'secs')::int - 60), linked_at = now(), lock_until = '-infinity' where y.grp = s.grp;
    if s.playlist is distinct from b ->> 'playlist' then
      insert into havuyacht.docs (id, grp, member, body) values (gen_random_uuid(), s.grp, (b ->> 'member')::uuid, jsonb_build_object('type', 'plist', 'app', 'spotify', 'auto', true, 'url', b ->> 'url', 'at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')));
    end if;
    return '{"ok":true}';
  end if;
  if a = 'token' then update havuyacht.spotify y set access = b ->> 'access', access_until = now() + make_interval(secs => (b ->> 'secs')::int - 60), refresh = coalesce(b ->> 'refresh', y.refresh) where y.grp = (b ->> 'grp')::uuid; return '{"ok":true}'; end if;
  if a = 'broken' then update havuyacht.spotify y set refresh = null, access = null, lock_until = '-infinity' where y.grp = (b ->> 'grp')::uuid; return '{"ok":true}'; end if;
  if a = 'song' then   -- תוצאה של שיר אחד. נרשמת מיד, כדי שתקלה באמצע לא תוסיף אותו פעמיים
    select * into s from havuyacht.spotify y where y.grp = (b ->> 'grp')::uuid;
    update havuyacht.docs d set deleted_at = now(), updated_at = now() where d.grp = s.grp and d.deleted_at is null and d.body ->> 'type' = 'inpl' and d.body ->> 'of' = b ->> 'song' and d.body ->> 'app' = 'spotify' and d.body ? 'auto';
    if b ->> 'k' is null then delete from havuyacht.spotify_songs y where y.song = (b ->> 'song')::uuid and y.grp = s.grp; return '{"ok":true}'; end if;
    insert into havuyacht.spotify_songs as y (song, grp, k, uri) values ((b ->> 'song')::uuid, s.grp, b ->> 'k', b ->> 'uri') on conflict (song) do update set k = excluded.k, uri = excluded.uri, at = now() where y.grp = s.grp;
    if b ->> 'uri' is not null and s.member is not null then
      insert into havuyacht.docs (id, grp, member, body) values (gen_random_uuid(), s.grp, s.member, jsonb_build_object('type', 'inpl', 'of', b ->> 'song', 'app', 'spotify', 'auto', true, 'at', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')));
    end if;
    return '{"ok":true}';
  end if;
  if a = 'unlock' then update havuyacht.spotify y set lock_until = '-infinity' where y.grp = (b ->> 'grp')::uuid; return '{"ok":true}'; end if;

  -- מכאן: פעולות של חבר, לפי המפתח האישי שלו
  select * into m from havuyacht.members y where y.token_hash = h;
  if m.id is null then return jsonb_build_object('error', 'צריך להצטרף מחדש', 'status', 401); end if;
  select * into s from havuyacht.spotify y where y.grp = m.grp;
  if a = 'start' then
    if s.refresh is not null and s.member is distinct from m.id then return jsonb_build_object('error', 'ספוטיפיי כבר מחובר על ידי חבר אחר', 'status', 403); end if;
    if coalesce(b ->> 'client', s.client) !~ '^[0-9a-f]{32}$' or coalesce(b ->> 'client', s.client) is null then return jsonb_build_object('error', 'המזהה לא נראה נכון. מעתיקים את כל 32 התווים', 'status', 400); end if;
    insert into havuyacht.spotify as y (grp, new_member, new_client, state_hash, verifier, state_at) values (m.grp, m.id, coalesce(b ->> 'client', s.client), encode(sha256(convert_to(b ->> 'state', 'UTF8')), 'hex'), b ->> 'verifier', now())
      on conflict (grp) do update set new_member = excluded.new_member, new_client = excluded.new_client, state_hash = excluded.state_hash, verifier = excluded.verifier, state_at = excluded.state_at;
    return jsonb_build_object('client', coalesce(b ->> 'client', s.client));
  end if;
  if a = 'status' then return jsonb_build_object('linked', s.playlist is not null, 'broken', s.playlist is not null and s.refresh is null, 'by', s.member, 'known', s.client is not null, 'until', s.linked_at + interval '180 days'); end if;
  if a = 'begin' then
    if s.refresh is null then return '{"off":true}'; end if;
    update havuyacht.spotify y set lock_until = now() + interval '90 seconds' where y.grp = m.grp and y.lock_until < now() returning * into s;
    if s.grp is null or not found then return '{"busy":true}'; end if;
    return jsonb_build_object('grp', s.grp, 'client', s.client, 'playlist', s.playlist, 'refresh', s.refresh, 'access', case when s.access_until > now() then s.access end,
      -- שיר שלא נמצא נבדק שוב אחרי יום. שיר שסומן ביד כנוסף אחרי החיבור לא נוגעים בו
      'add', (select coalesce(jsonb_agg(q.j order by q.c), '[]') from (select d.created_at c, jsonb_build_object('id', d.id, 'title', d.body ->> 'title', 'artist', d.body ->> 'artist', 'aid', d.body ->> 'aid', 'old', o.uri) j from havuyacht.docs d left join havuyacht.spotify_songs o on o.song = d.id
        where d.grp = m.grp and d.deleted_at is null and d.body ->> 'type' = 'song' and coalesce(d.body ->> 'title', '') <> '' and (o.song is null or o.k <> concat_ws('|', d.body ->> 'title', d.body ->> 'artist', d.body ->> 'aid') or o.uri is null and o.at < now() - interval '1 day')
        and not exists (select 1 from havuyacht.docs i where i.grp = m.grp and i.deleted_at is null and i.body ->> 'type' = 'inpl' and i.body ->> 'app' = 'spotify' and i.body ->> 'of' = d.id::text and not i.body ? 'auto' and i.created_at > s.linked_at) order by d.created_at limit 12) q),
      'del', (select coalesce(jsonb_agg(jsonb_build_object('id', o.song, 'uri', o.uri)), '[]') from havuyacht.spotify_songs o left join havuyacht.docs d on d.id = o.song and d.deleted_at is null where o.grp = m.grp and d.id is null),
      'have', (select coalesce(jsonb_agg(jsonb_build_object('id', o.song, 'uri', o.uri)), '[]') from havuyacht.spotify_songs o join havuyacht.docs d on d.id = o.song and d.deleted_at is null where o.grp = m.grp and o.uri is not null));
  end if;
  return jsonb_build_object('error', 'פעולה לא מוכרת', 'status', 400);
end $$;
revoke all on function public.havuyacht_spotify(text, jsonb) from public, anon, authenticated;
grant execute on function public.havuyacht_spotify(text, jsonb) to service_role;
