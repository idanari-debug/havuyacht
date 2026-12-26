// הפיד: סרטון אחד בלבד בכל רגע, ושקט מוחלט ברגע שיוצאים ממנו.
// נבדק באייפון ב־22.12.2026: קול שנשאר דולק ממעבר למעבר עובד רק בנגן שלנו, כלומר בקובץ וידאו. לכן יש שני סוגים:
//   file       קובץ שהועלה. מתחיל לבד, עם קול, ונשאר עם קול בכל המעברים. מיועד לסרטונים שצילמנו בעצמנו
//   tiktok     קישור. זז לבד בלי קול (preview), ונגיעה אחת בכל מקום עליו נותנת קול. קוראים ל־p.tap() מתוך אירוע הלחיצה עצמו
//              אם האייפון חסם את הקול בכל זאת, המצב עובר ל־tap: השכבה שמעל הסרטון חייבת לתת לנגיעה לעבור אל הנגן שלהם (pointer-events: none)
//   instagram  קישור. הנגן שלהם מוצג, והלחיצה היא עליו ישירות. המסגרת גדולה מהמסך (igFill), כך שרק הסרטון נראה
//              אינסטגרם חוסמת חלק מהסרטונים מחוץ לאתר שלה (חשבון מוגבל בגיל, או הטמעה כבויה) ומציגה "ייתכן שהקישור פגום".
//              נבדק 25.12.2026: נגן תקין שולח LOADING ואז MOUNTED, וחסום שולח רק LOADING. חסום עובר ל־outside.
//              סרטון עם מוזיקה מוגנת נטען כתמונה, והנגיעה פותחת את אינסטגרם. אין על זה הודעה, ולכן מזהים כשיוצאים מיד אחרי הנגיעה (left)
//   outside    אי אפשר לנגן אצלנו. אין נגן בכלל, רק שער, הסבר וכפתור שפותח את המקור. התגובות עובדות כרגיל
// נגן שנכשל עובר לבד למצב error ומוסר. מציגים אז את אותו כרטיס של outside
//
// שימוש:
//   const p = createPlayer(gallery, { onState })     gallery = האלמנט שנגלל
//   כרטיס:  <div data-src="file|tiktok|instagram|youtube" data-vid="כתובת הקובץ או מזהה"><!-- תמונת שער --></div>
//   data-on נמצא על הכרטיס הנוכחי, data-live כשהסרטון באמת מתנגן ואפשר להסתיר את השער
//   busy: טיקטוק סירבה זמנית (2005). קורה כשהיא לא יודעת מאיזה אתר נפתח הנגן, ולכן לכל מסגרת יש referrerPolicy משלה. להציג "טיקטוק עמוסה, נגיעה לניסיון נוסף". זה זמני, לא לסמן את הסרטון כלא מתנגן
//   טיקטוק מנגנת פעם אחת (loop=0) ומודיעה כשנגמר (onStateChange 0). app.js עובר לסרטון הבא, או מנגן שוב. בלולאה שלהם אין הודעת סוף
//   data-ready כשהנגן נטען. באינסטגרם מציגים את הנגן רק אז, כדי שלא יהבהב
//   מצבים: idle, loading, cover (מחכה לנגיעה), preview (זז בלי קול, להציג "נגיעה לקול"), tap (לחיצה על הנגן עצמו), playing, paused, error, outside
//   p.tap() נגיעה בסרטון: מפעילה או עוצרת · p.refresh() אחרי שנוספו כרטיסים · p.stop() ו־p.resume() · p.sound(false) · p.destroy()
//   p.playing() מחזיר true כשיש נגן: לא לבנות את המסך מחדש באותו רגע
// תמונה אמיתית לרשת: הנגן עצמו, עצור ומוקטן. fit ממקם אותו כך שרק הסרטון נראה בריבוע
// סרטוני אינסטגרם שנחסמו. נשמר עד סגירת האפליקציה, כדי לא לטעון שוב נגן שלא יעבוד
export const barred = new Set();
const IG = 'https://www.instagram.com', igSay = e => { if (e.origin !== IG) return ''; let m = e.data; if (typeof m === 'string') { try { m = JSON.parse(m); } catch (x) { return ''; } } return m && typeof m.type === 'string' ? m.type : ''; };
// לפני שמוסיפים: true מתנגן או לפחות נטען, false חסום, null אי אפשר לדעת (אין קליטה)
export const probe = (id, ms = 7000) => new Promise(done => {
  const f = document.createElement('iframe'); let said = false, t = 0; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;left:0;top:0;width:360px;height:640px;opacity:0;pointer-events:none;z-index:-1;border:0';
  const end = v => { clearTimeout(t); removeEventListener('message', on); f.remove(); if (v === false) barred.add(id); done(v); };
  const on = e => { if (e.source !== f.contentWindow) return; const k = igSay(e); if (k === 'LOADING') said = true; if (k === 'MOUNTED') end(true); };
  addEventListener('message', on); f.onload = () => { clearTimeout(t); t = setTimeout(() => end(said ? false : null), 1800); }; t = setTimeout(() => end(null), ms); f.src = FRAME.instagram(id); document.body.append(f);
});
// ברשת: התמונה מאינסטגרם נחשפת רק כשהיא באמת נטענה. חסום נשאר עם הציור שלנו
const said = new WeakSet(), stillOf = w => [...document.querySelectorAll('iframe.still[data-f=instagram]')].find(f => f.contentWindow === w);
addEventListener('message', e => { const k = igSay(e); if (k !== 'LOADING' && k !== 'MOUNTED') return; const f = stillOf(e.source); if (!f) return; if (k === 'LOADING') said.add(f); else f.setAttribute('data-ok', ''); });
document.addEventListener('load', e => { const f = e.target; if (f.matches && f.matches('iframe.still[data-f=instagram]')) setTimeout(() => { if (!said.has(f)) f.setAttribute('data-ok', ''); else if (!f.hasAttribute('data-ok') && f.isConnected) { const m = /reel\/([^/]+)\/embed/.exec(f.src); if (m) { barred.add(decodeURIComponent(m[1])); f.dispatchEvent(new CustomEvent('igbar', { bubbles: true })); } } }, 1800); }, true);
// הנגן שלהם: פס של 54 נקודות, ומתחתיו אזור סרטון ביחס 4:5, ובתוכו הסרטון לגובה. מגדילים עד שהסרטון ממלא את המסך והשאר יוצא ממנו. פוסט (p) יכול להיות רחב, ולכן לא נחתך
export const igFill = (el, f) => { const w = el.clientWidth, h = el.clientHeight, W = Math.round(el.hasAttribute('data-post') ? w : Math.max(h * .82, w * 1.43)), H = W * 1.25; Object.assign(f.style, { inset: 'auto', width: W + 'px', height: Math.round(H + 420) + 'px', left: Math.round((w - W) / 2) + 'px', top: Math.round((h - H) / 2 - 54) + 'px' }); };
export const STILL = {
  tiktok: id => `https://www.tiktok.com/player/v1/${encodeURIComponent(id)}?autoplay=0&controls=0&play_button=0&progress_bar=0&volume_control=0&music_info=0&description=0&rel=0`,
  instagram: id => `https://www.instagram.com/reel/${encodeURIComponent(id)}/embed/`
};
export const still = (src, id) => STILL[src] ? `<iframe class="still" data-f="${src}" src="${STILL[src](id)}" loading="lazy" tabindex="-1" title="" aria-hidden="true" referrerpolicy="strict-origin-when-cross-origin"></iframe>` : '';
export function fit(root) { root.querySelectorAll('iframe.still').forEach(f => { const b = f.parentElement, w = b.clientWidth, h = b.clientHeight, ig = f.dataset.f === 'instagram', W = ig ? 360 : 325, H = ig ? 640 : 578, k = ig ? Math.max(h / 450, w / 253) * 1.02 : Math.max(w / W, h / H) * 1.28;
  Object.assign(f.style, { position: 'absolute', inset: 'auto', border: 0, width: W + 'px', height: H + 'px', left: (w - W * k) / 2 + 'px', top: ig ? (h - 450 * k) / 2 - 54 * k + 'px' : (h - H * k) / 2 + 'px', transformOrigin: '0 0', transform: `scale(${k})`, pointerEvents: 'none' }); }); }
