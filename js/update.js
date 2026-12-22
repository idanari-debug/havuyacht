// עדכון גרסה: גרסה חדשה נכנסת בפתיחה הנוכחית, ולא "בפתיחה הבאה". לא מרעננים באמצע הקלדה או חלון פתוח.
// אחרי רענון של עדכון לא מריצים שוב את הפתיחה
const Q = 'havuyacht.quiet', quiet = () => { try { sessionStorage.setItem(Q, '1'); } catch (e) {} };
export const wasQuiet = () => { try { const q = sessionStorage.getItem(Q); sessionStorage.removeItem(Q); return !!q; } catch (e) { return false; } };
export function watchUpdates(isBusy) {
  if (!('serviceWorker' in navigator)) return;
  const had = !!navigator.serviceWorker.controller; let due = false, done = false;
  const go = () => { if (due && !done && !isBusy()) { done = true; quiet(); location.reload(); } };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && performance.now() > 25000) { due = true; go(); } });
  // גרסה שנכנסה ממש בפתיחה: הקבצים כבר הגיעו חדשים מהרשת (sw.js פונה קודם לרשת), ואין סיבה לרענן מול העיניים
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { r.update().catch(() => {}); document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(() => {});
  setInterval(go, 2000);
}
export async function version() { try { return (await caches.keys()).filter(k => k.startsWith('havuyacht-')).map(k => k.split('-v').pop()).sort((a, b) => b - a)[0] || ''; } catch (e) { return ''; } }
