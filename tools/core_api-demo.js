// הדגמה: שרת מדומה בתוך המכשיר. לסקיצה בטלפון ולבדיקות, לפני שיש שרת אמיתי.
// לבדיקות: ?seed=many או long · ?fail=offline או 500
import { CONFIG } from './config.js';
import { ApiError } from './error.js';
const Q = new URLSearchParams(location.search), K = CONFIG.id + '.demo';
const read = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } };
const write = s => localStorage.setItem(K, JSON.stringify(s));
const gate = async () => { await new Promise(r => setTimeout(r, 60)); const f = window.__fail || Q.get('fail'); if (f === 'offline') throw new ApiError(0, 'אין חיבור לרשת'); if (f) throw new ApiError(+f, 'השרת החזיר שגיאה (' + f + ')'); };
if (Q.get('seed')) {
  const now = new Date().toISOString(), many = Q.get('seed') === 'many', docs = {};
  const long = 'שם ארוך במיוחד שנועד לבדוק מה קורה כשמישהו כותב משפט שלם במקום שתי מילים, כולל English ומספר 1,234.50';
  for (let i = 0; i < (many ? 1200 : 4); i++) { const id = '00000000-0000-4000-8000-' + String(i).padStart(12, '0'); docs[id] = { id, body: { type: 'item', title: many ? 'פריט ' + (i + 1) : long, note: many ? '' : long + ' ' + long, order: i, done: i % 3 === 0 }, updated_at: now, deleted_at: null }; }
  write({ in: true, docs });
}
export const hasSession = () => !!read().in;
export const needsCode = () => false;
export const userId = () => 'demo';
export async function signIn() { await gate(); write({ ...read(), in: true }); }
export async function join(code, name) { await gate(); write({ ...read(), in: true, name }); }
export const members = [{ id: 'demo', name: 'אני' }];
export async function signOut() { write({ ...read(), in: false }); }
export async function listDocs() { await gate(); return Object.values(read().docs || {}); }
export async function upsertDocs(rows) { await gate(); const s = read(); s.docs = s.docs || {}; const at = new Date().toISOString(); rows.forEach(r => { s.docs[r.id] = { ...r, updated_at: at }; }); write(s); }
export async function getKeys() { await gate(); return read().keys || null; }
export async function putKeys(k) { await gate(); write({ ...read(), keys: k }); }
