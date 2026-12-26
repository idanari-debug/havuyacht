// הדמויות מדברות דרך החפץ: ליד מי שהוסיף או לקח משהו צף הציור שלו, ובכל רגע אחד נפתח למשפט. ורוח הרפאים ששטה סביב היאכטה.
// הסירה היא עוד דרך לראות מה חדש, לא הניהול (דנדול, 25.12.2026): כל מה שדורש טיפול נמצא ברשימה שמתחת, תמיד. לכן אין כאן סימון של "מחכה לך".
// הסדר: עד חמישה ציורים, אחד לאדם, ועוד אחד שלי, והם נשארים. כמה דברים מהשבוע? הציור מתחלף ביניהם, בלי מספרים (דנדול, 26.12.2026). מה שחדש נפתח לבד למשפט, אחד בכל פעם (לא שלי), ואחר כך המשפטים של כולם ממשיכים בסבב (round). נגיעה בציור או במשפט מובילה אל הדבר עצמו (speak, show ב־js/app.js).
import { calm, hold, hop } from './motion.js';
import { esc } from './ui.js';
const SHOW = 4600, GAP = 1300, MAX = 5;
const seat = (box, k) => [...box.querySelectorAll('.prs')].find(e => e.dataset.k === k);
// ---------- רוח רפאים ----------
// מסלול אליפטי סביב הסירה, נטוי כמוה. עובר מתחת לגלגל ולמזרן, ולא מעל אף אחד
export function orbit(box) {
  const l = [...box.querySelectorAll('.gst')]; if (!l.length) return; const hull = box.querySelector('.hull'), hb = hull.getBoundingClientRect(), W = hull.clientWidth || hb.width, H = hull.clientHeight || hb.height, s = Math.min(W / 390, H / 580), ox = (W - 390 * s) / 2, oy = (H - 580 * s) / 2, c = .9877, n = .1564, key = [W, H, calm(), l.length].join(), N = 72, MS = 78000;
  const spot = t => { const a = Math.cos(t) * 150, b = Math.sin(t) * 214, x = ox + (192 + a * c + b * n) * s, y = oy + (290 - a * n + b * c) * s; return `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
  l.forEach((e, i) => { if (e._k === key) return; e._k = key; e.querySelectorAll(':scope>svg').forEach(f => { f.style.width = 68 * .6 * s + 'px'; f.style.height = 132 * .6 * s + 'px'; f.style.margin = `${-40 * .6 * s}px 0 0 ${-34 * .6 * s}px`; }); const t0 = Math.PI + i * Math.PI * 2 / l.length, was = e._o && e._o.currentTime; if (e._o) e._o.cancel(); e.style.transform = spot(t0); if (calm()) { e._o = null; return; } e._o = e.animate(Array.from({ length: N + 1 }, (_, j) => ({ transform: spot(t0 + j / N * Math.PI * 2) })), { duration: MS, iterations: Infinity }); if (was) e._o.currentTime = was; });
}
// רגע ההצטרפות: הצבע חוזר, והיא עולה מהמים אל המקום שלה על הסיפון. before נקרא לפני שהסיפון מתעדכן, ומה שהוא מחזיר אחרי
export function before(box, ids) { return ids.map(k => { const g = seat(box, k), s = g && g.closest('.gst'), v = s && s.querySelector('svg'); if (!v || calm()) return null; const r = v.getBoundingClientRect(), c = v.cloneNode(true); return { k, r, c }; }).filter(Boolean); }
export async function rise(box, l, note) {
  for (const { k, r, c } of l) {
    const g = seat(box, k), f = g && g.querySelector('.fg'); if (!f) continue; const h = g.querySelector('.hd').getBoundingClientRect(), k1 = h.width / 40 / (r.width / 68), hx = r.left + r.width / 2, hy = r.top + r.height * .3; hold(1); g.style.opacity = 0;
    c.removeAttribute('style'); Object.assign(c.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', zIndex: 3, pointerEvents: 'none', transformOrigin: '50% 30%', overflow: 'visible' }); document.body.append(c); note();
    try { await c.animate([{ opacity: 1, transform: 'none' }, { opacity: 1, transform: 'scale(1.7)', offset: .5, easing: 'cubic-bezier(.5,0,.2,1)' }, { opacity: 1, transform: `translate(${h.left + h.width / 2 - hx}px,${h.top + h.height / 2 - hy}px) scale(${Math.min(1.3, k1 || 1)})` }], { duration: 1700, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }).finished; } catch (e) {}
    c.remove(); g.style.opacity = ''; hop(g); hold(-1);
  }
}
// ---------- החפץ מדבר ----------
// המקום הטוב ביותר לציור או למשפט: קרוב לראש, ולא על אף אחד. ראש של מישהו אחר יקר מאוד, גוף פחות, הלוגו וההגדרות אסורים
function place(hero, g, w, h, extra = []) {
  const H = hero.getBoundingClientRect(), rel = e => { const r = e.getBoundingClientRect(); return [r.left - H.left, r.top - H.top, r.right - H.left, r.bottom - H.top]; }, mine = rel(g.querySelector('.hd')), cx = (mine[0] + mine[2]) / 2, cy = (mine[1] + mine[3]) / 2, R = (mine[2] - mine[0]) / 2;
  const bad = [...extra.map(r => [r, 14])]; for (const p of hero.querySelectorAll('#boat .prs')) { bad.push([rel(p.querySelector('.hd')), 26]); bad.push([rel(p.querySelector('.fg')), p === g ? 1 : 2.5]); } for (const q of ['.cnt', '#gear', '.hb']) { const e = hero.querySelector(q); if (e && e.offsetWidth) bad.push([rel(e), 400]); }
  const sh = hero.parentElement.querySelector('.sheetish'), st = sh ? sh.getBoundingClientRect().top - H.top : 0, foot = (st > H.height * .5 ? Math.min(H.height, st) : H.height) - 6;   // במסך רחב הרשימה לצד הסירה ולא מתחתיה
  let best = null;
  for (let y = 8; y + h <= foot; y += 6) for (let x = 8; x + w <= H.width - 8; x += 6) {
    const dx = Math.max(x - mine[2], 0, mine[0] - x - w), dy = Math.max(y - mine[3], 0, mine[1] - y - h), d = Math.hypot(dx, dy); if (d < 4 || d > 120) continue;
    let c = d * 15 + d * d * .3 + Math.abs(x + w / 2 - cx) * .6 + (y > cy ? 25 : 0); for (const [r, k] of bad) { const a = Math.min(x + w, r[2]) - Math.max(x, r[0]), b = Math.min(y + h, r[3]) - Math.max(y, r[1]); if (a > 0 && b > 0) c += 60 + a * b * k / 10; if (best && c >= best.c) break; } if (!best || c < best.c) best = { x, y, c };
  }
  const b = best || { c: 1e6, x: Math.max(8, Math.min(H.width - w - 8, cx - w / 2)), y: Math.max(8, cy - R - h - 8) }, nx = Math.max(b.x + 12, Math.min(b.x + w - 12, cx)), ny = Math.max(b.y + 6, Math.min(b.y + h - 6, cy)), l = Math.hypot(nx - cx, ny - cy) || 1; return { ...b, w, h, cx, cy, R, ux: (nx - cx) / l, uy: (ny - cy) / l, l };
}
const box4 = p => [p.x, p.y, p.x + p.w, p.y + p.h];
// x: can() האם הרגע מתאים · items() כל מה שאפשר להגיד, מהחדש לישן: { id, by, at, t, a, k, art, pin } · name(id) · get, set זיכרון קטן במכשיר
export function voices(x) {
  let q = [], known = null, el = null, until = 0, next = 0, online = null, demo = 0, sig = '', turn = 0, rest = 0, idle = Date.now() + 9000; const said = {}, icons = new Map();
  const hero = () => document.querySelector('#hero'), drift = go => document.querySelectorAll('.gst').forEach(e => e._o && (go ? e._o.play() : e._o.pause()));   // רוח הרפאים נעצרת רק כשהיא מדברת
  const out = (e, ms) => { if (calm()) return e.remove(); e.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.5)' }], { duration: ms, fill: 'forwards', easing: 'ease-in' }).onfinish = () => e.remove(); setTimeout(() => e.remove(), ms + 400); };
  const shut = fast => { if (!el) return; const e = el; el = null; if (e._g) drift(1); const i = icons.get(e._by); if (i) i.classList.remove('off'); fast || calm() ? e.remove() : out(e, 200); };
  const clear = fast => { shut(fast); icons.forEach(e => fast ? e.remove() : out(e, 320)); icons.clear(); sig = ''; };
  // שתיים או שלוש נקודות בין הראש למשפט, במרווח שווה
  const tail = (p, e, n) => { const g0 = p.l - p.R, m = Math.min(n, Math.max(1, Math.floor(g0 / 7))); let h = ''; for (let i = 0; i < m; i++) { const s = n > 1 ? 6 + i * 3 : 5, f = p.R + g0 * (i + .6) / (m + .2); h += `<i style="left:${(p.cx + p.ux * f - p.x - s / 2).toFixed(1)}px;top:${(p.cy + p.uy * f - p.y - s / 2).toFixed(1)}px;width:${s}px;height:${s}px"></i>`; } e.insertAdjacentHTML('beforeend', h); };
  // הציור הסגור. אצל רוח רפאים הוא צמוד אליה וזז איתה
  // כמה דברים מאותו אדם: הציור מתחלף, כל אחד בזמן שלו כדי שלא יזוזו כולם יחד. was: מה שהוצג רגע לפני, למי שהאצבע כבר הייתה בדרך
  const TURN = 3400, turnOver = () => { const t = Date.now(); if (document.hidden) return; let k = 0; for (const e of icons.values()) { k++; if (e._l.length < 2 || e.classList.contains('off')) { e._at = t + TURN + k * 500; continue; } if (!e._at) e._at = t + TURN + k * 500; if (t < e._at) continue; e._at = t + TURN; e._was = e._m; e._sw = t; e._m = e._l[(e._l.indexOf(e._m) + 1) % e._l.length]; const s = e.querySelector('span'), put = () => { s.innerHTML = e._m.art; e.setAttribute('aria-label', e._m.t); }; if (calm()) { put(); continue; } s.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.4) rotate(-25deg)', opacity: 0 }], { duration: 150, easing: 'ease-in' }).finished.then(() => { put(); s.animate([{ transform: 'scale(.4) rotate(25deg)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' }); }, () => {}); } };
  const icon = (m, i) => {
    const h = hero(), g = h && seat(h, m.by); if (!g || icons.has(m.by)) return; const gst = g.closest('.gst'), e = document.createElement('button'); e.className = 'obj'; e.dataset.a = 'speak'; e.dataset.k = m.by; e.setAttribute('aria-label', m.t); e.innerHTML = `<span>${m.art}</span>`; e._l = m.l; e._top = m.id;
    if (gst) { e.classList.add('g'); gst.append(e); } else { h.append(e); const p = place(h, g, 34, 34, [...icons.values()].filter(o => o._p).map(o => box4(o._p))); e._p = p; e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; tail(p, e, 1); }
    e._m = m.l[0]; icons.set(m.by, e); if (!calm()) e.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.18)', offset: .6 }, { transform: 'none' }], { duration: 420, delay: i * 130, fill: 'backwards', easing: 'cubic-bezier(.22,1,.36,1)' });
  };
  const say = m => {
    const h = hero(), g = h && seat(h, m.by); if (!g) return false; shut(1); const gst = g.closest('.gst'); if (gst) drift(0);
    const e = document.createElement('button'); e.className = 'bub' + (m.art ? '' : ' own'); e.dataset.a = m.a; e.dataset.k = m.k; e.innerHTML = `${m.art ? `<span class="va">${m.art}</span>` : ''}<span class="vt"><small>${esc(m.who)}</small><b dir="${/[א-ת₪]/.test(m.t) ? 'rtl' : 'ltr'}">${esc(m.t)}</b></span>`; h.append(e);
    let p = null; for (const mw of [230, 184, 152]) { e.style.maxWidth = mw + 'px'; const c = place(h, g, e.offsetWidth, e.offsetHeight); if (!p || c.c < p.c - 120) p = { ...c, mw }; } e.style.maxWidth = p.mw + 'px';
    e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; e.style.transformOrigin = `${p.cx - p.x}px ${p.cy - p.y}px`; tail(p, e, 3); e._g = gst; e._by = m.by; e._m = m; el = e; const i = icons.get(m.by); if (i) i.classList.add('off');
    if (!calm()) { e.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.03)', opacity: 1, offset: .65 }, { transform: 'none', opacity: 1 }], { duration: 400, easing: 'cubic-bezier(.22,1,.36,1)' }); hop(g); } return true;   // לא play: הוא נועל את המסך בזמן תנועה, והמשפט היה מכבה את עצמו
  };
  const sign = m => ({ ...m, who: x.name(m.by) });
  // כמה דברים מאותו אדם: ציור אחד שמתחלף ביניהם (l, עד שישה), מהחדש לישן
  const group = l => { const o = new Map(); for (const m of l) { const p = o.get(m.by); if (!p) o.set(m.by, { ...m, l: [m] }); else if (p.l.length < 6) p.l.push(m); } const a = [...o.values()]; return [...a.filter(m => !m.own).slice(0, MAX), ...a.filter(m => m.own)]; };
  // מי שנכנס עכשיו, פעם ברבע שעה לאדם. רק כשאין משהו חשוב יותר
  const here = l => { const now = new Set(l.filter(p => p.on).map(p => p.id)), t = Date.now(); if (online) for (const p of l) if (now.has(p.id) && !online.has(p.id) && p.id !== x.me() && t - (said[p.id] || 0) > 9e5 && q.length < 2) { said[p.id] = t; q.push({ id: 'on' + p.id, by: p.id, t: 'עכשיו כאן', a: 'person', k: p.id, art: x.face(p.id) }); } online = now; };
  // once: נאמר פעם אחת כשזה קורה, ולא נשאר כציור ולא חוזר בסבב
  const stay = l => l.filter(m => !m.once), tell = l => [...group(stay(l)), ...l.filter(m => m.once).slice(0, 3)].sort((a, b) => (b.at || '').localeCompare(a.at || ''));
  // הציורים תמיד תואמים למה שיש עכשיו: נמחק או נלקח? הציור יורד. הסיפון הסתדר מחדש? כולם נמדדים שוב
  const sync = l => {
    const h = hero(), want = group(stay(l)), now = h ? [...h.querySelectorAll('#boat .prs')].map(e => e.dataset.k).join() + h.clientWidth + 'x' + h.clientHeight : ''; if (now !== sig) { clear(1); sig = now; }
    for (const [by, e] of icons) { const w = want.find(m => m.by === by); if (!w || w.id !== e._top) { out(e, 240); icons.delete(by); } else { e._m = w.l.find(m => m.id === e._m.id) || w.l[0]; e._l = w.l; { e.querySelector('span').innerHTML = e._m.art; e.setAttribute('aria-label', e._m.t); } } } want.forEach(icon); if (el && icons.has(el._by)) icons.get(el._by).classList.add('off');
  };
  // אין חדש? המשפטים ממשיכים בסבב: בכל פעם אדם אחר, ואצלו הדבר הבא בתור. הציור נשאר על מה שנאמר (דנדול, 26.12.2026: הכניסה בנגיעה לא באה על חשבון הכיתוב). מעט ציורים: הפסקה ארוכה יותר, כדי לא לחזור על עצמנו
  const round = t => {
    if (t < rest) return; sync(x.items());   // נלקח או נסגר בינתיים? יורד לפני שהוא נאמר
    const e = [...icons.values()].sort((a, b) => (a._said || 0) - (b._said || 0))[0]; if (!e) return; e._said = t; const m = e._l[(e._r = (e._r ?? -1) + 1) % e._l.length]; e._m = m; e.querySelector('span').innerHTML = m.art; e.setAttribute('aria-label', m.t);
    if (say(sign(m))) { until = t + SHOW + Math.min(1800, m.t.length * 25); rest = until + Math.max(2200, 9000 - icons.size * 1900); }
  };
  const step = () => {
    if (demo) { if (Date.now() < demo && el) return; demo = 0; shut(); }
    if (!x.live()) { if (el || icons.size) clear(1); next = Date.now() + 900; return; } if (!x.can()) { shut(1); next = Date.now() + 900; return; } const t = Date.now();
    if (known === null) { const l = x.items(), from = x.get('heard') || ''; known = new Set(l.map(m => m.id)); sync(l); q = tell(l.filter(m => !m.own && (m.at || '') > from)).slice(0, MAX); x.set('heard', new Date(t).toISOString()); next = t + 1500; } else if (!icons.size) sync(x.items());
    if (el) { if (t > until || !el.isConnected) { shut(); next = t + GAP; } return; } if (t < next) return; if (!q.length) { const l = t < idle ? [] : x.words(); if (t >= idle) idle = t + 24000; if (l.length) { const w = l[turn++ % l.length]; if (say(sign(w))) until = t + SHOW + Math.min(2200, w.t.length * 35); return; } round(t); return; } idle = Math.max(idle, t + 11000); const m = sign(q.shift()), i = icons.get(m.by); if (i) { i._said = t; i._r = Math.max(0, i._l.findIndex(o => o.id === m.id)); } if (say(m)) until = t + SHOW + Math.min(1800, m.t.length * 25), rest = until + 2200;
  };
  // הגיע עדכון מהשרת: מה שחדש נכנס ראשון בתור
  const fresh = l => { here(l); if (known === null) return; const a = x.items(), has = m => /^on/.test(m.id) || a.some(o => o.id === m.id); q = q.filter(has); if (el && !demo && el._m && el._m.art && !has(el._m)) shut(); const n = a.filter(m => !known.has(m.id)); if (n.length) { n.forEach(m => known.add(m.id)); x.set('heard', new Date().toISOString()); q = tell(n.filter(m => !m.own)).concat(q).slice(0, MAX); } if (x.live()) sync(a); };
  // המשפט של היום: בין העדכונים, אחד בכל פעם, בלי ציור שנשאר. soon: נכתב עכשיו
  const soon = () => { turn = 0; idle = 0; next = Math.min(next, Date.now() + 700); };
  // מה הציור מראה עכשיו, או מה שהראה לפני רגע
  const now = by => { const e = icons.get(by); return e && (e._sw && Date.now() - e._sw < 450 ? e._was : e._m); };
  setInterval(() => { step(); turnOver(); }, 250); return { fresh, soon, now, say: m => { if (say(sign(m))) demo = Date.now() + SHOW; } };   // say: הדגמה בסיור, שם can תמיד שלילי
}
