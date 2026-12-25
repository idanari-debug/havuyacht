// מצב האפליקציה: רשומות בזיכרון, מטמון במכשיר, סנכרון, סל מחזור, גיבוי ושחזור.
// כל דבר ששומרים הוא "רשומה" עם type. מסך חדש לא צריך טבלה חדשה.
import { api } from './api.js';
import * as C from './crypto.js';
import { CONFIG } from './config.js';
import * as db from './db.js';
import { clean } from './clean.js';
const vault = CONFIG.level === 'vault';
let key = null, seq = Date.now();
export const S = { docs: new Map(), online: navigator.onLine, pending: 0, failed: 0, lastSync: null, warning: null, loaded: false };
const subs = new Set(); export const onChange = f => subs.add(f);
// הסיור: האפליקציה האמיתית על נתוני דוגמה. כל עוד הוא פתוח, קריאה ושמירה נוגעות רק בעותק הזה, ואף מנגנון אחר (שרת, ספוטיפיי, גיבוי) לא שומע עליו
let show = null, drawn = null; const fake = new Set();
export const stage = (docs, draw) => { show = docs || null; drawn = draw || null; if (show) for (const id of show.keys()) fake.add(id); else emit(); };
export const staged = () => !!show;
const D = () => show || S.docs;
const emit = () => show ? drawn() : subs.forEach(f => { try { f(); } catch (e) { console.error(e); } });
export const uid = () => crypto.randomUUID();
export const ready = () => !vault || !!key;
const seal = async d => vault ? C.encJSON(key, d) : d;
const openRow = async (r, k = key) => ({ id: r.id, data: clean(vault ? await C.decJSON(k, r.body) : r.body), updated_at: r.updated_at, deleted_at: r.deleted_at || null });

// ---------- כספת (רק ברמה vault) ----------
export async function vaultRow() { try { const r = await api.getKeys(); if (r) await db.kv.set('keys', r); return r; } catch (e) { if (e.status === 401) throw e; const c = await db.kv.get('keys'); if (c) return c; throw e; } }
const check = async (k, row) => { const v = await C.decJSON(k, row.key_check); if (v.check !== CONFIG.id) throw new Error('bad'); return k; };
export async function createVault(pass) {
  const m = await C.newMasterKey(), rk = C.newRecoveryKey(), it = CONFIG.kdfIterations, salt = C.b64.enc(C.randomBytes(16)), rs = C.b64.enc(C.randomBytes(16));
  const row = { kdf_salt: salt, kdf_iterations: it, wrapped_key_password: await C.wrap(m, await C.deriveKek(pass, salt, it)), recovery_salt: rs, wrapped_key_recovery: await C.wrap(m, await C.deriveKek(C.normRecovery(rk), rs, it)), key_check: await C.encJSON(m, { check: CONFIG.id }) };
  await api.putKeys(row); await db.kv.set('keys', row); key = m; return rk;
}
export async function keyFrom(secret, row) {
  for (const [s, salt, w] of [[secret, row.kdf_salt, row.wrapped_key_password], [C.normRecovery(secret), row.recovery_salt, row.wrapped_key_recovery]]) {
    try { return await check(await C.unwrap(w, await C.deriveKek(s, salt, row.kdf_iterations)), row); } catch (e) {}
  }
  throw new Error('הסיסמה או מפתח השחזור לא נכונים');
}
export async function unlock(secret, row) { key = await keyFrom(secret, row); }
export async function unlockWith(k, row) { key = await check(k, row); }
export const masterKey = () => key;
export async function changePass(pass) { const row = await vaultRow(), salt = C.b64.enc(C.randomBytes(16)); const n = { ...row, kdf_salt: salt, wrapped_key_password: await C.wrap(key, await C.deriveKek(pass, salt, row.kdf_iterations)) }; delete n.created_at; delete n.updated_at; await api.putKeys(n); await db.kv.set('keys', n); }
export function lock() { key = null; S.docs.clear(); S.loaded = false; emit(); }
export async function signOut() { await flush(); const left = (await db.allOut()).length; if (left) throw new Error('יש ' + left + ' שינויים שעוד לא עלו. כדאי להתחבר לרשת לפני היציאה'); lock(); await api.signOut(); await db.wipe(); }

