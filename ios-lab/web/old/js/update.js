// עדכון גרסה: גרסה חדשה נכנסת בפתיחה הנוכחית, ולא "בפתיחה הבאה". לא מרעננים באמצע הקלדה או חלון פתוח.
export function watchUpdates(isBusy) {
  if (!('serviceWorker' in navigator)) return;
  const had = !!navigator.serviceWorker.controller; let due = false, done = false;
  const go = () => { if (due && !done && !isBusy()) { done = true; location.reload(); } };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { due = true; go(); } });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(() => {});
  setInterval(go, 2000);
}
export async function version() { try { return (await caches.keys()).filter(k => k.startsWith('havuyacht-')).map(k => k.split('-v').pop()).sort((a, b) => b - a)[0] || ''; } catch (e) { return ''; } }
