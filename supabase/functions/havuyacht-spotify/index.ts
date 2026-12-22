// פלייליסט אוטומטי בספוטיפיי. חבר אחד עם פרימיום מאשר פעם אחת, ומאז השרת מוסיף ומסיר שירים לפי הרשימה באפליקציה.
// בלי מפתח סודי: החיבור עובד בשיטה שלא דורשת אותו (PKCE). אסימוני הגישה נשארים במסד ולא יוצאים לאפליקציה.
const ORIGIN = 'https://idanari-debug.github.io', PAGE = ORIGIN + '/havuyacht/connected.html';
const H = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Headers': 'apikey, content-type', 'Access-Control-Allow-Methods': 'POST', Vary: 'Origin', 'Content-Type': 'application/json' };
const out = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: H });
const back = (r: string) => new Response(null, { status: 302, headers: { Location: PAGE + '#' + r, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rnd = () => b64(crypto.getRandomValues(new Uint8Array(48)));
const go = (u: string, o: RequestInit = {}) => fetch(u, { ...o, signal: AbortSignal.timeout(10000) });
class Stop extends Error { kind: string; constructor(kind: string) { super(kind); this.kind = kind; } }

// ---------- התאמת שיר ----------
export const norm = (s: unknown) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[([](?:feat|ft|with|remaster|live|עם)[^)\]]*[)\]]/g, ' ').replace(/ - .*(remaster|version|edit|mix|live).*$/, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const same = (x: string, y: string) => !!x && !!y && (x === y || (Math.min(x.length, y.length) > 3 && (` ${x} `.includes(` ${y} `) || ` ${y} `.includes(` ${x} `))));
type Name = { title: string; artist: string };
// שם ומבצע תואמים, או אורך זהה יחד עם אחד מהם. כשהשפה שונה (עברית מול אנגלית) אורך כמעט זהה בין התוצאות הראשונות מספיק
export function pick(names: Name[], ms: number, tracks: any[]) {
  let best = null, top = 0;
  tracks.forEach((t, i) => {
    if (!t || !/^spotify:track:\w+$/.test(t.uri || '')) return;
    const ti = names.some(n => same(norm(n.title), norm(t.name))), ar = names.some(n => (t.artists || []).some((a: any) => same(norm(n.artist), norm(a.name)))), d = ms && t.duration_ms ? Math.abs(ms - t.duration_ms) : 1e9;
    const s = (ti && ar ? 10 : 0) + (d <= 3000 && (ti || ar) ? 6 : 0) + (d <= 1500 && i < 3 ? 3 : 0) + (ti && names.every(n => !n.artist) ? 4 : 0) - i / 100;
    if (s > 2.5 && s > top) { top = s; best = t.uri; }
  });
  return best as string | null;
}
export async function find(song: any, api: (p: string) => Promise<any>) {
  const names: Name[] = [{ title: String(song.title || ''), artist: String(song.artist || '') }]; let ms = 0;
  if (/^\d+$/.test(song.aid || '')) for (const c of ['us', 'il']) { try { const r = (await (await go(`https://itunes.apple.com/lookup?id=${song.aid}&country=${c}`)).json()).results?.[0]; if (r) { ms = r.trackTimeMillis || 0; if (r.trackName) names.push({ title: r.trackName, artist: r.artistName || '' }); break; } } catch { /* ממשיכים בלי */ } }
  const seen = new Set<string>();
  for (const n of names) { const q = `${n.title} ${n.artist}`.trim().slice(0, 120); if (seen.has(q)) continue; seen.add(q); const j = await api('/search?' + new URLSearchParams({ q, type: 'track', limit: '10' })), u = pick(names, ms, j?.tracks?.items || []); if (u) return u; }
  return null;
}

export async function handle(req: Request, base: string, secret: string): Promise<Response> {
  const db = async (a: string, b: unknown) => { const r = await go(base + '/rest/v1/rpc/havuyacht_spotify', { method: 'POST', headers: { apikey: secret, Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' }, body: JSON.stringify({ a, b }) }); if (!r.ok) throw new Error('db ' + r.status); return r.json(); };
  const cb = base + '/functions/v1/havuyacht-spotify';
  const token = async (p: Record<string, string>) => { const r = await go('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(p).toString() }); const j = await r.json().catch(() => ({})); if (r.ok && j.access_token) return j; throw new Stop(j.error === 'invalid_grant' ? 'grant' : 'later'); };
  const sp = (access: string) => async (p: string, method = 'GET', body?: unknown) => { const r = await go('https://api.spotify.com/v1' + p, { method, headers: { Authorization: 'Bearer ' + access, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); if (r.ok) return r.json().catch(() => ({})); console.error('spotify', method, p.split('?')[0], r.status); throw new Stop(r.status === 403 ? 'forbidden' : r.status === 401 ? 'grant401' : 'later'); };

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H });
  if (req.method === 'GET') {   // חזרה מספוטיפיי
    const q = new URL(req.url).searchParams, state = q.get('state') || '', code = q.get('code') || '';
    if (!state) return back('bad');
    try {
      const s = await db('finish', { state }); if (s.error) return back('expired'); if (!code) return back('denied');
      const t = await token({ grant_type: 'authorization_code', code, redirect_uri: cb, client_id: s.client, code_verifier: s.verifier }), api = sp(t.access_token), me = await api('/me');
      let playlist = s.usr === me.id ? s.playlist : null;
      if (!playlist) playlist = (await api('/me/playlists', 'POST', { name: 'Havuyacht', public: true, description: 'Trip playlist' })).id;
      if (!/^\w+$/.test(playlist || '') || !t.refresh_token) return back('failed');
      await db('linked', { grp: s.grp, member: s.member, client: s.client, usr: me.id, playlist, url: 'https://open.spotify.com/playlist/' + playlist, refresh: t.refresh_token, access: t.access_token, secs: t.expires_in || 3600 });
      return back('ok');
    } catch (e) { return back(e instanceof Stop && e.kind === 'forbidden' ? 'forbidden' : 'failed'); }
  }
  if (req.method !== 'POST') return out({ error: 'בקשה לא תקינה' }, 405);
  let b: any; try { b = await req.json(); } catch { return out({ error: 'בקשה לא תקינה' }, 400); }
  if (typeof b?.t !== 'string') return out({ error: 'צריך להצטרף מחדש' }, 401);
  let grp = '';
  try {
    if (b.a === 'status') { const s = await db('status', { t: b.t }); return out(s, s.status || 200); }
    if (b.a === 'start') {
      const state = rnd(), verifier = rnd(), s = await db('start', { t: b.t, state, verifier, ...(b.client ? { client: String(b.client).trim().toLowerCase() } : {}) }); if (s.error) return out(s, s.status);
      const ch = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
      return out({ url: 'https://accounts.spotify.com/authorize?' + new URLSearchParams({ client_id: s.client, response_type: 'code', redirect_uri: cb, state, scope: 'playlist-modify-public', code_challenge_method: 'S256', code_challenge: ch }) });
    }
    if (b.a !== 'sync') return out({ error: 'פעולה לא מוכרת' }, 400);
    const s = await db('begin', { t: b.t }); if (s.error) return out(s, s.status); if (s.off || s.busy) return out(s);
    grp = s.grp; let access = s.access;
    if (!access) { const t = await token({ grant_type: 'refresh_token', refresh_token: s.refresh, client_id: s.client }); access = t.access_token; await db('token', { grp, access, secs: t.expires_in || 3600, refresh: t.refresh_token || null }); }
    const api = sp(access), P = `/playlists/${s.playlist}/items`, have = new Map<string, string>(s.have.map((x: any) => [x.id, x.uri])); let n = 0, miss = 0;
    // שיר שמופיע פעמיים באפליקציה נכנס פעם אחת, ויוצא רק כשגם השני נמחק
    const drop = async (uri: string | null, id: string) => { have.delete(id); if (uri && ![...have.values()].includes(uri)) await api(P, 'DELETE', { items: [{ uri }] }); };
    for (const x of s.del) { await drop(x.uri, x.id); await db('song', { grp, song: x.id }); n++; }
    for (const x of s.add) {
      const k = [x.title, x.artist, x.aid].filter(v => v != null).join('|'), uri = await find(x, api);
      if (uri !== x.old) { if (x.old) await drop(x.old, x.id); if (uri && ![...have.values()].includes(uri)) await api(P, 'POST', { uris: [uri] }); }
      if (uri) { have.set(x.id, uri); n++; } else miss++;
      await db('song', { grp, song: x.id, k, uri });
    }
    await db('unlock', { grp }); return out({ n, miss, more: s.add.length === 12 });
  } catch (e) {
    const kind = e instanceof Stop ? e.kind : 'later';
    if (grp) await db(kind === 'grant' ? 'broken' : 'unlock', { grp }).catch(() => {});
    return out({ error: kind === 'grant' ? 'החיבור לספוטיפיי פג. צריך לחבר שוב' : kind === 'forbidden' ? 'ספוטיפיי לא מרשה לשנות את הפלייליסט' : 'ספוטיפיי לא עונה כרגע. ננסה שוב', kind }, 503);
  }
}
// @ts-ignore
if (typeof Deno !== 'undefined') Deno.serve((r: Request) => handle(r, Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!));