// הטלפון נותק: מה שירד מהשרת נמחק מהמכשיר, ומה שעוד לא עלה נשמר למי שיחזור לאותו חשבון
export async function forget() { S.docs.clear(); await db.replaceDocs([]); await db.kv.set('sess', null); }
// עותק שני של החיבור, למקרה שהאחסון הראשי של הדפדפן נמחק
export async function savedSession() { try { return await db.kv.get('sess') || null; } catch (e) { return null; } }
const keepSession = async () => { if (api.session && api.session()) await db.kv.set('sess', api.session()); };
// נכנס כאן אדם אחר: שינויים שמחכים שייכים לקודם, ואסור שיעלו בשם החדש
export async function own(id) { const was = await db.kv.get('who'); if (was && was !== id) { await db.wipe(); S.docs.clear(); } if (was !== id) await db.kv.set('who', id); await keepSession(); try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {} }

// ---------- סנכרון ----------
const count = async () => { const o = await db.allOut(); S.pending = o.length; S.failed = o.filter(x => x.failed).length; };
export async function loadLocal() { for (const r of await db.allDocs()) { try { S.docs.set(r.id, await openRow(r)); } catch (e) { console.warn('decode', r.id); } } await count(); S.loaded = true; emit(); }
let syncing = null;
export function sync() { if (!ready() || !api.hasSession()) return Promise.resolve(); return syncing || (syncing = run().finally(() => { syncing = null; emit(); })); }
const touched = new Set();   // מה שנשמר בזמן ההורדה. הרשימה שירדה לא מכירה אותו, ואסור שתמחק אותו
async function run() {
  try {
    let rows, n = 0;
    do { touched.clear(); await flush(); rows = await api.listDocs(); } while (touched.size && ++n < 3);
    // הגנה: שרת שהתרוקן פתאום לא מוחק את העותק שבמכשיר
    if (!rows.length && S.docs.size > (await db.allOut()).length) { S.warning = 'השרת החזיר רשימה ריקה. העותק במכשיר נשמר בלי שינוי'; return; }
    const pend = new Set((await db.allOut()).map(o => o.id)), seen = new Set(), fresh = [];
    for (const r of rows) { seen.add(r.id); if (pend.has(r.id)) continue; const cur = S.docs.get(r.id); if (cur && cur.updated_at === r.updated_at) continue; try { fresh.push(await openRow(r)); } catch (e) { console.warn('decode', r.id); } }
    S.online = true; S.warning = null;
    if (touched.size || !ready()) return;   // נשמר משהו ממש עכשיו: הסנכרון הבא ישלים
    fresh.forEach(d => S.docs.set(d.id, d));
    for (const id of [...S.docs.keys()]) if (!seen.has(id) && !pend.has(id)) S.docs.delete(id);
    await db.replaceDocs(rows); S.lastSync = new Date();
    // החשבון אוחד עם חשבון אחר: אותו אדם, מזהה אחר. מה שמחכה לעלות נשאר שלו
    if (CONFIG.level === 'group' && CONFIG.mode === 'live') { if (await db.kv.get('who') !== api.userId()) await db.kv.set('who', api.userId()); await keepSession(); }
  } catch (e) { S.online = e.status === 401; if (e.status === 401) { S.needLogin = true; } else if (e.status) S.warning = e.message; }
}
const refused = e => e.status >= 400 && e.status < 500 && ![401, 408, 429].includes(e.status);
let fl = null, again = false;
export function flush() { if (fl) { again = true; return fl; } fl = (async () => { do { again = false; await once(); } while (again); })().finally(() => { fl = null; }); return fl; }
async function once() {
  const ops = (await db.allOut()).filter(o => !o.failed).sort((a, b) => a.seq - b.seq);
  for (let i = 0; i < ops.length; i += 50) {
    const batch = ops.slice(i, i + 50);
    try { await api.upsertDocs(batch.map(o => strip(o.row))); await db.doneOut(batch); S.online = true; }
    catch (e) {
      if (!refused(e)) { S.online = e.status === 401; if (e.status === 401) S.needLogin = true; break; }
      // רשומה אחת פגומה לא עוצרת את כל השאר: מנסים אחת אחת, ומסמנים רק את מה שנדחה
      for (const o of batch) { try { await api.upsertDocs([strip(o.row)]); await db.doneOut([o]); } catch (x) { if (!refused(x)) return count(); await db.failOut(o, x.message); } }
    }
  }
  await count();
}
const strip = r => ({ id: r.id, body: r.body, deleted_at: r.deleted_at });
export async function retryFailed() { const o = (await db.allOut()).filter(x => x.failed); await db.putLocal([], o.map(x => { const y = { ...x, seq: ++seq }; delete y.failed; return y; })); await flush(); emit(); }

