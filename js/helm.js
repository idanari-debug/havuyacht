// על ההגה (הדירוג וההכתרה), וההכרזות על היאכטה. מי מוכתר ומה הוכרע נקבע רק בשרת (supabase/helm.sql). כאן רק מציגים.
//   rank: מהשרת, יחד עם הרשימה: { end, week, way }, וכל שורה { id, p נקודות, k ממה }
//   helm: רשומת הכתרה · verdict: רשומת הכרעה. שתיהן בלתי ניתנות לזיוף, ונשמרות במכשיר כמו כל רשומה
import { calm } from './motion.js';
import { esc, icon, ltr, sheet, $ } from './ui.js';
import { figure, face, TOP } from './people.js';
import { RING, WHEEL } from './boat.js';
import gsap from '../lib/gsap.js';
import { foam, mask, lay } from './foam.js';
import { sea } from './sea.js';
import * as snd from './sound.js';
export const KIND = { take: 'לקחת דברים', done: 'לסיים אותם', add: 'להוסיף לרשימות', exp: 'לרשום הוצאות', ask: 'לפתוח הצבעות', vote: 'להצביע', song: 'שירים', reel: 'סרטונים', say: 'תגובות', photo: 'תמונות' };
const HOW = [['לקחת ציוד או משימה', 3], ['לסיים את מה שלקחת', 3], ['הוצאה, שיר או סרטון', 2], ['להצביע, או לפתוח הצבעה', 2], ['להוסיף לרשימות, להגיב, תמונה', 1]];
export const capped = l => ({ ...l, hat: TOP });
export const pts = n => n === 1 ? 'נקודה אחת' : `${ltr(n)} נקודות`;
export const wheel = (n = 40) => `<svg class="whl" width="${n}" height="${n}" viewBox="-24 -24 48 48" aria-hidden="true"><g stroke="#8A5A30" stroke-width="3.6" stroke-linecap="round">${[0, 45, 90, 135].map(a => `<path d="M0-21V21" transform="rotate(${a})"/>`).join('')}</g><circle r="14" fill="none" stroke="#B87F49" stroke-width="5"/><circle r="14" fill="none" stroke="#E6B77E" stroke-width="1.4"/><circle r="5" fill="#FFC54A" stroke="#8A5A30" stroke-width="1.6"/></svg>`;
// מקום בטבלה: רק מי שיש לו נקודות מקבל מקום. אין "אחרון"
export const place = (l, id) => { const x = (l || []).filter(r => r.p > 0), i = x.findIndex(r => r.id === id); return i < 0 ? 0 : i + 1; };

