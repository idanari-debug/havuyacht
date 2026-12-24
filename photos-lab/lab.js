// דף ניסיון: מהאייפון לתיקייה בגוגל ובחזרה. לא נוגע באפליקציה עצמה ולא בנתונים שלה.
import { CONFIG } from '../js/config.js';
import * as api from '../js/api-group.js';
const $ = i => document.getElementById(i), show = (i, on) => { $(i).hidden = !on; }, wait = ms => new Promise(r => setTimeout(r, ms));
const say = t => { $('err').textContent = t || ''; show('err', !!t); if (t) $('err').scrollIntoView({ block: 'nearest' }); };
const FN = `${CONFIG.url}/functions/v1/havuyacht-photos`, mb = n => n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' ק״ב' : (n / 1048576).toFixed(1) + ' מ״ב';
class Off extends Error {}
async function call(a, more = {}) {
  let r, j; try { r = await fetch(FN, { method: 'POST', headers: { apikey: CONFIG.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ ...more, a, t: api.token() }) }); j = await r.json(); } catch (e) { throw new Off('אין חיבור לרשת'); }
  if (!r.ok || j.error) throw Object.assign(new Error(j.error || 'משהו לא הצליח'), { kind: j.kind, status: r.status }); return j;
}
// ---------- שמירה בטלפון, כדי שהעלאה שנקטעה תמשיך גם אחרי סגירה ----------
// האייפון מאבד את הגישה לקובץ שנבחר ברגע שהדפדפן נסגר, גם אם הקובץ עצמו נשמר. לכן שומרים את התוכן, בחלקים, ומעלים רק מהם
const PART = 4194304, GONE = 'הדפדפן נסגר לפני שהקובץ נשמר בטלפון. צריך לבחור אותו שוב';
let dbp; const db = () => dbp ||= new Promise((res, rej) => { const o = indexedDB.open('havuyacht-photos', 2);
  o.onupgradeneeded = () => { const d = o.result, has = n => d.objectStoreNames.contains(n); if (!has('kv')) d.createObjectStore('kv'); const m = d.createObjectStore('m', { keyPath: 'cid' }); d.createObjectStore('p');
    if (has('q')) { const c = o.transaction.objectStore('q').openCursor(); c.onsuccess = () => { const k = c.result; if (!k) return d.deleteObjectStore('q'); const { blob, ...x } = k.value; m.put({ ...x, saved: false, stop: GONE, need: true }); k.continue(); }; } };
  o.onsuccess = () => { o.result.onversionchange = () => { o.result.close(); dbp = null; }; res(o.result); }; o.onerror = () => { dbp = null; rej(o.error); }; });