// ---------- גישה לנתונים ----------
// רשומה ששייכת לפריט שנמחק (מי שלקח, הצבעה, תגובה, הצעה) נעלמת יחד איתו מכל המסכים, וחוזרת איתו בשחזור. אין צורך למחוק כל אחת.
// inpl נשאר: לפיו יודעים שהפלייליסט מתעדכן לבד
export const dead = id => { const d = D().get(id); return !!d && (!!d.deleted_at || lost(d)); };
const lost = d => !!d.data.of && d.data.of !== d.id && d.data.type !== 'inpl' && dead(d.data.of);
export const list = type => [...D().values()].filter(d => d.data.type === type && !d.deleted_at && !lost(d)).map(d => ({ id: d.id, ...d.data }));
export const get = id => { const d = D().get(id); return d ? { id, ...d.data } : null; };
export const trash = () => [...D().values()].filter(d => d.deleted_at).sort((a, b) => b.deleted_at.localeCompare(a.deleted_at)).map(d => ({ id: d.id, deleted_at: d.deleted_at, ...d.data }));
async function write(items) {
  if (show) { const at = new Date().toISOString(); for (const { id, data, deleted_at = null } of items) { fake.add(id); show.set(id, { id, data: clean(data), updated_at: at, deleted_at }); } return emit(); }
  // פעולה מהסיור שהסתיימה רק אחרי שהוא נסגר לא נכנסת לנתונים האמיתיים
  items = items.filter(i => i.data && !fake.has(i.id) && !fake.has(i.data.of)); if (!items.length) return;
  items.forEach(i => touched.add(i.id));
  const at = new Date().toISOString(), rows = [];
  for (const { id, data, deleted_at = null } of items) { const d = clean(data); rows.push({ id, body: await seal(d), updated_at: at, deleted_at }); D().set(id, { id, data: d, updated_at: at, deleted_at }); }
  await db.putLocal(rows, rows.map(row => ({ id: row.id, row, seq: ++seq }))); await count(); emit();
  flush().then(emit, emit);
}
export async function save(item) { const id = item.id || uid(); await write([{ id, data: { ...(D().get(id) || {}).data, ...item } }]); return id; }
export const saveMany = items => write(items.map(i => ({ id: i.id || uid(), data: { ...(D().get(i.id) || {}).data, ...i } })));
export const remove = id => write([{ id, data: (D().get(id) || {}).data, deleted_at: new Date().toISOString() }]);
export const restore = id => write([{ id, data: (D().get(id) || {}).data }]);

// ---------- גיבוי ושחזור ----------
// ברמה vault הקובץ מוצפן ונפתח רק עם סיסמת הכספת או מפתח השחזור. ברמות האחרות הוא קריא, ולכן צריך לשמור עליו.
export async function backup() { return JSON.stringify({ format: CONFIG.id + '-backup-1', at: new Date().toISOString(), keys: vault ? await db.kv.get('keys') : null, rows: await db.allDocs() }); }
export function readBackup(text) { let j; try { j = JSON.parse(text); } catch (e) { throw new Error('זה לא קובץ גיבוי. ייתכן שהקובץ נשמר בפורמט אחר בדרך'); } if (j.format !== CONFIG.id + '-backup-1' || !Array.isArray(j.rows)) throw new Error('הקובץ הזה לא שייך לאפליקציה הזאת'); return j; }
// מוסיף רק מה שחסר. רשומה שקיימת היום, גם אם היא בסל, לא נדרסת
export async function restoreBackup(j, secret) {
  let k = key; if (vault) { try { await check(k, j.keys); } catch (e) { if (!secret) { const x = new Error('הגיבוי נעשה עם סיסמה אחרת'); x.needSecret = true; throw x; } k = await keyFrom(secret, j.keys); } }
  const add = []; let kept = 0, bad = 0;
  for (const r of j.rows) { if (S.docs.has(r.id)) { kept++; continue; } try { const d = await openRow(r, k); add.push({ id: d.id, data: d.data, deleted_at: d.deleted_at }); } catch (e) { bad++; } }
  for (let i = 0; i < add.length; i += 100) await write(add.slice(i, i + 100));
  return { added: add.length, kept, bad };
}
