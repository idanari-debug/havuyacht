import gsap from '../lib/gsap.js';
// שפת התנועה: ארבע עקומות עם שמות, ומשכי זמן קבועים. כל תנועה באפליקציה משתמשת רק בהן, ולכן הכל מרגיש כמו מוצר אחד.
// לתנועת חתימה (מפה, טקס, אובייקט מרכזי) מפעילים את הסקיל "במאי התנועה". הקובץ הזה הוא רק הבסיס היומיומי.
export const EASE = { soft: 'cubic-bezier(.22,1,.36,1)', io: 'cubic-bezier(.65,0,.1,1)', inn: 'cubic-bezier(.5,0,.85,.35)', glide: 'cubic-bezier(.5,.05,.12,1)', spring: 'cubic-bezier(.3,1.35,.5,1)' };
export const T = { tap: 120, small: 220, view: 320, sheet: 420 };
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let held = 0;
export const moving = () => held > 0, hold = n => { held += n; if (!held) document.dispatchEvent(new Event('still')); };   // בזמן תנועה לא מרנדרים מחדש, אחרת הרענון חותך אותה
export async function play(el, frames, o = {}) {
  if (!el) return; held++;
  try { const an = el.animate(frames, { duration: calm() ? 1 : o.ms || T.small, easing: EASE[o.ease || 'soft'], fill: o.fill || 'none', delay: calm() ? 0 : o.delay || 0 }); await Promise.race([an.finished, new Promise(r => setTimeout(r, (o.ms || T.small) + (o.delay || 0) + 400))]); } catch (e) {} finally { held--; document.dispatchEvent(new Event('still')); }
}
// שורות שזזות למקומן החדש אחרי שינוי סדר, הוספה או מחיקה
export function flip(box, change) {
  const at = new Map([...box.querySelectorAll('[data-id]')].map(e => [e.dataset.id, e.getBoundingClientRect().top])); change();
  box.querySelectorAll('[data-id]').forEach(e => { const was = at.get(e.dataset.id), now = e.getBoundingClientRect().top; if (was === undefined) play(e, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }]); else if (Math.abs(was - now) > 1 && Math.abs(was - now) < 1200) play(e, [{ transform: `translateY(${was - now}px)` }, { transform: 'none' }], { ms: T.view }); });
}
// אובייקט שממשיך ממקום למקום במקום להיעלם ולהופיע
export async function fly(node, from, to, o = {}) {
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(); node.classList.add('flyer'); document.body.append(node);
  Object.assign(node.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px' });
  await play(node, [{ transform: 'none' }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(${o.scale || .6})` }], { ms: o.ms || 600, ease: 'io' }); node.remove();
}

// ---------- תנועות החתימה של הסירה (ג'יסאפ) ----------
export const hop = (g, d = 0) => { const f = g && g.querySelector('.fg'); if (!f || calm()) return; gsap.timeline({ delay: d }).to(f, { scale: 1.12, y: -5, duration: .14, ease: 'power2.out', transformOrigin: '50% 40%' }).to(f, { scale: 1, y: 0, duration: .55, ease: 'elastic.out(1,.45)' }).to(g.querySelector('.hd'), { keyframes: { rotation: [0, -8, 7, -4, 0] }, duration: .65, transformOrigin: '50% 80%' }, 0); };
// הדמות קופצת מהמגבת אל המקום שלה, ואז כולם מגיבים. בזמן הזה שום רענון לא בונה את המסך מחדש
export async function board(look, a, pre, id, figure, shut) {
  const g = [...document.querySelectorAll('#boat .prs')].find(x => x.dataset.k === id); if (!g || calm()) return shut(); held++;
  const t = g.querySelector('.fg'), fs = g.querySelector('.fs'), rock = document.querySelectorAll('#boat .rock,#boat .float'), H = 240, W = H * 120 / 142, svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '-60 -42 120 142'); svg.setAttribute('class', 'flyer lead0'); svg.innerHTML = figure(look, { pose: 0 }); svg.querySelector('.fs').remove(); Object.assign(svg.style, { width: W + 'px', height: H + 'px', left: 0, top: 0, overflow: 'visible' });
  const M = t.getScreenCTM(), end = Math.hypot(M.a, M.b) * 142 / H, spin = Math.atan2(M.b, M.a) * 180 / Math.PI, mid = r => [r.left + r.width / 2 - W / 2, r.top + r.height / 2 - H / 2], [x0, y0] = mid(a), [x1, y1] = mid(t.getBoundingClientRect()), k0 = a.height / (H * 126 / 142);
  document.body.append(svg); t.style.opacity = 0; fs.style.opacity = 0; pre.style.visibility = 'hidden'; rock.forEach(e => { e.style.animationPlayState = 'paused'; });
  try {
  await new Promise(ok => gsap.timeline({ onComplete: ok }).set(svg, { x: x0, y: y0, scale: k0 }).add(() => { shut(); }, .08).to(svg, { x: x1, duration: 1.05, ease: 'sine.inOut' }, 0).to(svg, { y: Math.min(y0, y1) - 50, scale: k0 * 1.05, duration: .46, ease: 'power2.out' }, 0).to(svg, { y: y1, scale: end, duration: .59, ease: 'power2.in' }, .46).to(svg, { rotation: 360 + spin, duration: 1.05, ease: 'power1.inOut' }, 0));
  } finally { svg.remove(); t.style.opacity = ''; fs.style.opacity = ''; rock.forEach(e => { e.style.animationPlayState = ''; }); }
  hop(g); [...document.querySelectorAll('#boat .prs')].filter(x => x !== g).forEach((r, i) => hop(r, .1 + i * .045));
  await new Promise(r => setTimeout(r, 900)); held--; document.dispatchEvent(new Event('still'));
}
// ---------- סימון: מה שסומן מראה שסומן, ורק אחר כך זז ----------
export const pop = el => play(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.280)', offset: .35 }, { transform: 'scale(1)' }], { ms: 380 });
export function draw(svg) { const p = svg && svg.querySelector('path'); return p ? play(p, [{ strokeDasharray: '24 24', strokeDashoffset: 24 }, { strokeDasharray: '24 24', strokeDashoffset: 0 }], { ms: 260, ease: 'io' }) : null; }
export async function tick(b, on, word) {
  b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); const s = b.querySelector('small'), i = b.querySelector('.ic'), row = b.closest('.it'); if (s && word) s.textContent = word; if (row) row.classList.toggle('done', on);
  if (calm()) return; pop(i); if (!on) return void await new Promise(r => setTimeout(r, 180)); const r = document.createElement('i'); r.className = 'rip'; b.append(r); play(r, [{ transform: 'scale(.6)', opacity: .9 }, { transform: 'scale(2.100)', opacity: 0 }], { ms: 480 }).then(() => r.remove());
  if (row) play(row, [{ backgroundColor: '#D9F0E2' }, { backgroundColor: '#D9F0E2', offset: .5 }, {}], { ms: 800 }); await draw(i); await new Promise(r => setTimeout(r, 330));
}
// השורה נסגרת, והסמל שלה עף אל המסנן שאליו עברה
export async function leave(row, chip) {
  if (!row || calm()) return; const ic = row.querySelector('.pict,.av');
  if (chip && ic) { const a = ic.getBoundingClientRect(), b = chip.getBoundingClientRect(), c = ic.cloneNode(true); c.classList.add('flyer'); Object.assign(c.style, { left: a.left + 'px', top: a.top + 'px' }); document.body.append(c); ic.style.visibility = 'hidden'; const x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2; play(c, [{ transform: 'none' }, { transform: `translate(${x * .45}px,${y * .45 - 26}px) scale(1.150)`, offset: .45 }, { transform: `translate(${x}px,${y}px) scale(.35)`, opacity: .4 }], { ms: 520, ease: 'io' }).then(() => { c.remove(); pop(chip); }); await new Promise(r => setTimeout(r, 160)); }
  row.style.overflow = 'hidden'; row.style.minHeight = 0; await play(row, [{ height: row.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0, paddingBlock: 0 }], { ms: 340, ease: 'io', fill: 'forwards' });
}
// אימוג'י שעולה מהכפתור שנלחץ
export function burst(b, e) { if (calm() || !b) return; const r = b.getBoundingClientRect(); for (let i = 0; i < 4; i++) { const s = document.createElement('span'); s.className = 'flyer brst'; s.textContent = e; Object.assign(s.style, { left: r.left + r.width / 2 - 12 + 'px', top: r.top + 'px' }); document.body.append(s); s.animate([{ transform: 'scale(.5)', opacity: 1 }, { transform: `translate(${(i - 1.5) * 20}px,${-60 - i % 2 * 26}px) scale(1.150) rotate(${(i - 1.5) * 14}deg)`, opacity: 0 }], { duration: 720, delay: i * 40, easing: EASE.soft, fill: 'both' }).finished.then(() => s.remove(), () => s.remove()); } }
