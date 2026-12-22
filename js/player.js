// ניגון בפיד: סרטון אחד בלבד בכל רגע. מה שבמרכז המסך מתנגן, וכל השאר לא קיימים כנגנים בכלל.
// למה מסירים את הנגן ולא רק עוצרים: לאינסטגרם אין פקודת עצירה מבחוץ. נגן שהוסר לא יכול להמשיך להשמיע קול, בשום מצב.
//
// שימוש:
//   const p = createPlayer(gallery, { onState })     gallery = האלמנט שנגלל
//   כרטיס:  <div data-src="tiktok|instagram|youtube|file" data-vid="מזהה או כתובת קובץ"><!-- תמונת רקע --></div>
//   p.refresh() אחרי שנוספו כרטיסים · p.stop() במעבר מסך או בפתיחת חלון · p.resume() בחזרה · p.sound(true) · p.destroy()
//   p.playing() מחזיר true בזמן ניגון: לא לבנות את המסך מחדש באותו רגע, אחרת הסרטון מתחיל מהתחלה
export const FRAME = {
  tiktok: id => `https://www.tiktok.com/player/v1/${encodeURIComponent(id)}?autoplay=1&muted=1&rel=0&loop=1&fullscreen_button=0&native_context_menu=0`,
  instagram: id => `https://www.instagram.com/reel/${encodeURIComponent(id)}/embed/`,
  youtube: id => `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&mute=1&playsinline=1&rel=0&enablejsapi=1`
};
export const AUTO = { tiktok: true, youtube: true, file: true, instagram: false };   // אינסטגרם דורש לחיצה על הסרטון עצמו
export function createPlayer(root, { onState = () => {}, frame = FRAME, settle = 180 } = {}) {
  const seen = new Map(); let cur = null, box = null, held = false, dead = false, sound = false, timer = 0, state = 'idle';
  const set = s => { if (s !== state) { state = s; onState({ state, el: cur, sound }); } };
  const tell = type => { const f = box; if (!f || !f.contentWindow) return; const s = cur.dataset.src;
    if (s === 'tiktok') f.contentWindow.postMessage({ type, value: undefined, 'x-tiktok-player': true }, '*');
    if (s === 'youtube') f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: { play: 'playVideo', pause: 'pauseVideo', mute: 'mute', unMute: 'unMute' }[type], args: [] }), '*'); };
  function off() {
    clearTimeout(timer); if (box) { if (box.tagName === 'VIDEO') { box.pause(); box.removeAttribute('src'); box.load(); } else { tell('pause'); box.src = 'about:blank'; } box.remove(); box = null; }
    if (cur) cur.removeAttribute('data-on'); cur = null; set('idle');
  }
  function on(el) {
    if (cur === el) return; off(); cur = el; el.setAttribute('data-on', ''); const { src, vid } = el.dataset;
    if (src === 'file') { box = document.createElement('video'); box.playsInline = true; box.setAttribute('playsinline', ''); box.loop = true; box.muted = !sound; box.src = vid; box.onplaying = () => set('playing'); box.onclick = () => box.paused ? box.play() : box.pause(); el.append(box); box.play().catch(() => { box && (box.muted = true, box.play().catch(() => set('tap'))); }); }
    else { box = document.createElement('iframe'); box.allow = 'autoplay; fullscreen; encrypted-media'; box.allowFullscreen = true; box.title = 'סרטון'; box.src = frame[src](vid); el.append(box); }
    set(AUTO[src] ? 'loading' : 'tap');
  }
  // הנבחר הוא הכרטיס שהכי קרוב למרכז, ורק אם רוב הסרטון נראה
  const pick = () => { if (dead || held || document.hidden) return off(); const r = root.getBoundingClientRect(), mid = r.top + r.height / 2; let best = null, d = 1e9; for (const [el, v] of seen) { if (!el.isConnected) { io.unobserve(el); seen.delete(el); continue; } if (v < .55) continue; const b = el.getBoundingClientRect(), x = Math.abs(b.top + b.height / 2 - mid); if (x < d) { d = x; best = el; } } if (best) on(best); else off(); };
  const io = new IntersectionObserver(es => { es.forEach(e => { seen.set(e.target, e.intersectionRatio); if (e.target === cur && e.intersectionRatio < .5) off(); }); clearTimeout(timer); timer = setTimeout(pick, settle); }, { root, threshold: [0, .25, .5, .55, .75, 1] });
  const msg = e => { if (!box || e.source !== box.contentWindow) return; let m = e.data; if (typeof m === 'string') { try { m = JSON.parse(m); } catch (x) { return; } } if (!m || !m['x-tiktok-player']) return;
    if (m.type === 'onPlayerReady') { tell('play'); if (sound) tell('unMute'); } else if (m.type === 'onStateChange') set({ 1: 'playing', 2: 'paused' }[m.value] || state); else if (m.type === 'onPlayerError') set(m.value && m.value.errorCode === 3002 ? 'tap' : 'error'); };
  const vis = () => { if (document.hidden) off(); else { clearTimeout(timer); timer = setTimeout(pick, settle); } };
  addEventListener('message', msg); document.addEventListener('visibilitychange', vis); addEventListener('pagehide', off);
  const gone = new MutationObserver(() => { if (!root.isConnected) api.destroy(); else if (cur && !cur.isConnected) off(); }); gone.observe(document.documentElement, { childList: true, subtree: true });
  const api = {
    refresh() { root.querySelectorAll('[data-src][data-vid]').forEach(el => { if (!seen.has(el)) { seen.set(el, 0); io.observe(el); } }); },
    stop() { held = true; off(); }, resume() { held = false; pick(); }, playing: () => !!box, current: () => cur,
    sound(v) { sound = v; if (box && box.tagName === 'VIDEO') box.muted = !v; else if (box) tell(v ? 'unMute' : 'mute'); onState({ state, el: cur, sound }); },
    destroy() { if (dead) return; dead = true; off(); io.disconnect(); gone.disconnect(); removeEventListener('message', msg); document.removeEventListener('visibilitychange', vis); removeEventListener('pagehide', off); }
  };
  api.refresh(); return api;
}
