// הקשר עם התיקייה בגוגל: רשימת האלבום, אישור צפייה, תמונות מוקטנות והורדה. ההעלאה ב־uploads.js, המסכים ב־album.js.
// הטלפון מדבר עם גוגל ישירות, והשרת רק נותן אישורים. האישור לצפייה בלבד, לשעה, ונשמר רק במכשיר.
import { CONFIG } from './config.js';
import { api } from './api.js';
const FN = `${CONFIG.url}/functions/v1/havuyacht-photos`, G = 'https://www.googleapis.com/drive/v3/files';
export const wait = ms => new Promise(r => setTimeout(r, ms));
export class Off extends Error { constructor(m = 'אין חיבור לרשת') { super(m); } }
export async function call(a, more = {}) {
  const t = api.token(); if (!t) throw Object.assign(new Error('צריך להצטרף מחדש'), { status: 401 });
  let r, j; const c = new AbortController(), k = setTimeout(() => c.abort(), 60000);
  try { r = await fetch(FN, { method: 'POST', headers: { apikey: CONFIG.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ ...more, a, t }), signal: c.signal }); j = await r.json(); } catch (e) { throw new Off(); } finally { clearTimeout(k); }
  if (!r.ok || j.error) throw Object.assign(new Error(j.error || 'משהו לא הצליח'), { kind: j.kind, status: r.status }); return j;
}
// ---------- אחסון במכשיר ----------
// kv: אישור הצפייה והרשימה האחרונה · m: התור להעלאה · p: תוכן הקבצים שמחכים, בחלקים. sw.js קורא מכאן את האישור, לא לשנות שמות בלי לעדכן שם
let dbp = null; const db = () => dbp ||= new Promise((res, rej) => { const o = indexedDB.open('havuyacht-album', 1); o.onupgradeneeded = () => { const d = o.result; d.createObjectStore('kv'); d.createObjectStore('m', { keyPath: 'cid' }); d.createObjectStore('p'); }; o.onsuccess = () => { o.result.onversionchange = () => { o.result.close(); dbp = null; }; o.result.onclose = () => { dbp = null; }; res(o.result); }; o.onerror = () => { dbp = null; rej(o.error); }; });
export const tx = async (n, mode, f) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(n, mode), r = f(t.objectStore(n)); t.oncomplete = () => res(r && r.result); t.onerror = t.onabort = () => rej(t.error || new Error('האחסון בטלפון נכשל')); }); };
const kget = k => tx('kv', 'readonly', s => s.get(k)), kset = (k, v) => tx('kv', 'readwrite', s => s.put(v, k));
// ---------- רשימת האלבום ----------
// state: null עוד לא ידוע · on מחובר · off אף פעם לא חובר · broken החיבור פג
export const L = { items: new Map(), days: {}, folder: '', opened: false, since: null, state: null }; const subs = new Set(); export const onList = f => subs.add(f); const emit = () => subs.forEach(f => f());
const save = () => kset('list', { items: [...L.items.values()], days: L.days, folder: L.folder, opened: L.opened, since: L.since, state: L.state }).catch(() => {});
let who = null, busy = null;
export async function start(id) {
  try {
    const was = await kget('who'); if (was && was !== id) for (const n of ['kv', 'm', 'p']) await tx(n, 'readwrite', s => s.clear());   // אדם אחר: שום דבר של הקודם לא נשאר ולא עולה בשמו
    if (was !== id) await kset('who', id); const l = await kget('list'); if (l) Object.assign(L, l, { items: new Map(l.items.map(x => [x.cid, x])) });
    for (const [k, v] of await kget('meta') || []) mt.set(k, v);
  } catch (e) { console.warn('album', e.message); }
  who = id; emit();
}
export async function forget() { view = null; who = null; th.clear(); mt.clear(); fr.clear(); Object.assign(L, { items: new Map(), days: {}, folder: '', opened: false, since: null, state: null }); emit(); try { for (const k of ['view', 'list', 'meta']) await tx('kv', 'readwrite', s => s.delete(k)); } catch (e) {} }
export const sync = () => !who ? Promise.resolve() : busy ||= pull().finally(() => { busy = null; });
async function pull() {
  const id = who; let j; try { j = await call('album', { since: L.since }); }
  catch (e) { if (e.kind === 'off' && who === id) { const s = await call('status').catch(() => null); if (s && who === id) { const n = s.broken ? 'broken' : 'off'; if (n !== L.state) { L.state = n; save(); emit(); } } } return; }
  if (who !== id || !Array.isArray(j.files)) return; let diff = L.state !== 'on' || (j.folder || '') !== L.folder || !!j.opened !== L.opened; L.state = 'on'; L.since = j.now; L.folder = j.folder || ''; L.opened = !!j.opened; if (JSON.stringify(j.days) !== JSON.stringify(L.days)) L.days = j.days;
  for (const x of j.files) { for (const k of ['at', 'gone']) if (x[k]) x[k] = new Date(x[k]).toISOString(); const o = L.items.get(x.cid); if (x.gone && !x.by) { if (L.items.delete(x.cid)) diff = true; } else if (JSON.stringify(o) !== JSON.stringify(x)) { L.items.set(x.cid, x); diff = true; } }
  // אותו אדם אחרי איחוד חשבונות: המזהה התחלף, והתור נשאר שלו
  if (api.userId() !== who) { who = api.userId(); kset('who', who).catch(() => {}); }
  if (diff) emit(); save();
}
export const put = x => { L.items.set(x.cid, x); emit(); save(); };
export const byFile = id => { for (const x of L.items.values()) if (x.id === id) return x; };
// ---------- אישור צפייה ----------
let view = null, getting = null; const renew = async () => { const r = await call('read'); view = { view: r.view, until: Date.now() + r.secs * 1000 }; await kset('view', view); return view.view; };
export const pass = () => view && view.until > Date.now() + 300000 ? Promise.resolve(view.view) : getting ||= renew().finally(() => { getting = null; });
export const stale = () => { view = null; return pass(); };
const ask = async (u, o = {}, tries = 3) => { for (let i = 0; ; i++) { const v = await pass(); let r = null; try { r = await fetch(u, { ...o, headers: { ...o.headers, Authorization: 'Bearer ' + v } }); } catch (e) { if (o.signal && o.signal.aborted) throw e; } if (r && r.ok) return r; if (r && r.status === 401) view = null; if (i >= tries || r && r.status === 404) throw r ? Object.assign(new Error(r.status === 404 ? 'הקובץ כבר לא בתיקייה' : 'גוגל לא עונה כרגע. אפשר לנסות שוב'), { status: r.status }) : new Off(); await wait(1000 * (i + 1)); } };
// ---------- תמונות מוקטנות ----------
// גוגל מכינה אותן, והכתובת שלהן תקפה כמה שעות. מבקשים יום שלם יחד, ולא תמונה אחת בכל פעם. סרטון חדש יכול לחכות כמה דקות
// צורת התמונה ואורך הסרטון, כדי לסדר את הקיר לפי הפרופורציות האמיתיות. r: רוחב חלקי גובה · s: שניות
const mt = new Map(); let told = 0; export const shape = id => mt.get(id) || {};
export function know(id, w, h, s) { const o = mt.get(id); if (!(w > 0 && h > 0) || o && (o.s || !s)) return; mt.set(id, { r: Math.round(w / h * 1000) / 1000, ...(s ? { s: Math.round(s) } : {}) }); told ||= setTimeout(() => { told = 0; kset('meta', [...mt]).catch(() => {}); emit(); }, 60); }
const learn = f => { const i = f.imageMediaMetadata, v = f.videoMediaMetadata; if (v) know(f.id, v.width, v.height, v.durationMillis / 1000); else if (i) i.rotation % 2 ? know(f.id, i.height, i.width) : know(f.id, i.width, i.height); };
const META = 'thumbnailLink,imageMediaMetadata(width,height,rotation),videoMediaMetadata(width,height,durationMillis)';
const th = new Map(), asked = new Map(), HOUR = 36e5; const ok = u => /^https:\/\/[\w-]+\.googleusercontent\.com\//.test(u || '');
export const thumb = (id, n) => { const t = th.get(id); return t && Date.now() - t.at < 2 * HOUR ? t.u.replace(/=s\d+$/, '=s' + n) : fr.get(id) || ''; };
async function dayThumbs(dir) { let next = ''; do { const j = await (await ask(`${G}?q=${encodeURIComponent(`'${dir}' in parents and trashed=false`)}&fields=nextPageToken,files(id,${META})&pageSize=1000${next ? '&pageToken=' + encodeURIComponent(next) : ''}`)).json(); (j.files || []).forEach(f => { learn(f); if (ok(f.thumbnailLink)) th.set(f.id, { u: f.thumbnailLink, at: Date.now() }); }); next = j.nextPageToken; } while (next); }
// מחזיר כתובת, או ריק אם גוגל עוד לא הכינה. fresh: הכתובת הקודמת לא נפתחה, מבקשים רק את הקובץ הזה
export async function thumbFor(id, day, n, fresh) {
  if (fresh) th.delete(id); const have = thumb(id, n); if (have) return have; const dir = !fresh && L.days[day];
  if (dir) { const k = dir, a = asked.get(k); if (!a || Date.now() - a.at > 8000) asked.set(k, { at: Date.now(), p: dayThumbs(dir) }); try { await asked.get(k).p; } catch (e) { asked.delete(k); throw e; } return thumb(id, n); }
  const j = await (await ask(`${G}/${id}?fields=${META}`)).json(); learn({ ...j, id }); if (ok(j.thumbnailLink)) th.set(id, { u: j.thumbnailLink, at: Date.now() }); return thumb(id, n);
}
// גוגל מכינה תמונה לסרטון רק כמה דקות אחרי שעלה. עד אז הטלפון מוציא אותה מהסרטון עצמו, אחד בכל פעם
const fr = new Map(), tries = new Map(); let line = Promise.resolve();
export function frame(x) {
  if (fr.has(x.id)) return Promise.resolve(fr.get(x.id)); if (!tries.has(x.id)) { const p = line.then(() => still(x)).catch(() => ''); line = p; tries.set(x.id, p); p.then(u => { if (u) fr.set(x.id, u); tries.delete(x.id); }); } return tries.get(x.id);
}
async function still(x) {
  const v = document.createElement('video'), on = (n, ms) => new Promise((ok, no) => { v.addEventListener(n, ok, { once: true }); v.addEventListener('error', no, { once: true }); setTimeout(no, ms); });
  Object.assign(v, { muted: true, playsInline: true, preload: 'auto' }); v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
  try {
    const up = on('loadeddata', 20000); v.src = media(x); const q = v.play(); if (q) q.catch(() => {}); await up; v.pause(); know(x.id, v.videoWidth, v.videoHeight, v.duration);
    if (v.duration > 1) { const s = on('seeked', 10000); v.currentTime = Math.min(1, v.duration / 3); await s; }
    const k = Math.min(1, 800 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = v.videoWidth * k; c.height = v.videoHeight * k; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .82)); return b ? URL.createObjectURL(b) : '';
  } finally { v.removeAttribute('src'); v.load(); }
}
// ---------- סרטון והורדה ----------
export const vtype = m => m === 'video/quicktime' ? 'video/mp4' : m || 'video/mp4';
export const media = x => `media/${x.id}?s=${x.size}&m=${encodeURIComponent(vtype(x.mime))}`;
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/heic': 'heic', 'image/heif': 'heic', 'image/webp': 'webp', 'image/gif': 'gif', 'video/quicktime': 'mov', 'video/mp4': 'mp4' };
export const nameOf = (x, n) => `Havuyacht ${x.day}${n ? ' ' + n : ''}.${EXT[x.mime] || x.mime.split('/')[1].replace(/\W.*/, '')}`;
// קובץ שלם לזיכרון, עם התקדמות. חצי דקה בלי תזוזה: מנסים שוב מההתחלה
export async function fetchFile(x, tick = () => {}, signal, name = nameOf(x)) {
  for (let i = 0; ; i++) {
    const c = new AbortController(), stop = () => c.abort(); let t; const alive = () => { clearTimeout(t); t = setTimeout(stop, 25000); }; if (signal) { if (signal.aborted) throw new DOMException('', 'AbortError'); signal.addEventListener('abort', stop); }
    try { alive(); const r = await ask(`${G}/${x.id}?alt=media`, { signal: c.signal }), rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; alive(); parts.push(value); n += value.byteLength; tick(n); } if (n !== +x.size) throw new Off(); return new File(parts, name, { type: x.mime }); }
    catch (e) { if (signal && signal.aborted) throw new DOMException('', 'AbortError'); if (e.status || i >= 2) throw e.status ? e : new Off('ההורדה נקטעה. אפשר לנסות שוב'); await wait(1500); tick(0); }
    finally { clearTimeout(t); if (signal) signal.removeEventListener('abort', stop); }
  }
}
if (CONFIG.mode === 'live') {
  navigator.serviceWorker?.addEventListener('message', e => { if (e.data === 'pass') stale().catch(() => {}); });
  // סרטון ארוך: האישור מתחדש לפני שהוא נגמר, כל עוד האפליקציה מול העיניים
  setInterval(() => { if (view && !document.hidden) pass().catch(() => {}); }, 60000);
}