export const FRAME = {
  tiktok: id => `https://www.tiktok.com/player/v1/${encodeURIComponent(id)}?autoplay=1&muted=1&rel=0&loop=0&fullscreen_button=0&native_context_menu=0`,
  instagram: id => `https://www.instagram.com/reel/${encodeURIComponent(id)}/embed/`,
  youtube: id => `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&mute=1&playsinline=1&rel=0&enablejsapi=1`
};
// הנגן של טיקטוק לא יכול לפתוח חלון או להוציא מהאפליקציה. רק הקישור שלנו יוצא. נגן שלא עלה כך תוך חמש שניות נטען בלי ההגבלה
const CAGE = 'allow-scripts allow-same-origin allow-presentation';
const FIRST = { file: 'loading', tiktok: 'loading', youtube: 'cover', instagram: 'loading', outside: 'outside' };
// נגן אחד לכל חיי האפליקציה. האייפון מרשה קול לנגן שכבר הופעל בלחיצה, ולכן לא יוצרים חדש בכל סרטון
const V = document.createElement('video'); V.playsInline = true; V.setAttribute('playsinline', ''); V.loop = true; V.preload = 'auto';
let primed = false; const prime = () => { if (primed) return; primed = true; if (!V.src) { const q = V.play(); q && q.catch(() => {}); } }; document.addEventListener('click', prime, true);
export function createPlayer(root, { onState = () => {}, frame = FRAME, settle = 180 } = {}) {
  const seen = new Map(); let cur = null, box = null, held = false, dead = false, sound = true, live = false, timer = 0, wait = 0, slow = 0, state = 'idle', last = 0, hush = false, denied = 0, nos = 0, spoke = false, touched = 0;
  const set = s => { if (cur) cur.toggleAttribute('data-live', s === 'playing' || s === 'preview' || (s === 'tap' && live)); if (s !== state) { state = s; onState({ state, el: cur, sound }); } };
  const tell = type => { const f = box; if (!f || !f.contentWindow) return; const s = cur.dataset.src;
    if (s === 'tiktok') f.contentWindow.postMessage({ type, value: undefined, 'x-tiktok-player': true }, '*');
    if (s === 'youtube') f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: { play: 'playVideo', pause: 'pauseVideo', mute: 'mute', unMute: 'unMute' }[type], args: [] }), '*'); };
  function off() {
    clearTimeout(timer); clearTimeout(slow); clearTimeout(wait); wait = 0; last = 0; hush = false; nos = 0; spoke = false; touched = 0; if (box) { if (box.tagName === 'VIDEO') { V.pause(); V.onplaying = V.onpause = V.onerror = null; } else { tell('pause'); box.src = 'about:blank'; } box.remove(); box = null; }
    if (cur) { cur.removeAttribute('data-on'); cur.removeAttribute('data-live'); cur.removeAttribute('data-ready'); } cur = null; live = false; set('idle');
  }
  function on(el) {
    if (cur === el) return; off(); cur = el; el.setAttribute('data-on', ''); const { vid } = el.dataset, src = el.dataset.src === 'instagram' && barred.has(vid) ? 'outside' : el.dataset.src;
    if (src === 'file') { box = V; el.append(V); V.muted = !sound; V.src = vid; V.onplaying = () => set('playing'); V.onpause = () => { if (cur === el) set('paused'); }; V.onerror = fail; run(); }
    else if (src !== 'outside') { box = document.createElement('iframe'); box.allow = 'autoplay; fullscreen; encrypted-media'; box.allowFullscreen = true; box.referrerPolicy = 'strict-origin-when-cross-origin'; box.title = 'סרטון'; const f = box; if (src === 'tiktok') f.setAttribute('sandbox', CAGE); f.onload = () => { if (box !== f || src === 'tiktok') return; if (src !== 'instagram') return el.setAttribute('data-ready', ''); clearTimeout(slow); slow = setTimeout(() => { if (box !== f || el.hasAttribute('data-ready')) return; if (spoke) { barred.add(vid); bar(); } else shown(); }, 1800); }; if (src === 'instagram') { igFill(el, f); slow = setTimeout(() => { if (box === f) shown(); }, 9000); } f.src = frame[src](vid); el.append(f); }
    set(FIRST[src]); if (src === 'tiktok') { const f = box; slow = setTimeout(() => { if (box !== f) return; if (!el.hasAttribute('data-ready') && f.hasAttribute('sandbox')) { f.removeAttribute('sandbox'); f.src = frame.tiktok(vid); } slow = setTimeout(() => { if (cur === el && !live && state === 'loading') set('cover'); }, 4000); }, 5000); }
  }
  const shown = () => { clearTimeout(slow); if (!cur) return; cur.setAttribute('data-ready', ''); set('tap'); }, bar = () => { const el = cur; off(); cur = el; el.setAttribute('data-on', ''); set('outside'); };
  const fail = () => { const el = cur; if (!el) return; off(); cur = el; el.setAttribute('data-on', ''); set('error'); };
  // אם האייפון בכל זאת חוסם קול, מנגנים מושתק ומחכים לנגיעה, ולא נתקעים על מסך שחור
  const run = () => { const el = cur; V.play().catch(e => { if (cur !== el || box !== V || e.name === 'AbortError') return; if (e.name === 'NotSupportedError') return fail(); const wait = () => { if (cur === el && box === V) set('cover'); }; V.muted = true; V.play().then(wait, wait); }); };
  // הנבחר הוא הכרטיס שהכי קרוב למרכז, ורק אם רוב הסרטון נראה
  const pick = () => { if (dead || held || document.hidden) return off(); const r = root.getBoundingClientRect(), mid = r.top + r.height / 2; let best = null, d = 1e9; for (const [el, v] of seen) { if (!el.isConnected) { io.unobserve(el); seen.delete(el); continue; } if (v < .55) continue; const b = el.getBoundingClientRect(), x = Math.abs(b.top + b.height / 2 - mid); if (x < d) { d = x; best = el; } } if (best) on(best); else off(); };
  const io = new IntersectionObserver(es => { es.forEach(e => { seen.set(e.target, e.intersectionRatio); if (e.target === cur && e.intersectionRatio < .5) off(); }); clearTimeout(timer); timer = setTimeout(pick, settle); }, { root, threshold: [0, .25, .5, .55, .75, 1] });
  const msg = e => { if (!box || e.source !== box.contentWindow) return; if (cur.dataset.src === 'instagram') { const k = igSay(e); if (k === 'LOADING') spoke = true; if (k === 'MOUNTED') shown(); return; } let m = e.data; if (typeof m === 'string') { try { m = JSON.parse(m); } catch (x) { return; } } if (!m || !m['x-tiktok-player']) return;
    if (cur.dataset.src !== 'tiktok') return; const v = m.value; if (m.type === 'onStateChange') last = v; if (m.type === 'onMute') hush = v === true && live;
    if (m.type === 'onPlayerReady') cur.setAttribute('data-ready', '');
    // לא שולחים play בלי נגיעה: הנגן מתחיל לבד מהכתובת
    if (m.type === 'onStateChange' && v === 1) { if (!live) set('preview'); else if (state === 'tap' && (hush || Date.now() - denied < 700)) again(); else if (!wait) set('playing'); }
    else if (m.type === 'onStateChange' && v === 2) { if (!live) set('cover'); else if (wait) refused(); else if (state !== 'tap') set('paused'); }
    else if (m.type === 'onMute' && v !== true && live && (wait || state === 'tap')) { calm(); set('playing'); }
    else if (m.type === 'onPlayerError') { if (v && v.errorCode === 2005) { calm(); live = false; set('busy'); cur.removeAttribute('data-ready'); } else if (!v || v.errorCode !== 3002) fail(); else if (state !== 'playing') { if (live) refused(); else set('cover'); } } };
  // לא הגיע אישור לקול, אבל הסרטון ממשיך לזוז: הקול נדלק. האייפון עוצר סרטון שחסם לו את הקול, ולא נותן לו להמשיך
  const doubt = () => { calm(); if (!box) return; if (last === 1 && !hush) set('playing'); else refused(); };
  // במצב tap הנגיעה עוברת לטיקטוק פעם אחת בלבד. ברגע שהגיעה, השכבה שלנו חוזרת. אחרת הנגיעה הבאה פותחת את טיקטוק
  const shut = setInterval(() => { if (box && !touched && cur.dataset.src === 'instagram' && document.activeElement === box) touched = Date.now(); if (state === 'tap' && box && cur.dataset.src === 'tiktok' && document.activeElement === box) { box.blur(); set('playing'); } }, 250);
  const calm = () => { clearTimeout(wait); wait = 0; }, refused = () => { calm(); denied = Date.now(); nos++; if (!box) return; if (last === 1) again(); else set('tap'); };
  // סרטון שרץ בלי קול: לעולם לא מעבירים את הנגיעה לטיקטוק, כי נגיעה בסרטון שרץ פותחת אצלם את האפליקציה. מנסים שוב, ואם גם זה נחסם עוצרים אותו, ואז הנגיעה בנגן שלהם היא "ניגון"
  const again = () => { if (nos < 2) { live = false; set('preview'); } else { tell('pause'); set('tap'); } };
  // יצאו מהאפליקציה מיד אחרי הנגיעה הראשונה: הסרטון לא התנגן אלא נפתח באינסטגרם
  const vis = () => { if (document.hidden) { if (box && cur.dataset.src === 'instagram' && state === 'tap' && document.activeElement === box && (!touched || Date.now() - touched < 2500)) { const el = cur; off(); onState({ state: 'left', el, sound }); } else off(); } else { clearTimeout(timer); timer = setTimeout(pick, settle); } };
  addEventListener('message', msg); document.addEventListener('visibilitychange', vis); addEventListener('pagehide', off);
  const gone = new MutationObserver(() => { if (!root.isConnected) api.destroy(); else if (cur && !cur.isConnected) off(); }); gone.observe(document.documentElement, { childList: true, subtree: true });
  const api = {
    refresh() { root.querySelectorAll('[data-src][data-vid]').forEach(el => { if (!seen.has(el)) { seen.set(el, 0); io.observe(el); } }); },
    stop() { held = true; off(); }, resume() { held = false; pick(); }, playing: () => !!box, current: () => cur,
    tap() { if (!box) return; const s = cur.dataset.src; if (s === 'instagram') return; if (state === 'busy') { const el = cur; off(); on(el); return; }
      if (box === V) { if (V.muted && sound) { V.muted = false; V.play().then(() => set('playing')).catch(() => {}); } else if (V.paused) run(); else V.pause(); return; }
      if (!live) { if (s === 'tiktok' && state === 'loading') return; live = true; tell(sound ? 'unMute' : 'mute'); tell('play'); if (s === 'tiktok' && sound) { set('loading'); hush = false; wait = setTimeout(doubt, 1500); } else set('playing'); } else tell(state === 'playing' ? 'pause' : 'play'); },
    sound(v) { sound = v; if (box === V) V.muted = !v; else if (box && live) tell(v ? 'unMute' : 'mute'); onState({ state, el: cur, sound }); },
    destroy() { if (dead) return; dead = true; clearInterval(shut); off(); io.disconnect(); gone.disconnect(); removeEventListener('message', msg); document.removeEventListener('visibilitychange', vis); removeEventListener('pagehide', off); }
  };
  api.refresh(); return api;
}
