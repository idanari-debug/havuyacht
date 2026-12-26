// פתיחה גם בלי קליטה. בכל העלאה מקדמים את המספר, אחרת הטלפון נשאר בגרסה הישנה.
// כאן נשמרים רק קבצי האפליקציה. נתונים נשמרים בנפרד, בתוך האפליקציה.
const V = 'havuyacht-v51';
const SHELL = ['./', 'manifest.webmanifest', 'css/theme.css', 'css/base.css', 'css/screens.css', 'css/gate.css', 'css/wide.css', 'css/launch.css', 'css/voice.css', 'css/helm.css', 'launch.json', 'js/launch.js', 'js/theme.js', 'js/app.js', 'js/gate.js', 'js/devices.js', 'js/members.js', 'js/push.js', 'js/model.js', 'js/boat.js', 'js/logo.js', 'js/intro.js', 'js/sound.js', 'js/tour.js', 'js/sample.js', 'js/travel.js', 'js/voice.js', 'js/helm.js', 'js/foam.js', 'js/people.js', 'js/sea.js', 'js/scenes.js', 'js/things.js', 'lib/gsap.js', 'js/news.js', 'js/player.js', 'js/music.js', 'js/spotify.js', 'js/resolve.js', 'js/ui.js', 'js/motion.js', 'js/config.js', 'js/error.js', 'js/api.js', 'js/api-demo.js', 'js/api-account.js', 'js/api-group.js', 'js/store.js', 'js/clean.js', 'js/album.js', 'js/drive.js', 'js/uploads.js', 'js/when.js', 'js/safe.js', 'js/db.js', 'js/crypto.js', 'js/passkey.js', 'js/update.js', 'icons/icon-180.png', 'icons/icon-192.png', 'fonts/assistant-hebrew-400-normal.woff2', 'fonts/assistant-latin-400-normal.woff2', 'fonts/assistant-hebrew-600-normal.woff2', 'fonts/assistant-latin-600-normal.woff2', 'fonts/assistant-hebrew-700-normal.woff2', 'fonts/assistant-latin-700-normal.woff2', 'fonts/assistant-hebrew-800-normal.woff2', 'fonts/assistant-latin-800-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
// מוחקים רק מטמון של האפליקציה הזאת. כל האפליקציות יושבות באותו אתר וחולקות את אותו אחסון
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('havuyacht-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// סרטון מהאלבום: הנגן של האייפון לא יודע לצרף אישור לבקשה. כאן הוא מצורף בדרך, ומוחזר רק החלק שהנגן ביקש. האישור נקרא מהמכשיר ולא מופיע בשום כתובת
const pass = () => new Promise((res, rej) => { const o = indexedDB.open('havuyacht-album'); o.onupgradeneeded = () => o.transaction.abort(); o.onerror = () => rej(o.error); o.onsuccess = () => { const d = o.result, r = d.transaction('kv').objectStore('kv').get('view'); r.onsuccess = () => { d.close(); res(r.result); }; r.onerror = () => { d.close(); rej(r.error); }; }; });
// האישור נגמר באמצע? מבקשים מהאפליקציה חדש ומחכים לו, והנגן לא מרגיש
const fresh = async () => { for (let i = 0; i < 40; i++) { const v = await pass(); if (v && v.until > Date.now()) return v; if (i % 10 === 0) (await self.clients.matchAll()).forEach(c => c.postMessage('pass')); await new Promise(r => setTimeout(r, 250)); } return null; };
async function film(q, id, u) {
  const v = await fresh(); if (!v) return new Response('', { status: 401 });
  const size = +u.searchParams.get('s'), m = u.searchParams.get('m') || '', type = /^video\/[\w.+-]+$/.test(m) ? m : 'video/mp4', r = /^bytes=(\d*)-(\d*)$/.exec(q.headers.get('range') || '');
  let a = 0, z = size - 1; if (r) { if (r[1]) { a = +r[1]; if (r[2]) z = Math.min(z, +r[2]); } else if (r[2]) a = Math.max(0, size - +r[2]); if (a > z) return new Response('', { status: 416, headers: { 'Content-Range': 'bytes */' + size } }); }
  const g = await fetch(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`, { headers: { Authorization: 'Bearer ' + v.view, ...(r ? { Range: `bytes=${a}-${z}` } : {}) }, credentials: 'omit' });
  if (!g.ok || r && g.status !== 206 && (a || z !== size - 1)) return new Response('', { status: g.ok ? 502 : g.status });
  return new Response(g.body, { status: r ? 206 : 200, headers: { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': String(z - a + 1), 'Cache-Control': 'no-store', ...(r ? { 'Content-Range': `bytes ${a}-${z}/${size}` } : {}) } });
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), f = u.origin === location.origin && e.request.method === 'GET' && u.href.startsWith(self.registration.scope) && /^media\/([\w-]+)$/.exec(u.pathname.slice(new URL(self.registration.scope).pathname.length)); if (f) return e.respondWith(film(e.request, f[1], u).catch(() => new Response('', { status: 503 })));
  const nav = e.request.mode === 'navigate' && !/(connected|lab)\.html$/.test(u.pathname);
  if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  const key = nav ? './' : u.origin + u.pathname;
  // רשת קודם, ואחרי ארבע שניות בלי תשובה עוברים לעותק שבמכשיר, כדי שקליטה גרועה לא תשאיר מסך ריק
  const net = fetch(nav ? u.href : e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(V).then(x => x.put(key, c))); } return r; });
  const kept = () => caches.open(V).then(c => c.match(key));
  e.respondWith(Promise.race([net, new Promise(r => setTimeout(r, 4000)).then(kept).then(r => r || net)]).catch(() => kept().then(r => r || Response.error())));
});
// התראות. כל הודעה חייבת להציג משהו, אחרת האייפון מבטל את ההרשאה
self.addEventListener('push', e => { let d = {}; try { d = e.data.json(); } catch (x) {} e.waitUntil(self.registration.showNotification(d.title || 'Havuyacht', { body: d.body || '', tag: d.tag, icon: 'icons/icon-192.png', lang: 'he', dir: 'rtl', data: { url: /^[\w-]{1,40}$/.test(d.url || '') ? d.url : 'home' } })); });
self.addEventListener('notificationclick', e => { e.notification.close(); const o = (e.notification.data || {}).url || 'home';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async l => { const c = l.find(x => x.url.startsWith(self.registration.scope) && !/(connected|lab)\.html/.test(x.url)); if (c) { try { await c.focus(); } catch (x) {} c.postMessage({ open: o }); } else await self.clients.openWindow('./?live#o=' + o); })); });
