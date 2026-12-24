// רכיבי ממשק: הודעה, חלון תחתון, אישור, סידור בגרירה. כל טקסט שמגיע ממשתמש או מהשרת עובר esc.
import { play, T } from './motion.js';
import { S } from './sound.js';
export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// מספר, טווח או קוד בתוך עברית: שומר על הסדר שלו
export const ltr = s => `<bdi dir="ltr">${esc(s)}</bdi>`;
// סכום: רק המספר נעול לכיוון, והסימן יושב משמאלו כמו שכותבים בעברית
export const nis = n => `<span class="nis">${ltr(Number(n).toLocaleString('he-IL', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }))} ₪</span>`;
const P = { pen: 'M4.500 19.500l1-4L16 5l3 3L8.500 18.500zM13.500 7.500l3 3', plus: 'M12 5v14M5 12h14', gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4', back: 'M9 6l6 6-6 6', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01', check: 'M5 12.5l4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6L6 18' };
export const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
let tt;
export function toast(msg, undo) {
  const t = $('#toast'); clearTimeout(tt); t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button>ביטול</button>' : ''}`; t.classList.add('show');
  if (undo) $('button', t).onclick = () => { t.classList.remove('show'); undo(); };
  tt = setTimeout(() => t.classList.remove('show'), undo ? 6000 : 3200);
}
let onShut = null, last = null;
export const sheetOpen = () => !!$('#sheet').firstChild;
export function sheet(html, bind, shut) {
  const h = $('#sheet'), was = sheetOpen(); if (!was) last = document.activeElement; onShut = shut || null;
  h.innerHTML = `<div class="scrim"></div><div class="panel" role="dialog" aria-modal="true" tabindex="-1"><div class="grab"></div>${html}</div>`;
  const p = $('.panel', h); $('.scrim', h).onclick = () => closeSheet(); document.documentElement.classList.add('has-sheet');
  if (!was) { S.sail(1, .6); document.documentElement.classList.add('deep'); play($('.scrim', h), [{ opacity: 0 }, { opacity: 1 }], { ms: T.sheet }); play(p, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { ms: T.sheet }); }
  p.focus({ preventScroll: true }); pull(p); bind && bind(p); return p;
}
export async function closeSheet() {
  const h = $('#sheet'), p = $('.panel', h); if (!p || p.dataset.out) return; p.dataset.out = 1; const f = onShut; onShut = null;
  const from = p.style.transform || 'none'; S.sail(0, .6); document.documentElement.classList.remove('deep');
  play($('.scrim', h), [{ opacity: 1 }, { opacity: 0 }], { fill: 'forwards' }); await play(p, [{ transform: from }, { transform: 'translateY(100%)' }], { ease: 'io', ms: 260, fill: 'forwards' });
  if (p.isConnected) { h.innerHTML = ''; document.documentElement.classList.remove('has-sheet'); last && last.isConnected && last.focus({ preventScroll: true }); }
  f && f(); document.dispatchEvent(new Event('still'));
}
// סגירה מיידית, בלי תנועה ובלי מה שקורה בסגירה רגילה. לסיור בלבד
export function dropSheet() { const h = $('#sheet'); onShut = null; h.innerHTML = ''; document.documentElement.classList.remove('has-sheet', 'deep'); clearTimeout(tt); $('#toast').classList.remove('show'); }
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#tour')) closeSheet(); });
function pull(p) { // משיכה מטה סוגרת
  let y0 = null, dy = 0; const g = $('.grab', p);
  g.onpointerdown = e => { y0 = e.clientY; dy = 0; g.setPointerCapture(e.pointerId); };
  g.onpointermove = e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); p.style.transform = `translateY(${dy}px)`; };
  g.onpointerup = g.onpointercancel = () => { if (y0 === null) return; y0 = null; if (dy > 90) closeSheet(); else { const f = p.style.transform; p.style.transform = ''; play(p, [{ transform: f || 'none' }, { transform: 'none' }]); } };
}
export const confirmSheet = (title, text, yes, danger) => new Promise(res => { let ok = false; sheet(`<h2>${esc(title)}</h2><p class="mut">${esc(text)}</p><div class="btns"><button class="btn ${danger ? 'bad' : 'pri'}" data-yes>${esc(yes)}</button><button class="btn" data-no>ביטול</button></div>`, p => { $('[data-yes]', p).onclick = () => { ok = true; closeSheet(); }; $('[data-no]', p).onclick = () => closeSheet(); }, () => res(ok)); });
// סידור בגרירה לפי ידית. מזיז רק את הפריט, השכנים מחליקים, ובסוף מוחזר הסדר החדש
export let sorting = false;
export function sortable(box, done) {
  box.querySelectorAll('[data-grip]').forEach(g => {
    g.onpointerdown = e => {
      e.preventDefault(); const it = g.closest('[data-id]'), all = [...box.querySelectorAll('[data-id]')], from = all.indexOf(it), hs = all.map(x => x.getBoundingClientRect()), y0 = e.clientY, sc = box.closest('.view') || document.scrollingElement, s0 = sc.scrollTop; let to = from, y = y0, raf;
      sorting = true; it.classList.add('drag'); g.setPointerCapture(e.pointerId); const step = hs[from].height;
      const place = () => { const d = y - y0 + sc.scrollTop - s0, mid = hs[from].top + step / 2 + d; it.style.transform = `translateY(${d}px)`; to = from; hs.forEach((r, i) => { const m = r.top + r.height / 2; if (i > from && mid > m) to = i; if (i < from && mid < m) to = Math.min(to, i); }); all.forEach((x, i) => { if (x !== it) x.style.transform = i > from && i <= to ? `translateY(${-step}px)` : i < from && i >= to ? `translateY(${step}px)` : ''; }); };
      const edge = () => { const b = innerHeight; if (y < 90) sc.scrollTop -= 8; else if (y > b - 90) sc.scrollTop += 8; place(); raf = requestAnimationFrame(edge); }; raf = requestAnimationFrame(edge);
      g.onpointermove = m => { y = m.clientY; };
      const end = ok => { cancelAnimationFrame(raf); g.onpointermove = g.onpointerup = g.onpointercancel = null; all.forEach(x => { x.style.transition = 'none'; x.style.transform = ''; }); it.classList.remove('drag'); if (ok && to !== from) { const ids = all.map(x => x.dataset.id); ids.splice(to, 0, ids.splice(from, 1)[0]); const ref = to > from ? all[to].nextSibling : all[to]; box.insertBefore(it, ref); sorting = false; done(ids); } sorting = false; requestAnimationFrame(() => all.forEach(x => { x.style.transition = ''; })); document.dispatchEvent(new Event('still')); };
      g.onpointerup = () => { place(); end(true); }; g.onpointercancel = () => end(false);
    };
  });
}
// שמירת קובץ. באייפון חלון השיתוף הוא הדרך הבטוחה להגיע ל"קבצים"
export async function saveFile(name, text, type = 'application/json') {
  const f = new File([text], name, { type });
  if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
}
// בלי סינון סוגים: האייפון מאפיר קבצים תקינים. את הסוג בודקים לפי התוכן
export const pickFile = () => new Promise(r => { const i = document.createElement('input'); i.type = 'file'; i.hidden = true; document.body.append(i); const end = f => { i.remove(); r(f); }; i.onchange = () => end(i.files[0] || null); i.oncancel = () => end(null); i.click(); });
