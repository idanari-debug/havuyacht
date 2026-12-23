import gsap from '../lib/gsap.js';
import { calm, hold } from './motion.js';
import { S } from './sound.js';
// הכניסה לאפליקציה, צילום רחפן אחד רציף: המפרשים נפרשים והשם עולה מקו המים, המצלמה מלווה את היאכטה עד שהיא נעצרת, והחבורה נוחתת על הסיפון.
// לא בונים כלום מחדש: אותה סירה, אותם אנשים ואותו לוגו של מסך הבית, רק זזים אל המקום שלהם. נגיעה מקצרת.
const NS = 'http://www.w3.org/2000/svg', AX = .158;   // הסירה נוטה תשע מעלות, ולכן היא נעה גם מעט הצידה
const parts = g => [g.querySelector('.fg'), g.querySelector('.fs')];
const freeze = l => l.map(e => [e, e.getAttribute('transform'), e.getAttribute('style')]), thaw = l => { for (const [e, t, y] of l) for (const [n, v] of [['transform', t], ['style', y]]) v === null ? e.removeAttribute(n) : e.setAttribute(n, v); };
// תכנון הנחיתה: כל אחד נופל ישר אל המקום שלו. הגובה (כמה גדול הוא מתחיל) נקבע כך שלא יכסה את מי שיושב לידו, והסדר מרחיק בין שניים שנמצאים באוויר יחד
function plan(all) {
  const L = all.map(g => { const f = g.querySelector('.fg'), r = f.getBoundingClientRect(), b = f.getBBox(), m = f.getScreenCTM(), at = (x, y) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f], [x, y] = at(0, 14); return { g, x, y, r, o: `${(0 - b.x) / b.width * 100}% ${(14 - b.y) / b.height * 100}%` }; });
  const hit = (a, k, b) => { const p = 3; return a.x + (a.r.left - a.x) * k < b.r.right - p && a.x + (a.r.right - a.x) * k > b.r.left + p && a.y + (a.r.top - a.y) * k < b.r.bottom - p && a.y + (a.r.bottom - a.y) * k > b.r.top + p; };
  L.forEach(a => { a.k = 2.2; const near = L.filter(b => b !== a && !hit(a, 1, b)); while (a.k > 1.3 && near.some(b => hit(a, a.k, b))) a.k -= .05; });
  return L;
}
function order(L, me) {
  const rest = L.filter(a => a.g !== me), out = [], d = (a, b) => b ? Math.hypot(a.x - b.x, a.y - b.y) : 0, end = L.find(a => a.g === me);
  while (rest.length) { const p = out[out.length - 1], q = out[out.length - 2]; rest.sort((a, b) => Math.min(d(b, p), q ? d(b, q) * 1.5 : 1e4) - Math.min(d(a, p), q ? d(a, q) * 1.5 : 1e4)); out.push(rest.shift()); }
  if (end) out.push(end); return out;
}
// נפילה אחת: ישר למטה, הצל רחוק ומתכנס אל הגוף, ונחיתה עם משקל ובלי נדנוד
const D = .36;
function fall(tl, a, t, i, note) {
  const [f, s] = parts(a.g); gsap.set(f, { transformOrigin: a.o }); gsap.set(s, { transformOrigin: '50% 50%' });
  tl.fromTo(f, { scale: a.k, rotation: (i % 2 ? 1 : -1) * 7, opacity: 0 }, { scale: 1, rotation: 0, duration: D, ease: 'power2.in' }, t).to(f, { opacity: 1, duration: .12, ease: 'none' }, t)
    .fromTo(s, { x: -24, y: 30, scale: 1.3, opacity: 0 }, { x: 0, y: 0, scale: 1, opacity: .3, duration: D, ease: 'power2.in' }, t)
    .to(f, { scaleX: 1.08, scaleY: .92, duration: .07, ease: 'power2.out' }, t + D).to(f, { scaleX: 1, scaleY: 1, duration: .32, ease: 'power2.out' }, t + D + .07);
  tl.call(() => { S.note(note, 0, .8); S.knock(.8, .35); }, null, t + D); return t + D;
}
export async function intro(root, hero, sea) {
  const q = s => hero.querySelector(s), view = hero.parentElement, sheet = view.querySelector('.sheetish'), tabs = root.querySelector('.tabs'), box = q('#boat'), cnt = q('.cnt'), lg = q('.logo'), days = q('.days'), gear = q('#gear');
  if (calm() || !lg || !box) return;
  const base = hero.clientHeight, H = innerHeight, trash = []; hold(1); root.classList.add('intro'); if (sea) sea.frame(base);
  const a = lg.getBoundingClientRect(), k = Math.min(innerWidth * .56, 250) / a.width, c = { x: innerWidth / 2 - a.left - a.width / 2, y: H * .42 - a.top - a.height / 2 };
  const people = [...box.querySelectorAll('.crew .prs')], floats = [...box.querySelectorAll('.float>svg')].filter(s => s.querySelector('.prs'));
  // כל שורה בלוגו נחשפת מתוך קו המים שלה
  const every = [...people, ...floats.map(x => x.querySelector('.prs'))], seq = order(plan(every), people[0]); const rows = [...lg.querySelectorAll(':scope>g')], VW = lg.viewBox.baseVal.width; rows.forEach((g, i) => { const cp = document.createElementNS(NS, 'clipPath'), r = document.createElementNS(NS, 'rect'), id = 'in' + i; cp.id = id; for (const [n, v] of Object.entries({ x: -20, y: -3, width: VW * 1.4, height: 105.5 })) r.setAttribute(n, v); cp.append(r); lg.prepend(cp); g.setAttribute('clip-path', `url(#${id})`); trash.push(cp); });
  const letters = rows.map(g => [...g.children]), isSail = g => g.querySelectorAll('.f').length === 2;
  const move = { y: H }, was = freeze(people.flatMap(parts)), tl = gsap.timeline({ paused: true });
  gsap.set(cnt, { x: c.x, y: c.y, scale: k, transformOrigin: `${a.width / 2}px ${a.height / 2}px` }); gsap.set([days, gear], { opacity: 0 }); gsap.set([sheet, tabs], { y: H * .6 }); gsap.set([...people, ...floats], { opacity: 0 });
  const ride = () => { const y = move.y; box.style.transform = `translate(${y * AX}px,${y}px)`; if (sea) { sea.rise(y); const d = y * 1.15; sea.flow(d * AX, -d); sea.foam(Math.min(1, y / 190)); } }; ride();
  // 1. המפרשים נפרשים מהבסיס למעלה, והאותיות עולות אחריהם מקו המים
  tl.call(() => { S.sail(1, .9); S.wash(2.4, .3); }, null, .06);
  letters.forEach((l, r) => { const at = l.findIndex(isSail), t = .08 + r * .13; l.forEach((g, i) => { const m = [...g.children]; if (i === at) tl.fromTo(m, { scaleY: 0, scaleX: .55, transformOrigin: j => (j ? '0% 100%' : '100% 100%') }, { scaleY: 1, scaleX: 1, duration: .78, ease: 'power3.out', stagger: .09 }, t); else tl.fromTo(m, { y: 108 }, { y: 0, duration: .66, ease: 'power4.out' }, t + .16 + Math.abs(i - at) * .045); }); });
  // 2. השם מפנה את המים, והמצלמה מלווה את היאכטה פנימה: הים זורם מתחתיה, והשובל נרגע כשהיא נעצרת
  tl.to(cnt, { x: 0, y: 0, scale: 1, duration: .78, ease: 'power3.inOut' }, 1.12).to(move, { y: 0, duration: 1.55, ease: 'power3.out', onUpdate: ride }, 1.26).to([days, gear], { opacity: 1, duration: .4, ease: 'none' }, 1.8);
  // 3. החבורה נוחתת לפי הסדר, וכל אחד מוסיף את הצליל שלו לאקורד
  const T0 = 2, gap = Math.min(.165, 1.45 / Math.max(1, seq.length)); let last = T0;
  seq.forEach((a, i) => { const t = T0 + i * gap, me = a.g === people[0], note = every.indexOf(a.g), w = floats.find(x => x.contains(a.g));
    if (!w) { tl.set(a.g, { opacity: 1 }, t); last = fall(tl, a, t, i, note); tl.to(box, { scale: me ? .988 : .996, duration: .06, ease: 'power2.out' }, last).to(box, { scale: 1, duration: .24, ease: 'power2.out' }, last + .06); return; }
    const h = hero.getBoundingClientRect(), x = a.x - h.left, y = a.y - h.top; w.style.transformOrigin = getComputedStyle(w.parentElement).transformOrigin; last = t + D;   // מי שבמים נופל יחד עם הגלגל
    tl.fromTo(w, { scale: 1.7, rotation: 10, opacity: 0 }, { scale: 1, rotation: 0, duration: D, ease: 'power2.in' }, t).to(w, { opacity: 1, duration: .12, ease: 'none' }, t).to(w, { scale: .94, duration: .1, ease: 'power2.out' }, last).to(w, { scale: 1, duration: .55, ease: 'sine.inOut' }, last + .1).call(() => { if (sea) sea.drop(x, y, 1.5); S.splash(); S.note(note, 0, .8); }, null, last); });
  if (people.length) tl.call(() => { if (sea) { const b = hero.getBoundingClientRect(); sea.drop(b.width / 2, base * .52, 1.1); } S.bell(.8, .1); }, null, last);
  // 4. הלוח והתפריט עולים עם הנחיתה האחרונה
  const end = Math.max(2.5, last - .42); tl.call(() => root.classList.add('up'), null, end).to(tabs, { y: 0, duration: .5, ease: 'power3.out' }, end).to(sheet, { y: 0, duration: .62, ease: 'power3.out' }, end + .03);
  const skip = () => tl.timeScale(5); addEventListener('pointerdown', skip, { once: true });
  try { await new Promise(ok => { tl.eventCallback('onComplete', ok); setTimeout(ok, 7000); tl.play(); }); }
  finally {
    removeEventListener('pointerdown', skip); tl.progress(1, true).kill(); trash.forEach(e => e.remove()); rows.forEach(g => g.removeAttribute('clip-path')); lg.querySelectorAll('[style],[data-svg-origin]').forEach(e => { if (e === lg) return; e.removeAttribute('style'); e.removeAttribute('data-svg-origin'); if (e.parentElement.parentElement !== lg) e.removeAttribute('transform'); });
    thaw(was); gsap.set([cnt, box, sheet, tabs, days, gear, ...people, ...floats], { clearProps: 'all' }); root.classList.remove('intro', 'up'); if (sea) { sea.rise(0); sea.flow(0, 0); sea.foam(0); sea.frame(0); } hold(-1);
  }
}
// מישהו הצטרף כשהאפליקציה פתוחה: נופל לסיפון כמו בפתיחה, והסירה מגיבה
export function land(hero, ids) {
  if (!ids.length || calm()) return; const box = hero.querySelector('#boat'), all = [...box.querySelectorAll('.prs')], list = plan(all).filter(a => ids.includes(a.g.dataset.k)); if (!list.length) return;
  hold(1); const was = freeze(list.flatMap(a => parts(a.g))), tl = gsap.timeline(); list.forEach((a, i) => { const e = fall(tl, a, .15 + i * .4, i, all.indexOf(a.g)); tl.to(box, { scale: .988, duration: .07 }, e).to(box, { scale: 1, duration: .24 }, e + .07); });
  tl.eventCallback('onComplete', () => { tl.kill(); thaw(was); gsap.set(box, { clearProps: 'transform' }); hold(-1); });
}
