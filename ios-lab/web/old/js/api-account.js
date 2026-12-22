// שרת עם חשבון אישי: כניסה, קוד אימות וטבלה אחת של רשומות. בלי ספריות חיצוניות.
import { CONFIG } from './config.js';
import { ApiError } from './error.js';
const SKEY = CONFIG.id + '.session';
let session = null;
try { session = JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (e) {}
const save = s => { session = s; try { s ? localStorage.setItem(SKEY, JSON.stringify(s)) : localStorage.removeItem(SKEY); } catch (e) {} };
const claim = () => { try { return JSON.parse(atob(session.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch (e) { return {}; } };
export const hasSession = () => !!(session && session.refresh_token);
export const userId = () => claim().sub || null;
export const needsCode = () => claim().aal !== 'aal2';
function say(status, b) {
  const raw = String((b && (b.msg || b.message || b.error_description || b.error)) || '');
  if (/invalid login|invalid_grant/i.test(raw)) return 'המייל או הסיסמה לא נכונים';
  if (/totp|invalid.*code/i.test(raw)) return 'הקוד לא נכון או שפג תוקפו. כדאי לנסות את הקוד הבא';
  if (/not confirmed/i.test(raw)) return 'החשבון עוד לא אושר במייל';
  if (/signups? not allowed|signup.*disabled/i.test(raw)) return 'ההרשמה סגורה';
  if (status === 0) return 'אין חיבור לרשת';
  if (status === 429) return 'יותר מדי ניסיונות. כדאי לחכות דקה';
  return 'השרת החזיר שגיאה (' + status + ')';
}
async function raw(path, opts) { try { return await fetch(CONFIG.url + path, opts); } catch (e) { throw new ApiError(0, say(0)); } }
async function parse(res) { const t = await res.text(); let b = null; try { b = t ? JSON.parse(t) : null; } catch (e) {} if (!res.ok) throw new ApiError(res.status, say(res.status, b)); return b; }
const J = { 'Content-Type': 'application/json' };
const auth = async (path, body) => parse(await raw('/auth/v1/' + path, { method: 'POST', headers: { apikey: CONFIG.key, ...J }, body: JSON.stringify(body) }));
const keep = b => { if (b && b.access_token) save({ access_token: b.access_token, refresh_token: b.refresh_token, expires_at: Date.now() + (b.expires_in || 3600) * 1000 }); };
export async function signIn(email, password) { keep(await auth('token?grant_type=password', { email, password })); }
let busy = null;
function refresh() {
  if (!busy) busy = auth('token?grant_type=refresh_token', { refresh_token: session.refresh_token }).then(keep)
    // בלי רשת לא מנתקים. מנתקים רק כשהשרת אמר במפורש שהחיבור לא תקף
    .catch(e => { if (e.status === 400 || e.status === 401) { save(null); throw new ApiError(401, 'צריך להיכנס מחדש'); } throw e; }).finally(() => { busy = null; });
  return busy;
}
async function req(path, opts = {}) {
  if (!session) throw new ApiError(401, 'צריך להיכנס מחדש');
  if (Date.now() > session.expires_at - 60000) await refresh();
  const go = () => raw(path, { ...opts, headers: { apikey: CONFIG.key, Authorization: 'Bearer ' + session.access_token, ...(opts.headers || {}) } });
  let r = await go(); if (r.status === 401) { await refresh(); r = await go(); }
  return r;
}
export async function signOut() { try { if (session) await req('/auth/v1/logout', { method: 'POST' }); } catch (e) {} save(null); }
// ---------- קוד אימות ----------
export async function codeState() {
  const u = await parse(await req('/auth/v1/user')); const fs = u.factors || []; const ok = fs.find(f => f.status === 'verified');
  if (ok) return { id: ok.id };
  for (const f of fs) { try { await parse(await req('/auth/v1/factors/' + f.id, { method: 'DELETE' })); } catch (e) {} }
  const f = await parse(await req('/auth/v1/factors', { method: 'POST', headers: J, body: JSON.stringify({ factor_type: 'totp', friendly_name: CONFIG.id + ' ' + new Date().toISOString().slice(0, 10) }) }));
  return { id: f.id, qr: f.totp.qr_code, secret: f.totp.secret };
}
export async function verifyCode(id, code) {
  const c = await parse(await req('/auth/v1/factors/' + id + '/challenge', { method: 'POST', headers: J, body: '{}' }));
  keep(await parse(await req('/auth/v1/factors/' + id + '/verify', { method: 'POST', headers: J, body: JSON.stringify({ challenge_id: c.id, code }) })));
}
// ---------- רשומות ----------
const UP = { ...J, Prefer: 'resolution=merge-duplicates,return=minimal' };
export async function listDocs() {
  // השרת מחזיר עד אלף שורות בבקשה. בלי דפדוף, הרשומה האלף ואחת "נעלמת" מהמסך
  const out = [];
  for (let off = 0; ; off += 1000) {
    const page = await parse(await req(`/rest/v1/${CONFIG.table}_docs?select=id,body,updated_at,deleted_at&order=id&limit=1000&offset=${off}`));
    out.push(...page); if (page.length < 1000) return out;
  }
}
export async function upsertDocs(rows) { return parse(await req(`/rest/v1/${CONFIG.table}_docs`, { method: 'POST', headers: UP, body: JSON.stringify(rows) })); }
export async function getKeys() { const b = await parse(await req(`/rest/v1/${CONFIG.table}_keys?select=*`)); return (b && b[0]) || null; }
export async function putKeys(row) { return parse(await req(`/rest/v1/${CONFIG.table}_keys`, { method: 'POST', headers: UP, body: JSON.stringify(row) })); }
