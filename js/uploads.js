// העלאה במסה מהטלפון ישר לתיקייה בגוגל. ממשיכה בכל מסך, ואחרי סגירה מאותו מקום. הלקחים מהאייפון ב־CLAUDE.md, לקרוא לפני שינוי.
import { CONFIG } from './config.js';
import { api } from './api.js';
import { call, Off, tx, wait, put as list } from './drive.js';
import { when } from './when.js';
const FN = `${CONFIG.url}/functions/v1/havuyacht-photos`, PART = 4194304, STEP = 262144, MAX = 8388608;
const GONE = 'האפליקציה נסגרה לפני שהקבצים נשמרו בטלפון. צריך לבחור אותם שוב', BAD = 'הטלפון לא הצליח לקרוא את הקבצים. צריך לבחור אותם שוב';
// mem: קובץ שלא היה לו מקום בטלפון, ועולה ישר מהבחירה. gone: ירד מהרשימה באמצע
const mem = new Map(), gone = new Set(), copying = new Set(), on = new Set(), live = new Map();
let all = [], total = 0, went = 0, saved = 0, off = false, tight = false, lanes = 0, chunk = STEP * 8, via = false, lock = null, holding = false, doneAt = 0, last = 0, blocked = false;
const subs = new Set(); export const onUp = f => subs.add(f); let due = 0; const emit = now => { if (now) { clearTimeout(due); due = 0; subs.forEach(f => f()); } else due ||= setTimeout(() => { due = 0; subs.forEach(f => f()); }, 250); };
let finish = async () => {}; export const onArrive = f => { finish = f; };
const queue = async () => all = (await tx('m', 'readonly', s => s.getAll())).sort((a, b) => a.n - b.n), keep = x => { const i = all.findIndex(y => y.cid === x.cid); i < 0 ? all.push(x) : all[i] = x; return tx('m', 'readwrite', s => s.put(x)); };
const clear = c => tx('p', 'readwrite', s => s.delete(IDBKeyRange.bound([c], [c, []])));
const forget = async c => { gone.add(c); mem.delete(c); live.delete(c); all = all.filter(x => x.cid !== c); await tx('m', 'readwrite', s => s.delete(c)); await clear(c); };
const ready = x => !x.stop && x.day && (x.saved || mem.has(x.cid)), isVid = x => x.mime.startsWith('video');
// מה להציג. copy: עוד נשמר בטלפון ואסור לסגור · up: עולה · off: בלי קליטה · done: הסתיים הרגע · stop: צריך החלטה
export function status() {
  const go = all.filter(x => !x.stop), stop = all.filter(x => x.stop), sum = go.reduce((s, x) => s + x.size, 0), at = go.reduce((s, x) => s + (live.get(x.cid) || 0), 0);
  return { st: copying.size ? 'copy' : go.length ? off ? 'off' : 'up' : Date.now() - doneAt < 5000 && last ? 'done' : stop.length ? 'stop' : '', went, total, left: go.length, last, tight, saved, part: total ? Math.min(1, (went + (sum ? at / sum * go.length : 0)) / total) : 0, stop };
}
// רענון או סגירה עכשיו יאבדו קבצים שעוד לא נשמרו
export const fragile = () => copying.size > 0 || mem.size > 0;
async function awake(v) { try { if (v && !lock && !document.hidden) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => { lock = null; }; } else if (!v && lock) { await lock.release(); lock = null; } } catch (e) {} }
const late = (p, ms) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('late')), ms); })]).finally(() => clearTimeout(t)); };
const lost = () => Object.assign(new Error(BAD), { need: true });
// ספארי נתקע כששולחים ישירות חלק מקובץ, ולכן קוראים כל חלק לזיכרון לפני השליחה
async function piece(x, a, b) {
  if (!x.saved) { try { return new Blob([await late(mem.get(x.cid).slice(a, b).arrayBuffer(), 20000)]); } catch (e) { throw lost(); } }
  const out = []; for (let i = Math.floor(a / PART); i * PART < b; i++) { const buf = await tx('p', 'readonly', s => s.get([x.cid, i])); if (!buf) throw lost(); const o = i * PART; out.push(new Uint8Array(buf, Math.max(0, a - o), Math.min(b - o, buf.byteLength) - Math.max(0, a - o))); }
  const part = new Blob(out); if (part.size !== b - a) throw lost(); return part;
}
// שומר את התוכן עצמו בטלפון, חלק אחרי חלק. קובץ שנבחר נעשה לא קריא אחרי שהאפליקציה נסגרת. אין מקום? עולה ישר מהבחירה
async function copy(x, f) {
  x.taken = await when(f, isVid(x)); x.day = x.taken.slice(0, 10);
  try {
    for (let i = 0; i * PART < f.size; i++) { let buf; try { buf = await late(f.slice(i * PART, Math.min(f.size, (i + 1) * PART)).arrayBuffer(), 30000); } catch (e) { throw lost(); } if (gone.has(x.cid)) return clear(x.cid); await tx('p', 'readwrite', s => s.put(buf, [x.cid, i])); }
    x.saved = true;
  } catch (e) { await clear(x.cid).catch(() => {}); if (e.need) { x.stop = e.message; x.need = true; } else { mem.set(x.cid, f); tight = true; } }
  if (gone.has(x.cid)) return clear(x.cid); await keep(x);
}
// שליחה עם התקדמות חיה. 25 שניות בלי תזוזה: עוצרים ומנסים שוב
const send1 = (url, range, part, tick) => new Promise((ok, no) => {
  const q = new XMLHttpRequest(); let t; const alive = () => { clearTimeout(t); t = setTimeout(() => q.abort(), 25000); };
  q.open('PUT', url); q.setRequestHeader('Content-Range', range); q.upload.onprogress = e => { alive(); tick(e.loaded); };
  q.onload = () => { clearTimeout(t); ok({ status: q.status, ok: q.status >= 200 && q.status < 300, range: q.getResponseHeader('range') || '' }); };
  q.onerror = q.onabort = () => { clearTimeout(t); no(new Off()); }; alive(); q.send(part);
});
const bar = (x, at) => { live.set(x.cid, Math.min(at, x.size)); emit(); };
// שולח חלק אחד. מחזיר כמה כבר הגיע, או null אם הכתובת פגה
async function send(x, at) {
  const end = Math.min(x.size, at + (via ? Math.min(chunk, STEP * 16) : chunk)), part = await piece(x, at, end), t0 = Date.now(); let next;
  if (via) { let j; const c = new AbortController(), t = setTimeout(() => c.abort(), 120000); try { j = await (await fetch(FN, { method: 'PUT', headers: { apikey: CONFIG.key, 'x-t': api.token(), 'x-id': x.id, 'x-range': `${at}-${end - 1}` }, body: part, signal: c.signal })).json(); } catch (e) { throw new Off(); } finally { clearTimeout(t); } if (j.error) throw Object.assign(new Error(j.error), { kind: j.kind }); next = j.at; }
  else { const r = await send1(x.url, `bytes ${at}-${end - 1}/${x.size}`, part, n => bar(x, at + n)); if (r.ok) next = x.size; else if (r.status === 308) { const m = /-(\d+)$/.exec(r.range); next = m ? +m[1] + 1 : (await call('at', { id: x.id })).at; } else if (r.status === 404 || r.status === 410) next = null; else throw new Off(); }
  if (Date.now() - t0 < 4000 && end - at >= chunk) chunk = Math.min(MAX, chunk * 2); return next;
}
const open = x => call('open', { cid: x.cid, name: x.name, mime: x.mime, size: x.size, day: x.day, taken: x.taken, feed: !!x.reel });
async function one(x) {
  let bad = 0, o = await open(x); if (o.gone) return forget(x.cid); x.id = o.id; x.url = o.url; let at = o.at || 0;
  while (!o.done) {
    if (gone.has(x.cid)) return; bar(x, at); let n;
    if (at < x.size) { try { n = await send(x, at); } catch (e) { if (!(e instanceof Off)) throw e; chunk = Math.max(STEP, Math.floor(chunk / 2 / STEP) * STEP); n = undefined; } } else n = at;
    if (n === undefined) {   // לא הגיעה תשובה. שואלים את השרת כמה עבר. השרת עונה וגוגל לא? עוברים לדרך העוקפת
      const s = await call('at', { id: x.id }); if (s.done) break; if (s.gone) return forget(x.cid); if (s.at === null) n = null; else { if (s.at > at) bad = 0; else if (++bad >= 2) { if (via) throw new Off(); via = true; bad = 0; } at = s.at; continue; } }
    if (n === null) { o = await open(x); if (o.gone) return forget(x.cid); x.url = o.url; at = o.at || 0; if (++bad > 3) throw new Off(); continue; }
    if (n > at) { bad = 0; off = false; } else if (n < x.size && ++bad > 4) throw new Off(); at = n;
    // מסמנים הצלחה רק אחרי שהשרת ראה בגוגל קובץ שלם
    if (at >= x.size) { const d = await call('done', { id: x.id }); if (d.done) break; if (d.gone) return forget(x.cid); if (++bad > 4) throw new Off(); await wait(1500); at = d.at ?? 0; }
  }
  if (gone.has(x.cid)) return;
  // קודם נרשם באפליקציה, ורק אז נמחק מהתור. נקטע באמצע? הפתיחה הבאה תשלים, בלי כפילות
  await finish(x); list({ id: x.id, cid: x.cid, by: api.userId(), mime: x.mime, size: x.size, day: x.day, taken: x.taken, at: new Date().toISOString() }); await forget(x.cid); went++;
}
// שלושה קבצים יחד, ומתוכם סרטון אחד לכל היותר, כדי שתמונות לא יחכו לו
const pick = () => { const v = all.some(x => on.has(x.cid) && isVid(x)), x = all.find(x => ready(x) && !on.has(x.cid) && !(v && isVid(x))); if (x) on.add(x.cid); return x; };
const nap = ms => Promise.race([wait(ms), new Promise(r => addEventListener('online', r, { once: true }))]);
async function lane() {
  let pause = 2000; for (let x; (x = pick());) {
    try { await one(x); pause = 2000; off = false; }
    catch (e) { if (gone.has(x.cid)) ; else if (e.status === 401) { blocked = true; return; } else if (!(e instanceof Off) && e.kind !== 'later') { x.stop = e.message; x.kind = e.kind; if (e.need) x.need = true; await keep(x).catch(() => {}); } else { off = true; emit(1); await nap(pause); pause = Math.min(30000, pause * 2); } }
    finally { on.delete(x.cid); } emit(1); tell();
  }
}
// נעילה: אם האפליקציה פתוחה בשתי לשוניות, רק אחת מעלה. השנייה ממתינה, ומקבלת את התור אם הראשונה נסגרה
const ch = 'BroadcastChannel' in self ? new BroadcastChannel('havuyacht-album') : null;
if (ch) ch.onmessage = async () => { const n = all.length; await queue().catch(() => {}); if (!holding && !all.length) total = went = 0; if (all.length !== n && !holding) emit(1); if (holding) run(); };
const tell = () => { if (ch) ch.postMessage(1); };
export function run() {
  if (blocked || !api.hasSession() || !all.some(ready)) return; if (holding) return work();
  if (run.asked) return; run.asked = true; const go = async () => { holding = true; run.asked = false; try { await queue(); await work(); while (lanes || copying.size && holding && all.some(ready)) await wait(200); } finally { holding = false; tell(); if (api.hasSession() && all.some(ready)) setTimeout(run, 500); } };
  navigator.locks ? navigator.locks.request('havuyacht-album-up', go).catch(() => { run.asked = false; }) : go();
}
async function work() {
  if (!total) { total = all.filter(x => !x.stop).length; went = 0; } awake(true); emit(1);
  while (lanes < 3) { lanes++; lane().catch(e => console.warn('upload', e.message)).finally(() => { if (--lanes) return; if (!all.some(ready) && !copying.size) { awake(false); if (went) { last = went; doneAt = Date.now(); setTimeout(() => emit(1), 5100); } total = went = 0; tight = via = false; } emit(1); }); }
}
// files: מה שנבחר מהגלריה. reel: כשמעלים סרטון דרך הפיד
export async function add(files, reel) {
  try { await navigator.storage?.persist?.(); } catch (e) {} awake(true);
  const old = all.filter(x => x.need); if (!reel) for (const x of old) await forget(x.cid);   // בחירה חדשה מחליפה את מה שלא נשמר
  let n = Date.now(); const l = files.map(f => [{ cid: crypto.randomUUID(), n: n++, name: f.name || 'קובץ', mime: f.type || (/\.mov$/i.test(f.name) ? 'video/quicktime' : /\.mp4$/i.test(f.name) ? 'video/mp4' : 'image/jpeg'), size: f.size, saved: false, ...(reel ? { reel: { id: crypto.randomUUID(), at: new Date().toISOString(), ...reel } } : {}) }, f]).filter(([x]) => x.size && /^(image|video)\//.test(x.mime));
  if (!total) { total = all.filter(x => !x.stop).length; went = 0; } total += l.length; saved = 0; l.forEach(([x]) => copying.add(x.cid)); for (const [x] of l) await keep(x); emit(1); tell();
  // תמונות לפני סרטונים, כדי שיהיו מוגנות מהר
  for (const [x, f] of [...l].sort((a, b) => isVid(a[0]) - isVid(b[0]))) { await copy(x, f).catch(e => { x.stop = e.message; x.need = true; }); copying.delete(x.cid); saved++; run(); tell(); emit(1); }
  if (!all.some(ready) && !lanes) { total = went = 0; awake(false); emit(1); }
}
export async function drop(l) { for (const x of l) { await forget(x.cid); if (x.id) call('del', { id: x.id }).catch(() => {}); } total = Math.max(0, total - l.length); emit(1); tell(); }
export async function again(l) { for (const x of l) { delete x.stop; delete x.kind; await keep(x); } emit(1); run(); }
// החיבור לגוגל חזר: מה שנעצר בגללו ממשיך לבד
export const relink = () => { const l = all.filter(x => x.stop && (x.kind === 'grant' || x.kind === 'off')); if (l.length) again(l); };
export async function start() {
  blocked = false; await queue(); const free = async () => { for (const x of [...all]) if (!x.stop && !x.saved && !mem.has(x.cid) && !copying.has(x.cid)) { x.stop = GONE; x.need = true; await keep(x); } };
  // קובץ שנשמר ברגע זה בלשונית אחרת הוא לא קובץ אבוד
  if (navigator.locks) { const q = await navigator.locks.query(); if (!(q.held || []).some(x => x.name === 'havuyacht-album-up')) await free(); } else await free(); emit(1); run();
}
if (CONFIG.mode === 'live') { document.addEventListener('visibilitychange', () => { if (!document.hidden && api) { if (all.some(ready)) awake(true); run(); } }); addEventListener('online', () => api && run()); addEventListener('beforeunload', e => { if (fragile()) e.preventDefault(); }); }
