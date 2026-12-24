// הגיבוי הלילי מהשרת. נשמר מוצפן גם בטלפון של מי שמנהל, כדי שיהיה עותק מחוץ לשרת. נפתח רק עם קוד הגיבוי, שלא נמצא באפליקציה.
import { CONFIG } from './config.js';
import { api } from './api.js';
import * as db from './db.js';
import * as store from './store.js';
import { esc, ltr, sheet, closeSheet, saveFile, toast } from './ui.js';
const KEEP = 5; let info = null, next = 0, on = false;
const hex = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');
export async function pull(draw) {
  if (CONFIG.mode !== 'live' || !api.admin || on || Date.now() < next) return; on = true; next = Date.now() + 36e5;
  try {
    const old = await db.kv.get('safe') || []; if (!info && old[0]) info = { ...old[0], here: true };
    const r = await fetch(`${CONFIG.url}/rest/v1/rpc/${CONFIG.table}_backup`, { method: 'POST', headers: { apikey: CONFIG.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ t: api.token() }) }); if (!r.ok) return;
    const j = await r.json(); if (!j.data || await hex(j.data) !== j.sum) return;   // הגיע פגום: העותק הקודם נשאר, וננסה שוב בעוד שעה
    const row = { day: j.day, at: j.at, docs: j.docs, data: j.data };
    await db.kv.set('safe', [row, ...old.filter(x => x.day !== j.day)].sort((a, b) => b.day.localeCompare(a.day)).slice(0, KEEP)); info = { ...row, here: true }; draw();
  } catch (e) { console.warn('safe', e.message); } finally { on = false; }
}
export function watch(draw) { store.onChange(() => { if (store.S.online && store.S.lastSync) pull(draw); }); }
const when = () => { const d = new Date(info.at), t = new Date(), y = new Date(Date.now() - 864e5), h = d.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }); return (d.toDateString() === t.toDateString() ? 'היום' : d.toDateString() === y.toDateString() ? 'אתמול' : d.toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' })) + ' ב־' + ltr(h); };
const late = () => Date.now() - new Date(info.at) > 50 * 36e5;
// לפני שהגיבוי הראשון ירד אין מה להציג, ולכן השורה לא קיימת
export const row = () => !api.admin || !info ? '' : `<button class="row" data-a="safe"><b>הגיבוי הלילי</b><small>${late() ? 'לא ירד גיבוי חדש כבר יומיים. האחרון: ' : 'האחרון: '}${when()}</small></button>`;
export const open = () => { if (!info) return; sheet(`<h2>הגיבוי הלילי</h2><p class="mut">כל לילה השרת שומר צילום מוצפן של כל מה שהחבורה רשמה, ובודק שהוא נפתח. עותק יורד לטלפון הזה.</p><div class="rows"><div class="it"><span class="bodyb"><b>האחרון: ${when()}</b><small>${esc(info.docs)} רשומות</small></span></div></div><button class="btn pri" data-f>לשמור עותק ב"קבצים"</button><p class="hint">הקובץ נפתח רק עם קוד הגיבוי. את השחזור עושים מהשרת.</p><button class="btn" data-x>סגירה</button>`, p => { p.onclick = async e => { if (e.target.closest('[data-x]')) return closeSheet(); if (e.target.closest('[data-f]') && await saveFile(`havuyacht-${info.day}.txt`, info.data, 'text/plain')) toast('העותק מוכן'); }; }); };