// סירה קטנה מלמעלה, עם הפנים של מי שבה. המפרשית של האפליקציה בקטן: אותו עץ, אותו פס כחול
export const mini = (look, n = 46) => `<span class="mb" style="--n:${n}px"><svg viewBox="0 0 92 46" aria-hidden="true"><path d="M2 23C18 6 40 2 62 2H84Q90 2 90 9V37Q90 44 84 44H62C40 44 18 40 2 23Z" fill="#123F63"/><path d="M6 23C20 9.500 41 5 62 5H83Q87 5 87 9.500V36.500Q87 41 83 41H62C41 41 20 36.500 6 23Z" fill="#fff"/><path d="M12 23C24 12.500 43 8.500 62 8.500H81Q83.500 8.500 83.500 11V35Q83.500 37.500 81 37.500H62C43 37.500 24 33.500 12 23Z" fill="#D19A5F"/><path d="M20 18H83.500M15 23H83.500M20 28H83.500M33 13H83.500M33 33H83.500" stroke="#B57F47" stroke-width="1"/></svg>${face(look, Math.round(n * .8))}</span>`;
// הקפסולה שבפינת הסירה (26.12.2026, במקום שורה בבית): מי על ההגה, ומתחתיו המקום שלי. נגיעה פותחת את הטבלה. x: me, person, rank, cap, ghost
export function badge(x) {
  if (!x.rank || !x.rank.week) return ''; const n = x.ghost ? 0 : place(x.rank.week, x.me), c = x.cap && x.person(x.cap.by);
  return `<button class="hb ${n ? '' : 'one'}" data-a="rank" data-k="" aria-label="${c ? `${esc(c.name)} על ההגה. ` : ''}${n ? `המקום שלך השבוע: ${n}` : 'הדירוג השבועי'}">${c ? `<span class="hf">${face(capped(c.look), 40)}</span>` : wheel(34)}${n ? `<b>${n}</b><small>מקום</small>` : ''}</button>`;
}
export function open(x) {
  let t = 'week'; const end = new Date(x.rank.end), L = () => x.rank[t].filter(r => x.person(r.id)), old = x.crowns.filter(c => !c.way && !(x.cap && c.id === x.cap.id));
  const list = () => { const l = L(), top = Math.max(1, (l[0] || {}).p || 0), on = l.filter(r => r.p > 0), off = l.filter(r => !r.p), my = l.find(r => r.id === x.me);
    return `${on.length ? `<ol class="sea0">${on.map((r, i) => { const p = x.person(r.id); return `<li class="${r.id === x.me ? 'me' : ''}" style="--p:${(r.p / top).toFixed(3)};--i:${i}"><span><em>${ltr(i + 1)}</em><b>${r.id === x.me ? 'אני' : esc(p.name)}</b></span><div><i></i>${mini(x.cap && x.cap.by === r.id ? capped(p.look) : p.look, 46)}<u>${ltr(r.p)}</u></div></li>`; }).join('')}</ol>` : '<div class="blank"><b>השבוע רק התחיל</b><p>הראשון שיוסיף משהו או ייקח משהו יוצא ראשון מהמעגן.</p></div>'}
    ${off.length && on.length ? `<p class="rof"><span class="faces">${off.slice(0, 8).map(r => face(x.person(r.id).look, 30)).join('')}</span>עוד במעגן</p>` : ''}
    ${my && my.p ? `<h3>ממה הנקודות שלך</h3><p class="qs">${Object.entries(my.k).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span>${KIND[k] || k} ${ltr(v)}</span>`).join('')}</p>` : ''}`; };
  sheet(`<div class="hhead ${x.cap ? '' : 'no'}">${x.cap ? `<svg class="capn" viewBox="-44 -36 88 116" aria-hidden="true">${figure(capped(x.person(x.cap.by).look), { pose: 0 })}${WHEEL}</svg>` : wheel(104)}<div><h2>${x.cap ? x.cap.by === x.me ? 'ההגה אצלך' : `${esc(x.person(x.cap.by).name)} על ההגה` : 'מי יעלה על ההגה?'}</h2><p>${x.cap && x.cap.way ? 'מצטיין הדרך. מכאן רק מפליגים.' : `ההכתרה הבאה ${x.when(end)}`}</p></div></div>
    <div class="seg" role="group"><button data-t="week" aria-pressed="true">השבוע</button><button data-t="way" aria-pressed="false">כל הדרך</button></div><div id="rk"></div>
    ${old.length ? `<h3>היו על ההגה</h3><p class="wins">${old.slice(0, 12).map(c => `<span>${face(x.person(c.by).look, 36)}<small>${ltr(new Date(c.at).getDate() + '.' + (new Date(c.at).getMonth() + 1))}</small></span>`).join('')}</p>` : ''}
    <details class="how"><summary>איך צוברים נקודות</summary><ul>${HOW.map(([a, b]) => `<li><span>${a}</span><b>${ltr(b)}</b></li>`).join('')}</ul><p class="mut">לכל סוג יש תקרה שבועית, ולכן הצפה לא עוזרת. הצבעה אנונימית לא נספרת, כדי שלא יידעו מי הצביע.</p><p class="mut">מי שמוביל ב"כל הדרך" ביום ההפלגה יוכתר על היאכטה כמצטיין הדרך.</p></details>`, p => {
    p.classList.add('ranks'); const wtr = document.createElement('canvas'); let water = null; const draw = () => { $('#rk', p).innerHTML = list(); const l0 = $('.sea0', p); if (l0) { l0.prepend(wtr); if (!water) { water = sea(wtr, { hull: 0 }); if (water) { water.frame(520); wtr.classList.add('on'); } } } if (!calm()) gsap.fromTo(p.querySelectorAll('.sea0 li'), { '--g': 0 }, { '--g': 1, duration: 1.1, stagger: .07, ease: 'power3.out' }); }; draw();
    $('.seg', p).onclick = e => { const b = e.target.closest('[data-t]'); if (!b || b.dataset.t === t) return; t = b.dataset.t; p.querySelectorAll('.seg button').forEach(z => z.setAttribute('aria-pressed', z === b)); snd.S.tap(); draw(); };
  });
}

// ---------- ההכרזה: הים כותב ----------
// צילום אחד רציף (26.12.2026, אחרי "התנועה קטועה"): אין רצף של תנועות אלא מסלול אחד לסירה ומסלול אחד למצלמה, שניהם פונקציה של אותו זמן, ולכן שום דבר לא נעצר באמצע.
// הסירה יוצאת קדימה, המצלמה מקדימה אותה ואז נרגעת, והשובל כותב את התוצאה (js/foam.js). מאחור נגרר לוח העץ של ההצבעות ועליו השאלה.
// תיקו: כל השמות על המים, גל שוטף, ונשאר אחד. הכתרה: המצלמה מתקרבת להגה ומתיישרת, הכובע מונח, ומשם אותה תנועה ממשיכה להפלגה.
// הסירה, האנשים והים הם אלה של מסך הבית. בזמן סיור (full: false) הכל קורה בתוך שטח הסירה
const AX = .158, TILT = .15708, wait = ms => new Promise(r => setTimeout(r, ms));
const mj = x => { x = Math.min(1, Math.max(0, x)); return x * x * x * (10 + x * (6 * x - 15)); }, mix = (a, b, t) => a + (b - a) * t;   // mj: תאוצה והאטה בלי שום קפיצה
export function stage(root, hero, sea, full = true) {
  const box = hero.querySelector('#boat'), floats = [...box.querySelectorAll('.float')], base = hero.clientHeight, W = hero.clientWidth, H = full ? Math.max(base, innerHeight - hero.getBoundingClientRect().top) : base - 34, u = base / 580, still = calm();
  const s = { b: 0, w: hero._w || 0, tx: 0, ty: 0, k: 1, r: 0, foam: 0 }, st = { root, hero, sea, box, base, W, H, u, s, still, full, live: true, each: null, fo: null };
  st.rest = Math.max(H * .215, full ? 124 : 96) - 536 * u; st.stern = () => 536 * u + s.b; st.sx = () => W / 2 + 38 * u + s.b * AX;   // הירכתיים: גובה ומקום לרוחב
  let last = 0, vel = 0, lag = 0;
  st.put = () => {
    if (!st.live) return; const X = s.b * AX * s.k + s.tx, Y = s.b * s.k + s.ty, cx = W / 2, cy = H / 2; box.style.transformOrigin = '0 0'; box.style.transform = `${s.r ? `translate(${cx}px,${cy}px) rotate(${s.r}rad) translate(${-cx}px,${-cy}px) ` : ''}translate(${X + cx * (1 - s.k)}px,${Y}px) scale(${s.k})`;
    // הגלגל והמזרן קשורים בחבל: בתאוצה הם נשארים קצת מאחור
    const v = s.w - s.b; vel = mix(vel, v - last, .2); last = v; lag = mix(lag, Math.min(16, Math.max(-6, vel * 1.3)), .12); floats.forEach((f, i) => { f.style.translate = `${i ? -lag * .3 : lag * .3}px ${lag}px`; });
    if (st.each) st.each(); if (sea) { sea.rot(s.r, cx, cy); sea.rise(Y); sea.slide(X - Y * AX); sea.flow(s.w * AX * s.k + s.tx, s.w * s.k + s.ty); sea.foam(s.foam); sea.frame(base * s.k); } if (st.fo) st.fo.draw();
  };
  // שעון אחד לכל הציור. טלפון שלא עומד בקצב מקבל קצף ברזולוציה נמוכה יותר, ולא תנועה קופצת
  let n = 0, slow = 0; const beat = (t, dt) => { st.put(); if (dt > 24 && dt < 120) slow++; if (++n % 40 === 0) { if (slow > 14 && st.fo) st.fo.res(.9); slow = 0; } };
  st.run = (d, f) => new Promise(ok => { if (!st.live || still) { if (st.live) f(d); return ok(); } const o = { t: 0 }; st.tw = gsap.to(o, { t: d, duration: d, ease: 'none', onUpdate: () => f(o.t), onComplete: ok }); setTimeout(ok, d * 1000 + 1500); });
  st.end = () => { if (!st.live) return; st.live = false; clearInterval(tick); gsap.ticker.remove(beat); if (st.tw) st.tw.kill(); hero._w = s.w; hero.querySelectorAll('.rite').forEach(e => e.remove()); box.querySelectorAll('.prs').forEach(e => { e.style.opacity = ''; }); floats.forEach(f => { f.style.translate = ''; }); box.style.transform = box.style.transformOrigin = ''; root.classList.remove('asea', 'full', 'homing'); hero.classList.remove('riting'); if (sea) { sea.rise(0); sea.slide(0); sea.rot(0, 0, 0); sea.foam(0); sea.frame(0); sea.drive(false); } };
  const tick = setInterval(() => { if (!hero.isConnected) st.end(); }, 120);
  if (sea) { sea.drive(true); sea.frame(base); } hero.classList.add('riting'); root.classList.add('asea'); root.classList.toggle('full', full); gsap.ticker.add(beat);
  st.close = async () => { root.classList.add('homing'); hero.classList.remove('riting'); await wait(still ? 0 : 560); st.end(); };
  return st;
}
const dimOf = box => 1 - .2 * (parseFloat(getComputedStyle(box).getPropertyValue('--glow')) || 0);
// it: { label, ask, name, sub, look (אדם), seat (הדמות שעל הסיפון), cap (הכתרה), tie: [{ name, look }] }
export async function rite(st, it, last = true) {
  if (!st.live) return; const { hero, sea, s, W, H, u, still, rest } = st, man = !!it.look && !it.cap, tie = it.tie && it.tie.length > 1, live = () => st.live && box.isConnected, sy = 536 * u + rest; await document.fonts.load('800 60px assistant', 'אבג').catch(() => {});
  const box = document.createElement('div'); box.className = 'rite'; box.setAttribute('role', 'status'); box.style.height = H + 'px';
  box.innerHTML = `<div class="fol"><canvas class="fo"></canvas></div><svg class="rop" aria-hidden="true"><path/><path/></svg><div class="sgn"><i></i><small>${tie ? 'תיקו. הים מכריע' : it.label}</small><b>${esc(it.ask)}</b></div><b class="nm" dir="auto">${esc(it.name)}</b>${it.sub ? `<small class="sb">${it.sub}</small>` : ''}<span class="tapn">${last ? 'נגיעה סוגרת' : 'נגיעה ממשיכה'}</span>`;
  const q = e => box.querySelector(e), sg = q('.sgn'), nm = q('.nm'), sb = q('.sb'), fol = q('.fol'), ropes = box.querySelectorAll('.rop path'); hero.insertBefore(fol, st.box); fol.classList.add('rite'); hero.append(box);
  let fo = null, go = null, done = false, me = null; const tapped = new Promise(r => { go = r; }), fast = n => gsap.globalTimeline.timeScale(n), bye = () => { st.each = st.fo = null; box.remove(); if (fo) fo.stop(); fol.remove(); if (it.seat) it.seat.style.opacity = ''; };
  box.onclick = e => { e.stopPropagation(); if (done) go(); else fast(3); };   // נגיעה בזמן התנועה מזרזת, והבאה ממשיכה
  try {
    // הפריסה הסופית: לוח, אדם (אם יש), המילים בקצף, והמספרים מתחתיהן
    const gap = 30 * u, sw = sg.offsetWidth, sh = sg.offsetHeight, y0 = sy + gap + sh, y1 = H - (st.full ? 62 : 56), nh = sb ? sb.offsetHeight + 14 : 0, big = man ? Math.min(180, (y1 - y0) * .36) : 0, top = y0 + 18, room = y1 - top - nh - big, mx = W / 2, wide = Math.min(W * .86, 620);
    const lines = lay(it.name, wide, Math.min(room, man ? 150 : 330), mx, 0, man ? 104 : it.cap ? 150 : 118), lh = lines[0].size * 1.02, th = lh * lines.length, slack = Math.max(0, room - th) * .36, y = top + big + slack + th / 2; lines.forEach(l => { l.y += y; }); if (sb) sb.style.top = y + th / 2 + 14 + 'px';
    fo = foam(fol.firstChild, W, H, { dim: dimOf(st.box) }); box.classList.toggle('plain', !fo); if (!fo) { nm.style.top = y - th / 2 + 'px'; nm.style.fontSize = lines[0].size + 'px'; }
    let win = null, all = null; if (fo) { win = mask(lines, W, H); if (tie) { const n = it.tie.length, h1 = Math.min(150, (y1 - top) / n), t0 = top + Math.max(0, y1 - top - h1 * n) * .36, L = it.tie.map((t, i) => lay(t.name, wide, h1 * .88, mx, t0 + h1 * (i + .5), 104)), z = Math.min(...L.map(l => l[0].size)); all = mask(L.flatMap(l => l.length === 1 ? [{ ...l[0], size: z }] : l), W, H); } fo.write(all || win); fo.wide = 76 * u; st.fo = fo; }
    if (!fo && tie) sg.querySelector('small').textContent = it.label;
    const show = (e, d = 0) => e && gsap.fromTo(e, { opacity: 0 }, { opacity: 1, duration: still ? 0 : .5, delay: d, ease: 'sine.out' }); gsap.set([sb, q('.tapn')].filter(Boolean), { opacity: 0 });
    // הלוח נגרר: שני חבלים מהירכתיים, והוא מתנדנד לפי הקצב
    let fade = 1, cam = 0, front = 1e4, power = still ? 1 : 0, sgy = 0, sway = 0, was = s.w - s.b, drop = 0; const t0 = performance.now();
    st.each = () => {
      const v = s.w - s.b, dv = v - was; was = v; const T = (performance.now() - t0) / 1000, pull = Math.min(1, Math.max(0, dv / 7)); sgy = mix(sgy, pull * 7, .1); sway = mix(sway, (.5 + pull) * Math.sin(T * 2.1) * .9, .08); const a = st.stern(), x = st.sx(), cx = mix(x, mx, .8) + Math.sin(T * 1.7) * 1.5, ty = a + gap + sgy + drop + Math.sin(T * 1.3) * 1.2, rad = sway * Math.PI / 180;
      sg.style.transform = `translate(${cx - sw / 2}px,${ty}px) rotate(${sway}deg)`; sg.style.opacity = ropes[0].parentNode.style.opacity = fade * (s.k > 1.02 ? Math.max(0, 1 - (s.k - 1.02) * 5) : 1);
      [-1, 1].forEach((d, i) => { const ax = x + d * 40 * u, ay = a - d * 6.3 * u, bx = cx + d * (sw / 2 - 15) * Math.cos(rad), by = ty + 13 + d * (sw / 2 - 15) * Math.sin(rad), sag = (1 - pull) * 7; ropes[i].setAttribute('d', `M${ax.toFixed(1)} ${ay.toFixed(1)}Q${((ax + bx) / 2 + d * sag).toFixed(1)} ${((ay + by) / 2 + sag).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`); });
      if (fo) { fo.cam = cam; fo.front = power ? Math.min(front, a + cam) : 1e4; fo.wide = (20 + 58 * power) * u; fo.mid = x + cam * AX; }
    };
    // המסלול: C כמה המצלמה עברה, P כמה הסירה עברה. ההפרש הוא איפה הסירה על המסך
    const b0 = s.b, w0 = s.w, C = H * (st.full ? 1.15 : 1.3), P = C + b0 - rest, sail = t => { const c = C * mj(t / 3.3), p = P * mj((t - .28) / 3.5); s.b = b0 + c - p; s.w = w0 + c; cam = C - c; power = mj(t / 1.1); s.foam = mj(t / 1.2) * (1 - mj((t - 2.6) / 1.5)); front = t > 2.9 ? mix(sy + 40, -440, mj((t - 2.9) / 2.2)) : 1e4; }, LEN = 4;
    cam = still ? 0 : C;
    if (it.cap && still) st.box.classList.remove('bare');
    if (it.cap && it.seat && !still) {
      // הכתרה: אותה מצלמה מתקרבת להגה ומתיישרת, ממשיכה לנוע לאט כשהכובע יורד, ונפתחת חזרה אל תוך ההפלגה
      const K = Math.min(4.2, H / st.base * 2.7), hx = W / 2 + 25 * u, hy = 452 * u, dy = H * -.04, q1 = [W / 2 + Math.sin(TILT) * dy, H / 2 + Math.cos(TILT) * dy], IN = 1.7, OUT = 3.55; let rung = false; const hat = crown(st, it.seat); snd.S.wash(1.6, .1);
      await st.run(OUT + LEN, t => { const e = mj(t / IN) * (1 - mj((t - OUT) / 1.9)), z = 1 + .07 * mj((t - .6) / 4) * e; s.k = Math.exp(Math.log(K) * e) * z; s.r = TILT * e; const X = mix(hx, q1[0], e), Y = mix(hy, q1[1], e); s.tx = X - W / 2 - (hx - W / 2) * s.k; s.ty = Y - hy * s.k; if (t > OUT) { sail(t - OUT); if (!rung) { rung = true; snd.S.sail(1, .9); snd.S.wash(2.4, .2); } } }); hat();
    } else { snd.S.sail(1, .9); snd.S.wash(2.4, .2); await st.run(LEN, sail); }
    if (!live()) return; s.foam = 0; front = -440; s.k = 1; s.r = s.tx = s.ty = 0;
    // מי שנבחר קופץ מהסיפון למים. בתיקו: עוד לפני שהגל סיים לסגת
    let leaping = null; const jump = () => leaping || (leaping = man ? (() => { me = document.createElement('div'); me.className = 'jmp'; Object.assign(me.style, { left: mx - big / 2 + 'px', top: top + slack * .7 + 'px', width: big + 'px', height: big + 'px' }); me.innerHTML = `<svg viewBox="-46 -56 92 92" aria-hidden="true">${RING}<g transform="translate(0 -13) scale(.8)">${figure(it.look, { sit: 1 })}</g></svg>`; box.append(me); return leap(st, me, it.seat, 1, () => { const r = me.getBoundingClientRect(), h = hero.getBoundingClientRect(); if (sea) sea.drop(r.left + r.width / 2 - h.left, r.top + r.height / 2 - h.top, 1.6); snd.S.splash(); }); })() : Promise.resolve());
    // תיקו: הגל עולה, נסוג, עולה שוב ושוטף הכל. מה שנשאר הוא מה שהוגרל בשרת
    if (tie && fo) {
      const lo = H + 100, A = top + (y1 - top) * .5, B = H * .92; let sw0 = false; snd.S.wash(1.8, .1);
      await st.run(4.7, t => { fo.wave = t < 1.1 ? mix(lo, A, mj(t / 1.1)) : t < 1.9 ? mix(A, B, mj((t - 1.1) / .8)) : t < 3.1 ? mix(B, -90, mj((t - 1.9) / 1.2)) : mix(-90, lo, mj((t - 3.1) / 1.6)); if (t > 3.08 && !sw0) { sw0 = true; fo.write(win); sg.querySelector('small').textContent = it.label; } if (t > 3.95) jump(); drop = 5 * Math.sin(Math.min(1, Math.max(0, (t - 2.2) / 1.6)) * Math.PI); }); fo.wave = 1e4; if (!sw0) fo.write(win); sg.querySelector('small').textContent = it.label; if (!live()) return;
    }
    await jump(); if (!live()) return; if (me) me.classList.add('bob');
    snd.S.bell(.8, .05); show(sb); show(q('.tapn'), .9); done = true; fast(1); const b1 = s.b, w1 = s.w; if (!still) st.run(9, t => { const d = 26 * (t / 9) * (2 - t / 9); s.b = b1 - d * .5; s.w = w1 + d * .5; cam = -d * .5; });
    await Promise.race([tapped, wait(it.ms || 8000)]); if (!live()) return; if (st.tw) st.tw.kill();
    // סוף: חוזר לסיפון, והמצלמה משיגה את היאכטה בתנועה אחת. הבית עולה תוך כדי
    gsap.to([sb, q('.tapn')].filter(Boolean), { opacity: 0, duration: still ? 0 : .25 }); if (me) { me.classList.remove('bob'); await leap(st, me, it.seat, 0); me.remove(); if (it.seat) it.seat.style.opacity = ''; } if (!live()) return;
    if (last) { const b2 = s.b, w2 = s.w, c2 = cam; let up = false; await st.run(1.5, t => { const e = mj(t / 1.5), d = -b2 * e; s.b = b2 + d; s.w = w2 + d; cam = c2 - d; if (fo) fo.gone = mj(t / 1.05); if (!up && t > .62) { up = true; st.root.classList.add('homing'); } }); }
    else if (!still) await st.run(.6, t => { if (fo) fo.gone = mj(t / .6); fade = 1 - mj(t / .6); });
  } finally { fast(1); bye(); }
}
// קפיצה: קשת אחת. הגובה הוא פרבולה, ולכן אין רגע עצירה למעלה. hit: ברגע הפגיעה במים
function leap(st, el, seat, out, hit) {
  const f = seat && seat.querySelector('.fg'); if (st.still) { if (seat) seat.style.opacity = out ? 0 : ''; return Promise.resolve(); } const b = el.getBoundingClientRect(), a = f ? f.getBoundingClientRect() : { left: b.left, top: -160, width: 40, height: 60 }, dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.top + a.height / 2 - b.top - b.height / 2, k = Math.max(.2, a.height / b.height * 1.1), D = out ? .95 : .7, X = D + (out ? .7 : 0); let wet = false; if (out && seat) seat.style.opacity = 0;
  const at = t => { const p = Math.min(1, t / D), e = p < 1 ? mix(p, mj(p), .45) : 1, g = out ? e : 1 - e, hop = 4 * p * (1 - p), sq = t > D ? Math.exp(-(t - D) * 6) * Math.sin((t - D) * 13) * .075 : 0; el.style.transform = `translate(${dx * (1 - g)}px,${dy * (1 - g)}px) rotate(${out ? -22 * (1 - e) : 0}deg) scale(${mix(k, 1, g) * (1 + hop * .34) - sq})`; el.style.setProperty('--h', hop.toFixed(3)); if (p === 1 && !wet) { wet = true; if (hit) hit(); } }; at(0);
  return new Promise(ok => { const o = { t: 0 }; gsap.to(o, { t: X, duration: X, ease: 'none', onUpdate: () => at(o.t), onComplete: ok }); setTimeout(ok, X * 1000 + 1500); });
}
// הכובע: יורד מלמעלה (קרוב למצלמה, ולכן גדול), מאט כל הדרך, הצל שלו מתכנס אל הראש, והוא מונח. אחר כך אור אחד עובר על הזהב, והחבורה מגיבה
function crown(st, seat) {
  const cap = seat.querySelector('.gcap'), fg = seat.querySelector('.fg'), whl = seat.querySelector('.whl0'), shn = seat.querySelector('.shn'), S1 = document.querySelector('#gdS'), all = [cap, fg, whl].filter(Boolean); if (!cap) return () => {};
  const sh = document.createElementNS('http://www.w3.org/2000/svg', 'g'); sh.innerHTML = '<ellipse cy="-15" rx="22" ry="12" fill="#1B0D05"/>'; fg.parentNode.insertBefore(sh, fg); cap.style.opacity = 0; st.box.classList.remove('bare'); const o = { h: 1, r: -16, a: 0 }, at = () => { const k = 1 + o.h * 2.4; cap.setAttribute('transform', `translate(${(o.h * 13).toFixed(2)} ${(-o.h * 34 - 9 * (k - 1) * -1.4).toFixed(2)}) rotate(${o.r.toFixed(2)} 0 -12) scale(${k.toFixed(3)})`); cap.style.opacity = o.a; sh.setAttribute('transform', `translate(${(-4 - o.h * 30).toFixed(2)} ${(5 + o.h * 34).toFixed(2)}) scale(${(1 + o.h * .5).toFixed(3)})`); sh.style.opacity = o.a * .3 * (1 - o.h * .7); };
  const others = [...st.box.querySelectorAll('.crew .prs')].filter(e => e !== seat).map(e => e.querySelector('.fg')), T = gsap.timeline(); at();
  T.to(o, { a: 1, duration: .3, ease: 'sine.out', onUpdate: at }, .95).to(o, { h: 0, r: 0, duration: 1.42, ease: 'power2.out', onUpdate: at }, .95).call(() => { snd.S.knock(.6, 0); snd.S.bell(1, .06); }, null, 2.36)
    .to(fg, { scaleY: .975, scaleX: 1.012, duration: .1, ease: 'sine.out', transformOrigin: '50% 80%' }, 2.36).to(fg, { scaleY: 1, scaleX: 1, duration: .5, ease: 'sine.inOut' }, 2.46).fromTo(S1, { attr: { gradientTransform: 'translate(-26 0)' } }, { attr: { gradientTransform: 'translate(38 0)' }, duration: 1, ease: 'sine.inOut' }, 2.45).set(shn, { attr: { opacity: 1 } }, 2.45).set(shn, { attr: { opacity: 0 } }, 3.46);
  others.forEach((f, i) => T.to(f, { y: -3.5, scale: 1.045, duration: .2, ease: 'sine.out', transformOrigin: '50% 45%' }, 2.5 + i * .045).to(f, { y: 0, scale: 1, duration: .42, ease: 'sine.inOut' }, 2.7 + i * .045));
  if (whl) T.to(whl, { rotation: -38, duration: .7, ease: 'sine.inOut', transformOrigin: '50% 50%' }, 2.95).to(whl, { rotation: 0, duration: 1.5, ease: 'sine.inOut' }, 3.65);
  return () => { T.kill(); sh.remove(); shn.setAttribute('opacity', 0); for (const e of [...all, ...others]) { gsap.killTweensOf(e); for (const n of ['transform', 'style', 'data-svg-origin']) e.removeAttribute(n); delete e._gsap; } };
}
