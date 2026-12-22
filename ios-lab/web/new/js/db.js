// מטמון מקומי ותור שינויים שמחכים לשרת, כדי ששום רישום לא ילך לאיבוד גם בלי קליטה.
import { CONFIG } from './config.js';
let dbp = null;
function open() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(CONFIG.id, 1);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('kv'); d.createObjectStore('docs', { keyPath: 'id' }); d.createObjectStore('outbox', { keyPath: 'id' }); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => { dbp = null; rej(r.error); };
  });
  return dbp;
}
async function tx(names, mode, fn) {
  const d = await open();
  return new Promise((res, rej) => {
    const t = d.transaction(names, mode); let out;
    Promise.resolve(fn(t)).then(v => { out = v; }, rej);
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
}
const p = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
export const kv = {
  get: k => tx('kv', 'readonly', t => p(t.objectStore('kv').get(k))),
  set: (k, v) => tx('kv', 'readwrite', t => { t.objectStore('kv').put(v, k); }),
  del: k => tx('kv', 'readwrite', t => { t.objectStore('kv').delete(k); })
};
export const allDocs = () => tx('docs', 'readonly', t => p(t.objectStore('docs').getAll()));
export const allOut = () => tx('outbox', 'readonly', t => p(t.objectStore('outbox').getAll()));
// רישום מקומי ותור באותה פעולה: או ששניהם נשמרים, או שאף אחד
export const putLocal = (rows, ops) => tx(['docs', 'outbox'], 'readwrite', t => { rows.forEach(r => t.objectStore('docs').put(r)); ops.forEach(o => t.objectStore('outbox').put(o)); });
// מחיקה מהתור רק אם לא נכנסה בינתיים עריכה חדשה לאותה רשומה (אחרת העריכה הולכת לאיבוד)
export const doneOut = ops => tx('outbox', 'readwrite', async t => { const s = t.objectStore('outbox'); for (const o of ops) { const cur = await p(s.get(o.id)); if (cur && cur.seq === o.seq) s.delete(o.id); } });
export const failOut = (o, msg) => tx('outbox', 'readwrite', async t => { const s = t.objectStore('outbox'); const cur = await p(s.get(o.id)); if (cur && cur.seq === o.seq) s.put(Object.assign({}, cur, { failed: msg })); });
// החלפת המטמון בגרסת השרת, בלי לדרוס שינויים שעוד מחכים
export const replaceDocs = rows => tx(['docs', 'outbox'], 'readwrite', async t => {
  const pend = await p(t.objectStore('outbox').getAll()); const s = t.objectStore('docs');
  s.clear(); rows.forEach(r => s.put(r)); pend.forEach(o => s.put(o.row));
});
export const wipe = () => tx(['kv', 'docs', 'outbox'], 'readwrite', t => { ['kv', 'docs', 'outbox'].forEach(n => t.objectStore(n).clear()); });
