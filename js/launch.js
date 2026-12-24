// ההשקה: עד השעה שנקבעה רואים רק את היאכטה, מי שכבר עלה ושעון. אחריה האפליקציה נפתחת מעצמה, גם בלי עדכון גרסה.
// השעה נקראת מ־launch.json, כדי שאפשר יהיה לדחות או להקדים גם למי שהמסך כבר פתוח אצלו. אין קליטה? השעה האחרונה שנקראה, או זו שכאן.
// השעון לא סומך על השעה של הטלפון: ההפרש נמדד מול השרת שממנו מגיעה האפליקציה.
import { CONFIG } from './config.js';
const AT = '2026-12-25T15:00:00+02:00', K = CONFIG.id + '.launch', sim = typeof window !== 'undefined' && window.__launch;
const keep = v => { try { localStorage.setItem(K, v); } catch (e) {} }, was = () => { try { return localStorage.getItem(K); } catch (e) { return null; } };
const on = CONFIG.mode === 'live' || !!sim; let at = +new Date(sim ? sim.at : was() || AT) || Date.parse(AT), off = 0;
export const now = () => Date.now() + off, left = () => at - now(), locked = () => on && left() > 0;
export const set = t => { at = t; };
export async function look() {
  if (!on || sim) return; const a = Date.now();
  try {
    const r = await fetch('launch.json?t=' + a, { cache: 'no-store' }), d = Date.parse(r.headers.get('date') || ''), b = Date.now(); if (!r.ok) return;
    if (d && b - a < 4000) { const o = d + 500 - (a + b) / 2; off = Math.abs(o) > 2500 ? o : 0; }   // הכותרת בדיוק של שנייה. הפרש קטן הוא רעש
    const t = Date.parse((await r.json()).at); if (t) { at = t; keep(new Date(t).toISOString()); }
  } catch (e) {}
}
const two = n => String(n).padStart(2, '0');
export const parts = (ms = left()) => { const s = Math.max(0, Math.ceil(ms / 1000)); return [two(Math.floor(s / 3600)), two(Math.floor(s / 60) % 60), two(s % 60)]; };
const DAY = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'], il = (t, o) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', ...o }).format(t), day = t => il(t, { year: 'numeric', month: '2-digit', day: '2-digit' });
// "היום ב־15:00", "מחר ב־15:00", ואחרת היום בשבוע. תמיד לפי שעון ישראל
export function when() { const h = il(at, { hour: '2-digit', minute: '2-digit', hour12: false }), wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(il(at, { weekday: 'short' })); return [day(now()) === day(at) ? 'היום' : day(now() + 864e5) === day(at) ? 'מחר' : (wd === 6 ? 'ב' : 'ביום ') + DAY[wd], h]; }
// בדקות האחרונות המסך לא נכבה, כדי שהרגע עצמו לא יתפספס
let lock = null; export async function awake(yes) { try { if (!yes) { const l = lock; lock = null; if (l) await l.release(); } else if (!lock && navigator.wakeLock && !document.hidden) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch (e) { lock = null; } }
