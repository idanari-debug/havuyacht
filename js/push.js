// התראות: הפעלה בטלפון הזה, המתגים, ופתיחת הפריט אחרי לחיצה. מה נשלח ולמי נקבע בשרת.
import { CONFIG } from './config.js';
import { api } from './api.js';
import { toast } from './ui.js';
import { installed, isIos } from './gate.js';
const K = CONFIG.id + '.push', get = () => { try { return localStorage.getItem(K); } catch (e) { return null; } }, set = v => { try { v ? localStorage.setItem(K, v) : localStorage.removeItem(K); } catch (e) {} };
const can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
// symbol: רק מהסמל · none: הטלפון לא תומך · ask · denied · off: כבוי כאן · on
export const state = () => CONFIG.mode !== 'live' ? 'demo' : isIos && !installed ? 'symbol' : !can ? 'none' : Notification.permission === 'denied' ? 'denied' : Notification.permission === 'default' ? 'ask' : get() === '0' ? 'off' : get() ? 'on' : 'ask';
const reg = () => Promise.race([navigator.serviceWorker.ready, new Promise((r, j) => setTimeout(() => j(new Error('האפליקציה עוד נטענת. כדאי לנסות שוב בעוד רגע')), 8000))]);
const raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function subscribe() {
  const r = await reg(); let s = await r.pushManager.getSubscription();
  if (!s) { let j; try { j = await (await fetch(`${CONFIG.url}/functions/v1/${CONFIG.table}-push`, { method: 'POST', headers: { apikey: CONFIG.key, 'Content-Type': 'application/json' }, body: '{"a":"key"}' })).json(); } catch (e) { throw new Error('אין חיבור לרשת'); } if (!j.pub) throw new Error('ההתראות עוד לא זמינות'); s = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw(j.pub) }); }
  const x = s.toJSON(); await api.manage('push_on', { endpoint: x.endpoint, p256dh: x.keys.p256dh.replace(/=+$/, ''), auth: x.keys.auth.replace(/=+$/, '') }); set(api.userId()); try { localStorage.setItem(K + '.had', '1'); } catch (e) {}
}
export async function on(hush) {   // חייב להתחיל ישר מהלחיצה, אחרת האייפון לא מציג את הבקשה
  const p = await Notification.requestPermission(); if (p !== 'granted') { if (!hush) toast(p === 'denied' ? 'ההתראות נחסמו בהגדרות האייפון' : 'לא הופעל'); return false; }
  await subscribe(); await api.manage('push_test', {}).catch(() => {}); if (!hush) toast('הופעל. התראת ניסיון בדרך'); return true;
}
export async function off() { try { const s = await (await reg()).pushManager.getSubscription(); if (s) { await api.manage('push_off', { endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe(); } } finally { set('0'); } }
export const test = () => api.manage('push_test', {});
// בכל פתיחה: הטלפון עדיין רשום, ורשום על מי שמחובר עכשיו
// אושר בהגדרות האייפון, אבל הטלפון עוד לא נרשם (get ריק): משלימים לבד, בלי לשאול שוב
export const given = () => state() === 'ask' && Notification.permission === 'granted';
// הופעלו פעם במכשיר הזה? מי שכיבה אחר כך, כאן או בהגדרות האייפון, בחר בזה: לא מקפיצים לו, רק כפתור בבית
export const had = () => { try { return !!(get() || localStorage.getItem(K + '.had')); } catch (e) { return false; } };
export const must = () => /ask|denied/.test(state()) && !given() && !had();
export async function keep() { if (state() === 'on' || given()) try { await subscribe(); } catch (e) { console.warn('push', e.message); } }
// הטלפון נותק מהחשבון: לא ממשיכים לקבל עליו כלום
export async function drop() { if (!can || !get()) return; try { const s = await (await reg()).pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch (e) {} set(null); }
// לחיצה על התראה: מהכתובת כשהאפליקציה היתה סגורה, או הודעה כשהיתה פתוחה
export let wanted = (location.hash.match(/^#o=([\w-]+)$/) || [])[1] || null; export const took = () => { const w = wanted; wanted = null; return w; };
export function onOpen(f) { if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && typeof e.data.open === 'string') { wanted = e.data.open; f(); } }); }