const tx = async (n, mode, f) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(n, mode), r = f(t.objectStore(n)); t.oncomplete = () => res(r && r.result); t.onerror = t.onabort = () => rej(t.error); }); };
const queue = () => tx('m', 'readonly', s => s.getAll()), keep = x => tx('m', 'readwrite', s => s.put(x));
const forget = async c => { gone.add(c); mem.delete(c); await tx('m', 'readwrite', s => s.delete(c)); await tx('p', 'readwrite', s => s.delete(IDBKeyRange.bound([c], [c, []]))); };
const mem = new Map(), gone = new Set(), copying = new Set(), ready = x => !x.stop && (x.saved || mem.has(x.cid));
// ---------- תוצאות ----------
const R = [['up-img', 'תמונה עלתה'], ['up-vid', 'סרטון עלה'], ['how', 'דרך ההעלאה'], ['cut', 'העלאה שנקטעה המשיכה'], ['thumb', 'תמונה ממוזערת מגוגל'], ['full', 'תמונה מקורית'], ['stream', 'סרטון מתנגן תוך כדי טעינה'], ['blob', 'סרטון מתנגן אחרי הורדה'], ['save', 'שמירה לטלפון'], ['del', 'מחיקה']], RK = 'havuyacht-photos.res';
let res = {}; try { res = JSON.parse(localStorage.getItem(RK)) || {}; } catch (e) {}
const note = (k, on, t = '') => { res[k] = { on, t }; try { localStorage.setItem(RK, JSON.stringify(res)); } catch (e) {} drawRes(); };
function drawRes() { $('res').replaceChildren(...R.map(([k, n]) => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'), x = res[k]; b.textContent = !x ? '·' : x.on ? '✓' : '✗'; s.textContent = n; if (x && x.t) { const m = document.createElement('small'); m.textContent = x.t; s.append(m); } li.append(b, s); return li; })); }
// ---------- העלאה ----------
const STEP = 262144, MAX = 8388608; let busy = false, chunk = STEP * 8, lock = null, via = false, live = {};
const kindOf = m => m.startsWith('video') ? 'up-vid' : 'up-img';
const online = t => { $('net').textContent = t || ''; show('net', !!t); };
async function awake(on) { try { if (on && !lock && document.visibilityState === 'visible') { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => { lock = null; }; } else if (!on && lock) { await lock.release(); lock = null; } } catch (e) {} }
const timed = async (u, o, ms) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { return await fetch(u, { ...o, signal: c.signal }); } finally { clearTimeout(t); } };
// ספארי נתקע כששולחים ישירות חלק מקובץ ששמור בטלפון, ולכן קוראים כל חלק לזיכרון לפני השליחה
const late = (p, ms) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('late')), ms); })]).finally(() => clearTimeout(t)); };
const lost = () => Object.assign(new Error('הטלפון לא הצליח לקרוא את הקובץ. צריך לבחור אותו שוב'), { need: true });
async function piece(x, a, b) {
  if (!x.saved) { const f = mem.get(x.cid); try { return new Blob([await late(f.slice(a, b).arrayBuffer(), 20000)]); } catch (e) { throw lost(); } }
  const out = []; for (let i = Math.floor(a / PART); i * PART < b; i++) { const buf = await tx('p', 'readonly', s => s.get([x.cid, i])); if (!buf) throw lost(); const o = i * PART; out.push(new Uint8Array(buf, Math.max(0, a - o), Math.min(b - o, buf.byteLength) - Math.max(0, a - o))); }
  const part = new Blob(out); if (part.size !== b - a) throw lost(); return part;
}
// מעתיק את הקובץ לטלפון, חלק אחרי חלק. אין מקום? מעלים ישר מהבחירה, ואז אסור לסגור
async function copy(x, f) {
  try {
    for (let i = 0; i * PART < f.size; i++) { let buf; try { buf = await late(f.slice(i * PART, Math.min(f.size, (i + 1) * PART)).arrayBuffer(), 30000); } catch (e) { throw lost(); } if (gone.has(x.cid)) return; await tx('p', 'readwrite', s => s.put(buf, [x.cid, i])); line(x.cid, `נשמר בטלפון, ${Math.round(Math.min(f.size, (i + 1) * PART) / f.size * 100)}%`); }
    x.saved = true;
  } catch (e) {
    await tx('p', 'readwrite', s => s.delete(IDBKeyRange.bound([x.cid], [x.cid, []]))).catch(() => {});
    if (e.need) { x.stop = e.message; x.need = true; } else { mem.set(x.cid, f); online('אין מספיק מקום פנוי בטלפון לשמור את הקבצים. לא לסגור את הדף עד שההעלאה מסתיימת'); }
  }
  if (gone.has(x.cid)) return; await keep(x);
}
const line = (c, t) => { const d = document.querySelector(`[data-c="${c}"] small`); if (d) d.textContent = t; };
// שליחה עם התקדמות חיה. אם שום דבר לא זז 25 שניות, עוצרים ומנסים שוב
const put = (url, range, part, tick) => new Promise((ok, no) => {
  const q = new XMLHttpRequest(); let t; const alive = () => { clearTimeout(t); t = setTimeout(() => q.abort(), 25000); };
  q.open('PUT', url); q.setRequestHeader('Content-Range', range); q.upload.onprogress = e => { alive(); tick(e.loaded); };
  q.onload = () => { clearTimeout(t); ok({ status: q.status, ok: q.status >= 200 && q.status < 300, range: q.getResponseHeader('range') || '' }); };
  q.onerror = q.onabort = () => { clearTimeout(t); no(new Off()); }; alive(); q.send(part);
});
// שולח חלק אחד. מחזיר כמה כבר הגיע, או null אם הכתובת פגה
async function send(x, at) {
  const end = Math.min(x.size, at + (via ? Math.min(chunk, STEP * 16) : chunk)), part = await piece(x, at, end), t0 = Date.now(); let next;
  if (via) { let r, j; try { r = await timed(FN, { method: 'PUT', headers: { apikey: CONFIG.key, 'x-t': api.token(), 'x-id': x.id, 'x-range': `${at}-${end - 1}` }, body: part }, 120000); j = await r.json(); } catch (e) { throw new Off(); } if (j.error) throw Object.assign(new Error(j.error), { kind: j.kind }); next = j.at; }
  else { const r = await put(x.url, `bytes ${at}-${end - 1}/${x.size}`, part, n => bar(x, at + n));
    if (r.ok) next = x.size; else if (r.status === 308) { const m = /-(\d+)$/.exec(r.range); next = m ? +m[1] + 1 : (await call('at', { id: x.id })).at; } else if (r.status === 404 || r.status === 410) next = null; else throw new Off(); }
  if (Date.now() - t0 < 4000 && end - at >= chunk) chunk = Math.min(MAX, chunk * 2); return next;
}
async function one(x) {
  let bad = 0; if (x.started) x.cut = true; x.started = 1; await keep(x);
  let o = await call('open', { cid: x.cid, name: x.name, mime: x.mime, size: x.size, day: x.day }); if (o.gone) return forget(x.cid);
  const from = x.cut && o.at > 0 ? o.at : 0; let moved = false;
  x.id = o.id; x.url = o.url; let at = o.at || 0;
  while (!o.done) {
    bar(x, at); let n;
    if (at < x.size) { try { n = await send(x, at); } catch (e) { if (!(e instanceof Off)) throw e; chunk = Math.max(STEP, Math.floor(chunk / 2 / STEP) * STEP); n = undefined; } } else n = at;
    if (n === undefined) {   // לא הגיעה תשובה. שואלים את השרת כמה עבר. אם השרת עונה וגוגל לא, עוברים לדרך העוקפת
      const s = await call('at', { id: x.id }); if (s.done) break; if (s.at === null) n = null; else { if (s.at > at) bad = 0; else if (++bad >= 2) { if (via) throw new Off(); via = true; bad = 0; } at = s.at; continue; } }
    if (n === null) { o = await call('open', { cid: x.cid, name: x.name, mime: x.mime, size: x.size, day: x.day }); x.url = o.url; at = o.at || 0; if (++bad > 3) throw new Off(); continue; }
    if (n > at) { bad = 0; if (from && !moved) { moved = true; note('cut', true, `חזרה לזוז מ־${mb(from)}, עוד לא הסתיימה`); } } else if (n < x.size && ++bad > 4) throw new Off(); at = n;
    if (at >= x.size) { const d = await call('done', { id: x.id }); if (d.done) break; if (++bad > 4) throw new Off(); await wait(1500); at = d.at === null || d.at === undefined ? 0 : d.at; if (at >= x.size) at = x.size; }
  }
  if (from) note('cut', true, `המשיכה מ־${mb(from)} והסתיימה`);
  await forget(x.cid); note(kindOf(x.mime), true, `${x.mime}, ${mb(x.size)}`); note('how', true, via ? 'דרך השרת, כי הדרך הישירה נחסמה' : 'ישר מהטלפון לגוגל');
}
function bar(x, at) { live[x.cid] = at = Math.min(at, x.size); const d = document.querySelector(`[data-c="${x.cid}"]`); if (d) { d.querySelector('i').style.width = Math.round(at / x.size * 100) + '%'; d.querySelector('small').textContent = `${mb(at)} מתוך ${mb(x.size)}`; } }
// שלושה קבצים במקביל, ומתוכם סרטון אחד לכל היותר, כדי שתמונות לא יחכו לו
const on = new Set(), nap = ms => Promise.race([wait(ms), new Promise(r => addEventListener('online', r, { once: true }))]); let lanes = 0, total = 0, went = 0;
const isVid = x => x.mime.startsWith('video');
async function pick() { const l = (await queue()).sort((a, b) => a.n - b.n); const v = l.some(x => on.has(x.cid) && isVid(x)), x = l.find(x => ready(x) && !on.has(x.cid) && !(v && isVid(x))); if (x) on.add(x.cid); return x; }
async function lane() {
  let pause = 2000;
  for (let x; (x = await pick());) {
    try { await one(x); went++; pause = 2000; online(''); }
    catch (e) { if (!(e instanceof Off) && e.kind !== 'later') { x.stop = e.message; if (e.need) x.need = true; if (!gone.has(x.cid)) await keep(x); say(e.message); } else { online('אין קליטה טובה כרגע. הקבצים שמורים בטלפון וממשיכים לבד'); await nap(pause); pause = Math.min(30000, pause * 2); } }
    finally { on.delete(x.cid); } drawQ();
  }
}
async function run() {
  if (!total) { total = (await queue()).filter(x => !x.stop).length; went = 0; }
  busy = true; awake(true); drawQ();
  while (lanes < 3) { lanes++; lane().catch(e => say('הטלפון לא הצליח לשמור את הקובץ: ' + e.message)).finally(async () => { if (--lanes) return; const l = await queue(); if (l.some(ready)) return run(); if (copying.size) return; busy = false; awake(false); if (went) online(went === 1 ? 'הקובץ הגיע לתיקייה' : `${went} קבצים הגיעו לתיקייה`); total = went = 0; await drawQ(); drawAll().catch(() => {}); }); }
}
const day = f => { const d = new Date(f.lastModified || Date.now()), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const uuid = () => crypto.randomUUID();
async function add(files) {
  say(''); online(''); busy = true; awake(true); try { await navigator.storage?.persist?.(); } catch (e) {}
  let n = Date.now(); const old = await queue(), l = files.map(f => [{ cid: uuid(), n: n++, name: f.name, mime: f.type || (/\.mov$/i.test(f.name) ? 'video/quicktime' : /\.mp4$/i.test(f.name) ? 'video/mp4' : 'image/jpeg'), size: f.size, day: day(f), saved: false }, f]);
  for (const [x] of l) { const o = old.find(o => o.need && !gone.has(o.cid) && o.name === x.name); if (o) await drop(o); copying.add(x.cid); await keep(x); }
  if (!total) { total = l.length; went = 0; } else total += l.length; await drawQ();
  // תמונות לפני סרטונים, כדי שיהיו מוגנות מהר
  for (const [x, f] of [...l].sort((a, b) => isVid(a[0]) - isVid(b[0]))) { await copy(x, f).catch(e => say(e.message)); copying.delete(x.cid); run(); }
}
const drop = async x => { await forget(x.cid); if (x.id) call('del', { id: x.id }).catch(() => {}); };
// מה שלא הספיק להישמר לפני סגירה נשאר ברשימה, עם הסבר
const sweep = async () => { for (const x of await queue()) if (!x.stop && !x.saved && !mem.has(x.cid) && !copying.has(x.cid)) { x.stop = GONE; x.need = true; await keep(x); } };
async function drawQ() { const a = (await queue()).sort((a, b) => a.n - b.n); show('s-q', a.length > 0); const go = a.filter(x => !x.stop).length, l = a.filter(x => x.stop || on.has(x.cid)); if (l.every(x => x.stop)) l.push(...a.filter(x => !x.stop).slice(0, 1)); $('q-n').textContent = go && total > 1 ? `עלו ${went} מתוך ${total}` : ''; $('q').replaceChildren(...l.map(x => { const d = document.createElement('div'); d.className = 'it'; d.dataset.c = x.cid; d.innerHTML = '<div class="nm"></div><div class="bar"><i></i></div><small class="mut"></small>'; d.firstChild.textContent = x.name; d.querySelector('i').style.width = Math.round((live[x.cid] || 0) / x.size * 100) + '%'; d.querySelector('small').textContent = x.stop || (live[x.cid] ? `${mb(live[x.cid])} מתוך ${mb(x.size)}` : `${copying.has(x.cid) ? 'נשמר בטלפון' : 'ממתין'}, ${mb(x.size)}`); if (x.stop) { const r = document.createElement('div'); r.className = 'row'; r.append(x.need ? btn('לבחור שוב', async () => { $('f-up').click(); }) : btn('לנסות שוב', async () => { delete x.stop; await keep(x); say(''); run(); }), btn('להוריד מהרשימה', async () => { await drop(x); say(''); drawQ(); })); d.append(r); } return d; })); }
// ---------- צפייה ----------
let view = null;
let getting = null; const pass = () => view && view.until > Date.now() + 300000 ? Promise.resolve(view.view) : getting ||= renew().finally(() => { getting = null; });
async function renew() { const r = await call('read'); view = { view: r.view, until: Date.now() + r.secs * 1000 }; await tx('kv', 'readwrite', s => s.put(view, 'view')); return view.view; }
const G = 'https://www.googleapis.com/drive/v3/files/';
async function file(x, q, tries = 4) { for (let i = 0; ; i++) { const v = await pass(); let r; try { r = await fetch(G + x.id + q, { headers: { Authorization: 'Bearer ' + v } }); } catch (e) { if (i >= tries) throw new Error('הדפדפן לא קיבל תשובה מגוגל'); } if (r && r.ok) return r; if (i >= tries) throw new Error('גוגל החזירה ' + r.status); await wait(1200 * (i + 1)); } }
const whole = async x => new File([await (await file(x, '?alt=media')).arrayBuffer()], x.name, { type: x.mime });
const btn = (t, f) => { const b = document.createElement('button'); b.className = 'q'; b.textContent = t; b.onclick = async () => { b.disabled = true; say(''); try { await f(); } catch (e) { if (e.name !== 'AbortError') say(e.message); } b.disabled = false; }; return b; };
const imgOk = (i, src) => new Promise((ok, no) => { i.onload = ok; i.onerror = () => no(new Error('התמונה לא נפתחה')); i.src = src; });
function play(box, src, k) { return new Promise(done => { const v = document.createElement('video'), t0 = Date.now(); Object.assign(v, { controls: true, playsInline: true, muted: true, autoplay: true }); v.setAttribute('playsinline', ''); box.replaceChildren(v); let end = false; const fin = (on, t) => { if (end) return; end = true; clearTimeout(tm); note(k, on, t); done(on); }, tm = setTimeout(() => fin(false, 'לא התחיל תוך חצי דקה'), 30000); v.ontimeupdate = () => v.currentTime > .2 && fin(true, `התחיל אחרי ${((Date.now() - t0) / 1000).toFixed(1)} שניות`); v.onerror = () => fin(false, 'הנגן סירב, קוד ' + (v.error && v.error.code)); v.src = src; v.play().catch(() => {}); }); }
const cached = new Map();
async function drawAll() {
  const { files } = await call('list'); show('s-all', files.length > 0);
  $('all').replaceChildren(...files.slice(-12).reverse().map(x => { const d = document.createElement('div'), box = document.createElement('div'), row = document.createElement('div'), vid = x.mime.startsWith('video'); d.className = 'it'; box.className = 'media'; row.className = 'row'; d.innerHTML = '<div class="nm"></div><small class="mut"></small>'; d.firstChild.textContent = x.name; d.lastChild.textContent = `${x.day}, ${mb(x.size)}`; d.append(box, row);
    row.append(btn('ממוזערת', async () => { try { const j = await (await file(x, '?fields=thumbnailLink')).json(); if (!j.thumbnailLink) throw new Error('גוגל עוד מכינה אותה. לנסות שוב עוד דקה'); const i = new Image(); i.alt = ''; await imgOk(i, j.thumbnailLink.replace(/=s\d+$/, '=s800')); box.replaceChildren(i); note('thumb', true); } catch (e) { note('thumb', false, e.message); throw e; } }));
    if (vid) row.append(btn('ניגון תוך כדי', async () => { await pass(); await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) return location.reload(); await play(box, `media/${x.id}?s=${x.size}&m=${encodeURIComponent(x.mime === 'video/quicktime' ? 'video/mp4' : x.mime)}`, 'stream'); }), btn('ניגון אחרי הורדה', async () => { await play(box, URL.createObjectURL(await whole(x)), 'blob'); }));
    else row.append(btn('מקור', async () => { try { const i = new Image(); i.alt = ''; await imgOk(i, URL.createObjectURL(await whole(x))); box.replaceChildren(i); note('full', true, x.mime); } catch (e) { note('full', false, e.message); throw e; } }));
    // חלון השמירה של האייפון נפתח רק מיד אחרי נגיעה, ולכן קודם מכינים ואז שומרים
    const sv = btn('להכין לשמירה', async () => { const f = cached.get(x.id); if (!f) { cached.set(x.id, await whole(x)); sv.textContent = 'לשמור לטלפון'; return; } if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); note('save', true); } else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = x.name; a.click(); note('save', true, 'כקובץ'); } }); if (cached.has(x.id)) sv.textContent = 'לשמור לטלפון'; row.append(sv);
    if (x.mine) row.append(btn('מחיקה', async () => { if (!confirm('למחוק את הקובץ מהתיקייה?')) return; await call('del', { id: x.id }); note('del', true); await drawAll(); }));
    return d; }));
}
// ---------- כניסה וחיבור ----------
const BACK = { denied: 'לא אישרת את החיבור. אפשר לנסות שוב', expired: 'עבר יותר מדי זמן. לוחצים שוב על אישור', noscope: 'חסר סימון של ההרשאה לדרייב. לוחצים שוב ומסמנים אותה', failed: 'החיבור לא הצליח. אפשר לנסות שוב', bad: 'החיבור לא הצליח. אפשר לנסות שוב' };
async function start() {
  ['s-in', 's-wait', 's-keys', 's-link', 's-up', 's-res'].forEach(i => show(i, false)); if (!api.hasSession()) return show('s-in', true);
  let s; try { s = await call('status'); } catch (e) { say(e.message); if (e.status === 401) { await api.signOut(); show('s-in', true); } else if (e instanceof Off) addEventListener('online', start, { once: true }); return; }
  if (!s.linked) { if (!s.owner) return show('s-wait', true); return show(s.keys ? 's-link' : 's-keys', true); }
  show('s-up', true); show('s-res', true); drawRes(); drawAll().catch(e => say(e.message)); await sweep(); run();
}
$('b-in').onclick = async () => { const m = /#m=([A-Za-z0-9+/=]+)/.exec($('link').value); if (!m) return say('זה לא קישור אישי. מעתיקים אותו מההגדרות באפליקציה'); try { say(''); await api.acceptMove(m[1]); $('link').value = ''; start(); } catch (e) { say(e.message); } };
$('b-keys').onclick = $('b-rekeys').onclick = () => $('f-keys').click();
$('f-keys').onchange = async e => { const l = [...e.target.files]; e.target.value = ''; say(''); const k = {}; for (const f of l) { try { const j = JSON.parse(await f.text()); if (j.web) { k.client = j.web.client_id; k.secret = j.web.client_secret; } else if (j.type === 'service_account') { k.reader = j.client_email; k.reader_key = j.private_key; } } catch (x) {} } if (!k.client) return say('חסר הקובץ של החיבור לגוגל, או שזה לא הקובץ הנכון'); if (!k.reader) return say('חסר הקובץ של חשבון הצפייה, או שזה לא הקובץ הנכון'); try { await call('keys', k); start(); } catch (x) { say(x.message); } };
$('b-link').onclick = async () => { try { location.href = (await call('start')).url; } catch (e) { say(e.message); } };
$('b-up').onclick = () => $('f-up').click(); $('f-up').onchange = e => { const l = [...e.target.files]; e.target.value = ''; if (l.length) add(l); };
$('b-copy').onclick = async () => { const t = 'ניסיון תמונות\n' + R.map(([k, n]) => `${!res[k] ? '·' : res[k].on ? '✓' : '✗'} ${n}${res[k] && res[k].t ? ': ' + res[k].t : ''}`).join('\n') + '\n' + navigator.userAgent; try { await navigator.clipboard.writeText(t); $('b-copy').textContent = 'הועתק'; setTimeout(() => { $('b-copy').textContent = 'להעתיק את התוצאות'; }, 2000); } catch (e) { say('ההעתקה נחסמה. אפשר לצלם מסך'); } };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { awake(busy); if (api.hasSession()) run(); } });
setInterval(() => { if (view && document.visibilityState === 'visible') pass().catch(() => {}); }, 60000);
navigator.serviceWorker?.addEventListener('message', e => { if (e.data === 'pass') { view = null; pass().catch(() => {}); } });
const h = location.hash.slice(1); if (h && !h.startsWith('m=')) history.replaceState(null, '', location.pathname + location.search);
if (CONFIG.mode !== 'live') location.replace(location.pathname + '?live' + location.hash); else { if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); start().then(() => { if (BACK[h]) say(BACK[h]); }); }
