// נגן הסרטונים של האייפון לא יודע לצרף אישור לבקשה. הקובץ הזה מצרף אותו בדרך, ומחזיר רק את החלק שהנגן ביקש.
// שייך רק לדף הניסיון. האישור נקרא מהמכשיר ולא מופיע בשום כתובת.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const pass = () => new Promise((res, rej) => { const o = indexedDB.open('havuyacht-photos', 1); o.onupgradeneeded = () => { o.result.createObjectStore('kv'); o.result.createObjectStore('q', { keyPath: 'cid' }); }; o.onerror = () => rej(o.error); o.onsuccess = () => { const d = o.result, r = d.transaction('kv').objectStore('kv').get('view'); r.onsuccess = () => { d.close(); res(r.result); }; r.onerror = () => { d.close(); rej(r.error); }; }; });
// האישור נגמר באמצע? מבקשים מהדף חדש ומחכים לו, והנגן לא מרגיש
const fresh = async () => { for (let i = 0; i < 40; i++) { const v = await pass(); if (v && v.until > Date.now()) return v; if (i % 10 === 0) (await self.clients.matchAll()).forEach(c => c.postMessage('pass')); await new Promise(r => setTimeout(r, 250)); } return null; };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), m = u.origin === location.origin && e.request.method === 'GET' && /\/media\/([\w-]+)$/.exec(u.pathname); if (!m) return;
  e.respondWith((async () => {
    const v = await fresh(); if (!v) return new Response('', { status: 401 });
    const size = +u.searchParams.get('s'), type = u.searchParams.get('m') || 'video/mp4', r = /^bytes=(\d*)-(\d*)$/.exec(e.request.headers.get('range') || '');
    let a = 0, z = size - 1; if (r) { if (r[1]) { a = +r[1]; if (r[2]) z = Math.min(z, +r[2]); } else if (r[2]) a = Math.max(0, size - +r[2]); if (a > z) return new Response('', { status: 416, headers: { 'Content-Range': 'bytes */' + size } }); }
    const g = await fetch(`https://www.googleapis.com/drive/v3/files/${m[1]}?alt=media`, { headers: { Authorization: 'Bearer ' + v.view, ...(r ? { Range: `bytes=${a}-${z}` } : {}) }, credentials: 'omit' });
    if (!g.ok || r && g.status !== 206 && (a || z !== size - 1)) return new Response('', { status: g.ok ? 502 : g.status });
    return new Response(g.body, { status: r ? 206 : 200, headers: { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': String(z - a + 1), 'Cache-Control': 'no-store', ...(r ? { 'Content-Range': `bytes ${a}-${z}/${size}` } : {}) } });
  })().catch(() => new Response('', { status: 503 })));
});
