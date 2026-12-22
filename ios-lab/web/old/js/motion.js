// שפת התנועה: ארבע עקומות עם שמות, ומשכי זמן קבועים. כל תנועה באפליקציה משתמשת רק בהן, ולכן הכל מרגיש כמו מוצר אחד.
// לתנועת חתימה (מפה, טקס, אובייקט מרכזי) מפעילים את הסקיל "במאי התנועה". הקובץ הזה הוא רק הבסיס היומיומי.
export const EASE = { soft: 'cubic-bezier(.22,1,.36,1)', io: 'cubic-bezier(.65,0,.1,1)', inn: 'cubic-bezier(.5,0,.85,.35)', spring: 'cubic-bezier(.3,1.35,.5,1)' };
export const T = { tap: 120, small: 220, view: 320, sheet: 420 };
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let held = 0;
export const moving = () => held > 0;   // בזמן תנועה לא מרנדרים מחדש, אחרת הרענון חותך אותה
export async function play(el, frames, o = {}) {
  if (!el) return; held++;
  try { await el.animate(frames, { duration: calm() ? 1 : o.ms || T.small, easing: EASE[o.ease || 'soft'], fill: o.fill || 'none', delay: calm() ? 0 : o.delay || 0 }).finished; } catch (e) {} finally { held--; document.dispatchEvent(new Event('still')); }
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
