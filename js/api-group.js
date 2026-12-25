// שרת לכמה אנשים: קוד הזמנה ושם, בלי מייל ובלי סיסמה. פונקציה אחת בשרת, והיא בודקת כל בקשה.
import { CONFIG } from './config.js';
import { ApiError } from './error.js';
const TKEY = CONFIG.id + '.member', MKEY = CONFIG.id + '.crew', GKEY = CONFIG.id + '.gate', LKEY = CONFIG.id + '.last';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }, hold = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch (e) {} };
let me = load(TKEY, null);
export let door = load(GKEY, {});
export const setDoor = d => { door = d ? { ...door, ...d } : {}; hold(GKEY, d ? door : null); };
if (!me && !door.code && (load(LKEY, null) || {}).code) setDoor({ code: load(LKEY, null).code });
// מי היה מחובר כאן לאחרונה, וההזמנה. נשאר גם אחרי ניתוק, כדי שהטלפון יציע לחזור ולא להירשם שוב
export const last = () => load(LKEY, null);
export const session = () => me && { id: me.id, token: me.token, name: me.name };
export const revive = s => keep(s);
const keep = m => { me = m; hold(TKEY, m); if (m) hold(LKEY, { id: m.id, name: m.name || '', code: door.code || (last() || {}).code || '' }); if (!m) { const c = (last() || {}).code; if (c) setDoor({ code: c }); members = []; admin = false; backs = []; hold(MKEY, null); } };
export const hasSession = () => !!me;
export const needsCode = () => false;
export const userId = () => me && me.id;
export const myName = () => (me && me.name) || '';
export const token = () => me && me.token;
// שמות החברים נשמרים גם במכשיר, כדי שהפתיחה תדע מיד מי על הסיפון, גם בלי קליטה
export let members = me ? load(MKEY, []) : [];
// רק אצל מי שמנהל: הרשאת ניהול, ובקשות של חברים לחזור מטלפון אחר. השרת בודק שוב כל פעולה
export let admin = false, backs = [], notes = {}, closed = false;
// יש סיסמה לחשבון? null: עוד לא ידוע
export let pass = null;
// שער האירו האחרון מהשרת. נשמר גם במכשיר, כדי שהוצאה בלי קליטה תקבל שער עדכני
const RKEY = CONFIG.id + '.rate'; export let rate = load(RKEY, null);
// הדירוג (supabase/helm.sql). נשמר גם במכשיר, כדי שהשורה בבית תופיע מיד
const HKEY = CONFIG.id + '.rank'; export let rank = load(HKEY, null);
async function call(a, b = {}) {
  const t = me ? me.token : null; let r, j = null;
  try { r = await fetch(`${CONFIG.url}/rest/v1/rpc/${CONFIG.table}_call`, { method: 'POST', headers: { apikey: CONFIG.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ a, t, b }) }); }
  catch (e) { throw new ApiError(0, 'אין חיבור לרשת'); }
  try { j = await r.json(); } catch (e) {}
  if (!r.ok || !j) throw new ApiError(r.ok ? 500 : r.status, 'השרת החזיר שגיאה (' + r.status + ')');
  if (j.error) {
    if (j.status === 401 && me) {
      // המפתח הוחלף, והתשובה על זה לא הגיעה: עוברים למפתח החדש. תשובה ישנה לא מנתקת מפתח חדש
      if (me.token === t && me.next) { keep({ ...me, token: me.next, next: undefined }); return call(a, b); }
      if (me.token !== t) return call(a, b); keep(null);
    }
    throw Object.assign(new ApiError(j.status || 400, j.error), { taken: j.taken, as: j.as, names: j.names, closed: j.closed, pass: j.pass, wrong: j.wrong, nopass: j.nopass, nobody: j.nobody });
  }
  return j;
}
// ---------- כניסה ----------
// המפתח האישי נוצר כאן ונשמר לפני השליחה. אם הקליטה נפלה באמצע, ניסיון נוסף מזהה שכבר נרשמנו
const key = () => { if (!door.key) setDoor({ key: [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, '0')).join('') }); return door.key; };
// שם המכשיר, כדי לזהות אותו ברשימה בהגדרות
const UA = navigator.userAgent, device = /iPhone|iPod/.test(UA) ? 'אייפון' : /iPad/.test(UA) || /Macintosh/.test(UA) && navigator.maxTouchPoints > 1 ? 'אייפד' : /Android/.test(UA) ? 'אנדרואיד' : /Macintosh/.test(UA) ? 'מק' : 'מחשב';
const inside = (code, n, j) => { setDoor({ code }); keep({ id: j.id, token: j.token, name: j.name || n }); pass = true; setDoor(null); };
export async function join(code, name, pw) { const c = code.trim().toUpperCase(), n = name.trim(); inside(c, n, await call('join', { code: c, name: n, pass: pw, key: key(), dev: device, sure: true })); }
// אותו משתמש ממכשיר נוסף. המכשירים האחרים נשארים מחוברים
export async function login(code, name, pw) { const c = code.trim().toUpperCase(), n = name.trim(); inside(c, n, await call('login', { code: c, name: n, pass: pw, key: key(), dev: device })); }
export const setPass = async (pw, old) => { await call('pass', { pass: pw, old }); pass = true; };
export const devices = () => call('devs');
export const dropDevice = id => call('dev_off', { id });
// שכחו סיסמה: בוחרים את השם, ומחכים לאישור. אחרי האישור בוחרים סיסמה חדשה
export const names = code => call('who', { code });
export async function askBack(code, id, name) { const j = await call('back', { code, id, key: key() }); setDoor({ back: { id, name, pin: j.pin } }); }
export async function checkBack() { const j = await call('wait', { key: key() }); if (j.state === 'ok') { keep({ id: j.id, token: door.key, name: j.name }); setDoor(null); } return j.state; }
// קישור אישי למעבר בין מכשירים. מי שמחזיק בו נכנס בשם החבר, ולכן הוא סודי כמו סיסמה
export const moveHash = () => '#m=' + btoa(JSON.stringify([me.id, me.token]));
export const moveLink = () => location.origin + location.pathname + '?live' + moveHash();
export async function acceptMove(hash) { let id, tok; try { [id, tok] = JSON.parse(atob(hash)); } catch (e) { throw new ApiError(400, 'הקישור האישי לא תקף'); } const was = me, crew = members; me = { id, token: tok }; try { const j = await call('me'); keep({ id: j.id, token: tok, name: j.name }); setDoor(null); } catch (e) { keep(was); members = crew; throw e; } }
export async function signOut() { try { await call('bye'); } catch (e) { if (!e.status) throw e; } keep(null); }
// ---------- ניהול החבורה ----------
// השם הוא תווית בלבד: המזהה והמפתח לא משתנים
export async function rename(name) { const j = await call('myname', { name }); keep({ ...me, name: j.name }); members = members.map(m => m.id === me.id ? { ...m, name: j.name } : m); hold(MKEY, members); return j.name; }
export const setNotes = n => { notes = n || {}; };
export const manage = (a, b) => call(a, b);
// מפתח חדש לעצמי. החדש נשמר לפני השליחה, ולכן ניתוק באמצע לא משאיר אותי בחוץ
export async function rotate() { const k = [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, '0')).join(''); keep({ ...me, next: k }); try { await call('rotate', { key: k }); } catch (e) { if (e.status) keep({ ...me, next: undefined }); throw e; } keep({ ...me, token: k, next: undefined }); }
// ---------- נתונים ----------
export async function listDocs() {
  const out = [];
  for (let off = 0; ; off += 1000) { const j = await call('list', { off, dev: device }); pass = j.pass === undefined ? null : !!j.pass; members = j.members.map(m => m.ghost ? { ...m, left: undefined, counted: undefined } : m); notes = j.notes || {}; closed = !!j.closed; if (j.rate) { rate = j.rate; hold(RKEY, rate); } if (j.rank) { rank = j.rank; hold(HKEY, rank); } if (me && j.me && (j.me !== me.id || j.my !== me.name)) keep({ ...me, id: j.me, name: j.my }); admin = !!j.admin; backs = j.backs || []; hold(MKEY, members); out.push(...j.docs); if (j.docs.length < 1000) return out; }
}
export async function upsertDocs(rows) { return call('put', { rows }); }
