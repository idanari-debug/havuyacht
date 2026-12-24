// אלבום משותף בגוגל דרייב. הקבצים עוברים ישר בין הטלפון לגוגל, והשרת רק נותן אישורים.
// העלאה: כתובת חד־פעמית לקובץ אחד. צפייה: אישור לשעה, לקריאה בלבד, שרואה רק את התיקייה של הטיול.
const ORIGIN = 'https://idanari-debug.github.io', PAGE = ORIGIN + '/havuyacht/connected.html';
const H = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Headers': 'apikey, content-type, x-t, x-id, x-range', 'Access-Control-Allow-Methods': 'POST, PUT', 'Access-Control-Max-Age': '7200', Vary: 'Origin', 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const out = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: H });
const back = (r: string) => new Response(null, { status: 302, headers: { Location: PAGE + '#g-' + r, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enc = (s: string) => new TextEncoder().encode(s), rnd = () => b64(crypto.getRandomValues(new Uint8Array(48)));
const go = (u: string, o: RequestInit = {}, ms = 15000) => fetch(u, { ...o, signal: AbortSignal.timeout(ms) });
const API = 'https://www.googleapis.com/drive/v3/files', UP = 'https://www.googleapis.com/upload/drive/v3/files', DIR = 'application/vnd.google-apps.folder', SCOPE = 'https://www.googleapis.com/auth/drive.file';
class Stop extends Error { kind: string; constructor(kind: string) { super(kind); this.kind = kind; } }
const SAY: Record<string, string> = { grant: 'החיבור לגוגל פג. מי שמנהל צריך לחבר שוב', full: 'נגמר המקום בתיקייה בגוגל', later: 'גוגל לא עונה כרגע. ננסה שוב', missing: 'הקובץ לא נמצא בגוגל' };

// אישור צפייה: חשבון קורא שהתיקייה שותפה איתו לצפייה בלבד
export async function viewer(email: string, pem: string) {
  const now = Math.floor(Date.now() / 1000), head = b64(enc('{"alg":"RS256","typ":"JWT"}')) + '.' + b64(enc(JSON.stringify({ iss: email, scope: 'https://www.googleapis.com/auth/drive.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })));
  const der = Uint8Array.from(atob(pem.replace(/-----[^-]+-----|\s/g, '')), c => c.charCodeAt(0)), key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  return head + '.' + b64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc(head))));
}

export async function handle(req: Request, base: string, secret: string): Promise<Response> {
  const db = async (a: string, b: unknown) => { const r = await go(base + '/rest/v1/rpc/havuyacht_photos', { method: 'POST', headers: { apikey: secret, Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' }, body: JSON.stringify({ a, b }) }); if (!r.ok) throw new Error('db ' + r.status); return r.json(); };
  const cb = base + '/functions/v1/havuyacht-photos';
  const token = async (p: Record<string, string>) => { const r = await go('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(p).toString() }); const j = await r.json().catch(() => ({})); if (r.ok && j.access_token) return j; console.error('google token', r.status, j.error); throw new Stop(j.error === 'invalid_grant' ? 'grant' : 'later'); };
  const why = async (r: Response) => { const t = await r.text().catch(() => ''); console.error('google', r.status, (t.match(/"reason":\s*"(\w+)"/) || [])[1]); return new Stop(/storageQuotaExceeded/.test(t) ? 'full' : r.status === 404 ? 'missing' : 'later'); };
  const dr = (at: string) => async (p: string, method = 'GET', body?: unknown) => { const r = await go(API + p, { method, headers: { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); if (r.ok) return r.json().catch(() => ({})); if (r.status === 409 && method === 'POST') return {}; throw await why(r); };
  const newId = async (d: ReturnType<typeof dr>) => (await d('/generateIds?count=1&space=drive&type=files')).ids[0] as string;

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H });
  if (req.method === 'GET') {   // חזרה מגוגל
    const q = new URL(req.url).searchParams, state = q.get('state') || '', code = q.get('code') || '';
    if (!state) return back('bad');
    try {
      const s = await db('finish', { state }); if (s.error) return back('expired'); if (!code) return back('denied');
      const t = await token({ grant_type: 'authorization_code', code, redirect_uri: cb, client_id: s.client, client_secret: s.secret, code_verifier: s.verifier });
      if (!String(t.scope || '').split(' ').includes(SCOPE)) return back('noscope'); if (!t.refresh_token) return back('failed');
      const d = dr(t.access_token); let folder = s.folder;
      // חיבור מחדש באותו חשבון נשאר באותה תיקייה
      if (folder) { try { if ((await d(`/${folder}?fields=id,trashed`)).trashed) folder = null; } catch (e) { if (e instanceof Stop && e.kind === 'missing') folder = null; else throw e; } }
      if (!folder) { folder = await newId(d); await d('', 'POST', { id: folder, name: 'Havuyacht', mimeType: DIR }); }
      await d(`/${folder}/permissions?sendNotificationEmail=false`, 'POST', { type: 'user', role: 'reader', emailAddress: s.reader });
      await db('linked', { grp: s.grp, folder, refresh: t.refresh_token, access: t.access_token, secs: t.expires_in || 3600 });
      return back('ok');
    } catch (e) { console.error('link', String(e)); return back('failed'); }
  }

  let grp = '';
  // הטלפון מקבל אישור העלאה רק אחרי שהשרת זיהה חבר. s: מה שהמסד החזיר
  const access = async (s: any) => { grp = s.grp; if (s.access) return s.access as string; const t = await token({ grant_type: 'refresh_token', refresh_token: s.refresh, client_id: s.client, client_secret: s.secret }); await db('token', { grp, access: t.access_token, secs: t.expires_in || 3600, refresh: t.refresh_token || null }); return t.access_token as string; };
  // כמה כבר הגיע לגוגל. null: הכתובת פגה
  const where = async (url: string, size: number) => { const r = await go(url, { method: 'PUT', headers: { 'Content-Range': 'bytes */' + size, 'Content-Length': '0' } }); if (r.ok) return size; if (r.status === 308) { const m = /-(\d+)$/.exec(r.headers.get('range') || ''); return m ? +m[1] + 1 : 0; } if (r.status === 404 || r.status === 410 || r.status === 400) return null; throw new Stop('later'); };
  const there = async (d: ReturnType<typeof dr>, f: any) => { try { const j = await d(`/${f.id}?fields=id,size,trashed`); return !j.trashed && +j.size === +f.size; } catch (e) { if (e instanceof Stop && e.kind === 'missing') return false; throw e; } };
  // התיקייה של היום. שני טלפונים יחד מקבלים את אותה אחת
  const folderOf = async (d: ReturnType<typeof dr>, root: string, day: string) => { const mk = await db('day', { grp, day, folder: await newId(d) }); await d('', 'POST', { id: mk.folder, name: day, mimeType: DIR, parents: [root] }); return mk.folder as string; };
  try {
    if (req.method === 'PUT') {   // דרך עוקפת: חלק מקובץ עובר דרך השרת, אם הטלפון לא מצליח ישר מול גוגל
      const s = await db('file', { t: req.headers.get('x-t') || '', id: req.headers.get('x-id') || '' }); if (s.error) return out(s, s.status); grp = s.grp;
      const f = s.file, r = /^(\d+)-(\d+)$/.exec(req.headers.get('x-range') || ''); if (f.state === 'ok') return out({ at: +f.size }); if (!f.url) return out({ at: null });
      if (!r || +r[2] < +r[1] || +r[2] >= +f.size || +r[2] - +r[1] >= 8 << 20) return out({ error: 'בקשה לא תקינה' }, 400);
      const body = await req.arrayBuffer(); if (body.byteLength !== +r[2] - +r[1] + 1) return out({ at: +r[1] });
      const g = await go(f.url, { method: 'PUT', headers: { 'Content-Range': `bytes ${r[1]}-${r[2]}/${f.size}` }, body }, 100000);
      if (g.ok) return out({ at: +f.size }); if (g.status === 308) { const m = /-(\d+)$/.exec(g.headers.get('range') || ''); return out({ at: m ? +m[1] + 1 : 0 }); }
      if (g.status === 404 || g.status === 410) return out({ at: null }); throw await why(g);
    }
    if (req.method !== 'POST') return out({ error: 'בקשה לא תקינה' }, 405);
    let b: any; try { b = await req.json(); } catch { return out({ error: 'בקשה לא תקינה' }, 400); }
    if (typeof b?.t !== 'string') return out({ error: 'צריך להצטרף מחדש' }, 401);
    const t = b.t;
    if (b.a === 'album') { const s = await db('album', { t, since: typeof b.since === 'string' ? b.since : null }); return out(s, s.status || 200); }
    if (b.a === 'status' || b.a === 'list') { const s = await db(b.a, { t }); return out(s, s.status || 200); }
    if (b.a === 'keys') { const s = await db('keys', { t, client: b.client, secret: b.secret, reader: b.reader, reader_key: b.reader_key }); if (s.error) return out(s, s.status); return out({ ok: true }); }
    if (b.a === 'start') {
      const state = rnd(), verifier = rnd(), s = await db('start', { t, state, verifier }); if (s.error) return out(s, s.status);
      const ch = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', enc(verifier))));
      return out({ url: 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: s.client, response_type: 'code', redirect_uri: cb, state, scope: SCOPE, access_type: 'offline', prompt: 'consent', code_challenge_method: 'S256', code_challenge: ch }) });
    }
    if (b.a === 'read') {
      const s = await db('read', { t }); if (s.error) return out(s, s.status); grp = s.grp; if (s.view) return out({ view: s.view, secs: s.left });
      const g = await token({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: await viewer(s.reader, s.reader_key) }).catch(() => { throw new Stop('later'); });
      await db('view', { grp, view: g.access_token, secs: g.expires_in || 3600 }); return out({ view: g.access_token, secs: (g.expires_in || 3600) - 600 });
    }
    if (b.a === 'open') {   // פתיחת העלאה, או המשך של אחת שנקטעה
      const c = await db('read', { t }); if (c.error) return out(c, c.status); const at = await access(c), d = dr(at);
      const s = await db('open', { t, id: await newId(d), cid: b.cid, name: b.name, mime: b.mime, size: b.size, day: b.day, taken: typeof b.taken === 'string' ? b.taken : null, feed: b.feed === true }); if (s.error) return out(s, s.status);
      const f = s.file; if (f.state === 'gone') return out({ gone: true }); if (f.state === 'ok') return out({ id: f.id, done: true });
      if (f.url) { const n = await where(f.url, +f.size); if (n !== null && n < +f.size) return out({ id: f.id, url: f.url, at: n }); if (await there(d, f)) { await db('done', { id: f.id }); return out({ id: f.id, done: true }); } }
      else if (Date.now() - Date.parse(f.created_at) > 5000 && await there(d, f)) { await db('done', { id: f.id }); return out({ id: f.id, done: true }); }
      const dir = await folderOf(d, c.folder, f.day);
      const r = await go(UP + '?uploadType=resumable&fields=id', { method: 'POST', headers: { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': f.mime, 'X-Upload-Content-Length': String(f.size), Origin: ORIGIN }, body: JSON.stringify({ id: f.id, name: f.name, parents: [dir], description: 'הועלה על ידי ' + s.by }) });
      if (!r.ok) throw await why(r); const url = r.headers.get('location') || ''; if (!url.startsWith('https://www.googleapis.com/')) throw new Stop('later');
      await db('url', { id: f.id, url }); return out({ id: f.id, url, at: 0 });
    }
    if (b.a === 'at' || b.a === 'done') {
      const s = await db('file', { t, id: b.id }); if (s.error) return out(s, s.status); const f = s.file; grp = s.grp; if (f.state === 'ok') return out({ done: true, at: +f.size }); if (f.state === 'gone') return out({ gone: true });
      if (b.a === 'at') return out({ at: f.url ? await where(f.url, +f.size) : null });
      if (!(await there(dr(await access(s)), f))) return out({ at: f.url ? await where(f.url, +f.size) : null }); await db('done', { id: f.id }); return out({ done: true });
    }
    if (b.a === 'del') {   // לפח של גוגל, ומשם נמחק לבד אחרי 30 יום
      const s = await db('mine', { t, id: b.id }); if (s.error) return out(s, s.status); const f = s.file; if (f.state === 'gone') return out({ ok: true });
      if (f.state === 'up' && f.url) await go(f.url, { method: 'DELETE' }).catch(() => {});
      try { await dr(await access(s))(`/${f.id}?fields=id`, 'PATCH', { trashed: true }); } catch (e) { if (!(e instanceof Stop && e.kind === 'missing')) throw e; }
      await db('gone', { id: f.id }); return out({ ok: true });
    }
    if (b.a === 'share') {   // פתיחה וסגירה של התיקייה למי שיש לו קישור, לצפייה בלבד. רק מי שמנהל
      const s = await db('share', { t }); if (s.error) return out(s, s.status); const d = dr(await access(s)), at = `/${s.folder}/permissions`;
      if (b.on === true) await d(at, 'POST', { type: 'anyone', role: 'reader', allowFileDiscovery: false });
      else for (const p of (await d(at + '?fields=permissions(id,type)')).permissions || []) if (p.type === 'anyone') await d(`${at}/${p.id}`, 'DELETE');
      await db('opened', { grp, on: b.on === true }); return out({ ok: true });
    }
    if (b.a === 'undel') {   // מהפח של גוגל בחזרה לאלבום. אחרי 30 יום הקובץ כבר לא שם
      const s = await db('mine', { t, id: b.id }); if (s.error) return out(s, s.status); const f = s.file; if (f.state === 'ok') return out({ ok: true }); if (f.state !== 'gone' || !f.done_at) return out({ error: 'הקובץ לא נמצא' }, 404);
      await dr(await access(s))(`/${f.id}?fields=id`, 'PATCH', { trashed: false }); await db('back', { id: f.id }); return out({ ok: true });
    }
    if (b.a === 'move') {   // ליום אחר: גם הקובץ עובר לתיקייה של אותו יום
      if (!/^20\d\d-\d\d-\d\d$/.test(b.day)) return out({ error: 'בקשה לא תקינה' }, 400);
      const s = await db('mine', { t, id: b.id }); if (s.error) return out(s, s.status); const f = s.file; if (f.state !== 'ok') return out({ error: 'הקובץ לא נמצא' }, 404); if (f.day === b.day) return out({ ok: true });
      const d = dr(await access(s)), to = await folderOf(d, s.folder, b.day), was = (await d(`/${f.id}?fields=parents`)).parents || [];
      if (!was.includes(to)) await d(`/${f.id}?fields=id&addParents=${to}&removeParents=${was.join(',')}`, 'PATCH', {});
      await db('moved', { id: f.id, day: b.day }); return out({ ok: true });
    }
    return out({ error: 'פעולה לא מוכרת' }, 400);
  } catch (e) {
    const kind = e instanceof Stop ? e.kind : 'later'; if (!(e instanceof Stop)) console.error(String(e));
    if (grp && kind === 'grant') await db('broken', { grp }).catch(() => {});
    return out({ error: SAY[kind], kind }, kind === 'full' ? 507 : 503);
  }
}
// @ts-ignore
if (typeof Deno !== 'undefined') Deno.serve((r: Request) => handle(r, Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!));
