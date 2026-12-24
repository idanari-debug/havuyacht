// האלבום: המסך, הצפייה, ההורדה ופס ההעלאה. הנתונים ב־drive.js, ההעלאה ב־uploads.js. בדגם הכל נשאר במכשיר.
import { CONFIG } from './config.js';
import { api } from './api.js';
import * as store from './store.js';
import * as D from './drive.js';
import * as up from './uploads.js';
import { $, esc, icon, toast, sheet, closeSheet, sheetOpen, ltr } from './ui.js';
// sample: דגם, או הסיור, שמציג נתוני דוגמה גם במצב האמיתי
const DEMO = CONFIG.mode === 'demo', sample = () => DEMO || store.staged(), START = '2027-06-12', END = '2027-06-19', DAY = 864e5;
let U = null, picks = null, wanted = '';   // picks: מה נבחר להורדה, או null כשלא בוחרים
const file = (accept, multiple) => { const i = document.createElement('input'); Object.assign(i, { type: 'file', accept, multiple, hidden: true, tabIndex: -1 }); document.body.append(i); return i; };
// ---------- הפריטים ----------
const local = new Map(), ART = ['#FFC42E,#F0432A,#0B7F9E', '#BFE6EC,#fff,#0A7488', '#FFB3C1,#FF6B4A,#17607A', '#0B3A46,#FFE3A6,#0A7488', '#A9DCF5,#FFC54A,#D5A067', '#F0432A,#FFC42E,#0B3A46'];
const art = k => { const [a, b, c] = ART[k].split(','); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="${a}" d="M0 0h100v100H0z"/><circle cx="${30 + k * 9}" cy="${38 + k % 3 * 6}" r="${15 + k * 2}" fill="${b}"/><path fill="${c}" d="M0 62h100v38H0z"/><path d="M${44 + k * 3} 30v36h-20zM${47 + k * 3} 24q18 20 16 42h-16zM${24 + k * 3} 69h44l-7 9H${31 + k * 3}z" fill="#fff"/></svg>`; };
const plus = n => new Date(Date.parse(START) + n * DAY).toISOString().slice(0, 10);
const items = () => sample() ? store.list('photo').filter(x => !x.local || local.has(x.id)).map(x => ({ id: x.id, cid: x.id, by: x.by, mime: x.mime || 'image/jpeg', size: x.size || 1, day: typeof x.day === 'number' ? plus(x.day) : x.day, taken: x.taken, at: x.at, art: x.local ? null : x.art })) : [...D.L.items.values()].filter(x => !x.gone);
const vid = x => x.mime.startsWith('video'), when = x => x.taken && x.taken.slice(0, 10) === x.day ? x.taken : x.day + 'T' + (x.at || '').slice(11, 19), before = x => x.day < START;
const get = k => items().find(x => x.cid === k);
const NAMES = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'], dm = d => ltr(+d.slice(8) + '.' + +d.slice(5, 7)), dayName = d => d < START || d > END ? dm(d) : `${NAMES[new Date(d + 'T12:00:00Z').getUTCDay()]}, ${dm(d)}`;
// היום האחרון למעלה, ובתוך היום לפי שעת הצילום. מה שלפני הטיול יחד, בסוף
function groups() {
  const m = new Map(); for (const x of items()) { const k = before(x) ? '' : x.day; m.has(k) ? m.get(k).push(x) : m.set(k, [x]); }
  return [...m].sort((a, b) => b[0].localeCompare(a[0])).map(([k, l]) => [k, l.sort((a, b) => (k ? 1 : -1) * (when(a).localeCompare(when(b)) || a.cid.localeCompare(b.cid)))]);
}
const count = l => { const v = l.filter(vid).length, p = l.length - v; return [p && (p === 1 ? 'תמונה אחת' : ltr(p) + ' תמונות'), v && (v === 1 ? 'סרטון אחד' : ltr(v) + ' סרטונים')].filter(Boolean).join(', '); };
// ---------- המסך ----------
const PLAY = '<i class="pv1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></i>';
// שכבת תמונה: הכתובת מגיעה מגוגל אחרי שהמסך כבר נבנה (hydrate), ולכן היא לא כתובה כאן
const shot = (x, n) => x.art != null ? art(x.art) : sample() ? vid(x) ? `<video src="${local.get(x.cid)}#t=0.1" muted playsinline preload="metadata"></video>` : `<img src="${local.get(x.cid)}" alt="">` : pend(x.id, x.day, n);
const pend = (id, day, n) => { const u = D.thumb(id, n); return `<img data-th="${id}" data-d="${day || ''}" data-n="${n}" alt="" ${u ? `src="${u}"` : ''}>`; };
// שער של סרטון בפיד
export const cover = id => sample() ? '' : pend(id, (D.byFile(id) || {}).day, 800);
const tile = (x, n) => { const on = picks && picks.has(x.cid); return `<button data-a="pic" data-k="${x.cid}" ${picks ? `aria-pressed="${on}"` : ''} aria-label="${vid(x) ? 'סרטון' : 'תמונה'} של ${esc(U.person(x.by).name)}">${shot(x, 400)}${vid(x) ? PLAY : ''}${n ? `<em>${n}</em>` : ''}${picks ? `<u>${on ? icon('check') : ''}</u>` : ''}</button>`; };
const dirUrl = () => `https://drive.google.com/drive/folders/${D.L.folder}`;
export function view(top, state) {
  const g = groups(), all = g.flatMap(x => x[1]), st = sample() ? 'on' : D.L.state, c = new Map(); for (const t of ['react', 'say']) for (const x of store.list(t)) c.set(x.of, (c.get(x.of) || 0) + 1);
  const open = !sample() && D.L.folder && /^[\w-]+$/.test(D.L.folder), ready = st === 'on';
  const bar = all.length && ready ? `<div class="albt">${picks ? `<b>${picks.size ? `נבחרו ${ltr(picks.size)}` : 'נוגעים במה שרוצים להוריד'}</b>` : `<button class="btn sm" data-a="albPick">בחירה להורדה</button>${!open ? '' : api.admin ? '<button class="btn sm" id="gdir" data-a="albDir">התיקייה בגוגל</button>' : `<a class="btn sm" id="gdir" href="${dirUrl()}" target="_blank" rel="noopener noreferrer">התיקייה בגוגל</a>`}`}</div>` : '';
  const body = st === 'broken' ? `<div class="card"><b>החיבור לגוגל נותק</b><p class="mut">${api.admin ? 'מה שכבר עלה שמור בתיקייה. מחברים שוב עם חשבון הטיול, וממשיכים מאותו מקום.' : 'מה שכבר עלה שמור. מי שמנהל את החבורה צריך לחבר שוב.'}</p>${api.admin ? '<button class="btn pri" data-a="albLink">לחבר שוב</button>' : ''}</div>`
    : st === 'off' ? U.blank('האלבום עוד לא מחובר', 'אחרי החיבור, התמונות והסרטונים של כולם יופיעו כאן.') : st === null ? store.S.online ? '<p class="note">האלבום נטען…</p>' : '<p class="note">האלבום ייטען כשתהיה קליטה</p>'
    : g.length ? g.map(([k, l]) => `<section class="alday"><div class="alh"><h2>${k ? dayName(k) : 'לפני הטיול'}</h2>${picks ? `<button class="btn sm" data-a="albDay" data-k="${k || 'pre'}">${l.every(x => picks.has(x.cid)) ? 'לבטל את כולם' : 'לבחור את כולם'}</button>` : `<small>${count(l)}</small>`}</div><div class="wall ${l.length < 3 ? 'few n' + l.length : ''}">${l.map(x => tile(x, c.get(x.cid))).join('')}</div></section>`).join('')
    : U.blank('האלבום עוד ריק', 'תמונות וסרטונים של כולם, מסודרים לפי הימים שבהם צולמו.');
  return `${top('album', 'אלבום', 'home', all.length ? `<p>${count(all)}</p>` : '')}<section class="sheetish">${state}${DEMO && !store.staged() ? '<p class="note">בדגם, מה שמוסיפים נשאר רק בטלפון הזה עד שסוגרים.</p>' : ''}${stopped()}${bar}${body}</section>${!ready ? '' : `<div class="dock ${picks ? 'two' : ''}">${picks ? `<button class="btn" data-a="albPick">ביטול</button><button class="btn pri" data-a="albGet" ${picks.size ? '' : 'disabled'}><span>להוריד${picks.size ? ' ' + ltr(picks.size) : ''}</span></button>` : '<button class="btn pri" data-a="upload">להוסיף תמונות וסרטונים</button>'}</div>`}`;
}
// קבצים שנעצרו וצריכים החלטה, לפי הסיבה. בלי שמות קבצים: האייפון משנה אותם
const why = () => { const m = new Map(); for (const x of up.status().stop) if (D.L.state !== 'broken' || !/^(grant|off)$/.test(x.kind || '')) m.has(x.stop) ? m.get(x.stop).push(x) : m.set(x.stop, [x]); return [...m]; };
const stopped = () => sample() ? '' : why().map(([t, l], i) => `<div class="card stopd"><b>${l.length === 1 ? 'קובץ אחד לא עלה' : ltr(l.length) + ' קבצים לא עלו'}</b><p>${esc(t)}</p><div class="two">${l[0].need ? '<button class="btn pri sm" data-a="upload">לבחור שוב</button>' : `<button class="btn pri sm" data-a="albAgain" data-k="${i}">לנסות שוב</button>`}<button class="btn sm" data-a="albDrop" data-k="${i}">לוותר</button></div></div>`).join('');
// ---------- תמונות מוקטנות: רק מה שקרוב למסך ----------
let seen = null; const again = new Map();
async function load(i, fresh) { const { th: id, d, n } = i.dataset; try { const u = await D.thumbFor(id, d, +n, fresh); if (!i.isConnected) return; if (u) { i.src = u; return; } } catch (e) {} const k = (again.get(id) || 0) + 1; again.set(id, k); if (i.isConnected && k < 14) setTimeout(() => i.isConnected && !i.getAttribute('src') && load(i, k > 1), Math.min(60000, 3000 * k)); }   // גוגל עוד מכינה אותה
export function hydrate(root) {
  if (sample()) return; if (seen) seen.disconnect(); const l = root.querySelectorAll('img[data-th]:not([src])'); if (!l.length) return;
  seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); load(e.target); } }), { root: root.querySelector('.view'), rootMargin: '900px' }); l.forEach(i => seen.observe(i));
}
// כתובת שפגה: מבקשים אחת חדשה, פעם אחת
export function missed(i) { i.removeAttribute('src'); if (i.dataset.x) return; i.dataset.x = 1; load(i, true); }
// ---------- צפייה ----------
// נגן אחד לכל הסרטונים כאן: אחרי נגיעה אחת האייפון מרשה לו קול גם בסרטון הבא
const W = document.createElement('video'); Object.assign(W, { playsInline: true, controls: true, preload: 'auto' }); W.setAttribute('playsinline', ''); let loud = false;
const srcOf = x => sample() ? local.get(x.cid) : D.media(x);
async function full(x, tick, sig, name) {
  if (!sample()) return D.fetchFile(x, tick, sig, name); name ||= D.nameOf(x); if (x.art == null) return new File([await (await fetch(local.get(x.cid))).blob()], name, { type: x.mime });
  const i = new Image(), c = document.createElement('canvas'); i.src = 'data:image/svg+xml,' + encodeURIComponent(art(x.art).replace('<svg', '<svg width="1200" height="1200"')); await i.decode(); c.width = c.height = 1200; c.getContext('2d').drawImage(i, 0, 0); return new File([await new Promise(r => c.toBlob(r, 'image/jpeg', .9))], name, { type: 'image/jpeg' });
}
// חלון השמירה של האייפון נפתח רק מיד אחרי נגיעה. לכן קודם מכינים, ואז לוחצים. מחזיר false אם סגרו בלי לשמור
async function keepFiles(l) {
  if (navigator.canShare && navigator.canShare({ files: l })) { try { await navigator.share({ files: l }); return true; } catch (e) { if (e.name === 'AbortError') return false; throw new Error('חלון השמירה לא נפתח. אפשר ללחוץ שוב'); } }
  for (const f of l) { const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); await D.wait(150); } return true;
}
const pc = (n, x) => Math.min(100, Math.round(n / x * 100)) + '%';
export function open(k) {
  const l = groups().flatMap(g => g[1]); let i = l.findIndex(x => x.cid === k); if (i < 0) return toast('זה כבר לא באלבום'); U.quiet();
  sheet(`<div class="strip" tabindex="0" aria-label="החלקה לצד עוברת לפריט הבא">${'<div class="slot"></div>'.repeat(l.length)}</div><div class="pinfo"></div><div class="prx"></div><div class="saybox"></div>${U.sayForm}`, p => {
    p.classList.add('dark', 'pvw'); const strip = $('.strip', p), slots = [...strip.children]; let job = null, held = null, urls = new Map(), t = 0, cur = -1;
    const stop = () => { if (W.isConnected || W.src) { W.pause(); W.remove(); W.removeAttribute('src'); W.load(); } };
    const start = n => { const x = l[n], s = slots[n]; stop(); loud = true; W.poster = ''; s.append(W); W.src = srcOf(x); s.classList.add('live'); const q = W.play(); if (q) q.catch(e => { if (e.name === 'NotAllowedError') { stop(); s.classList.remove('live'); } }); };
    W.onerror = () => { const s = W.parentElement; if (!s || !W.getAttribute('src')) return; stop(); s.classList.remove('live'); if (!s.querySelector('.nog')) s.insertAdjacentHTML('beforeend', '<p class="nog">הסרטון לא נפתח כאן. אפשר לנסות שוב, או להוריד אותו</p>'); };
    const fill = n => { const x = l[n], s = slots[n]; if (!s || s.firstChild) return; s.innerHTML = `<div class="ph">${shot(x, 1600)}</div>${vid(x) ? `<button class="bigv" aria-label="ניגון">${PLAY}</button>` : ''}`; const im = $('img[data-th]', s); if (!im) return; const low = D.thumb(x.id, 400); if (low) $('.ph', s).style.backgroundImage = `url("${low}")`; if (!im.getAttribute('src')) load(im);
      // תמונה חדשה שגוגל עוד לא הקטינה: מביאים את המקור
      if (!vid(x)) setTimeout(async () => { if (!s.isConnected || im.getAttribute('src') || !im.isConnected || n !== cur) return; try { const f = await D.fetchFile(x); if (!im.isConnected) return; const u = URL.createObjectURL(f); urls.set(n, u); im.src = u; } catch (e) {} }, 2500); };
    const empty = n => { slots[n].innerHTML = ''; slots[n].classList.remove('live'); if (urls.has(n)) { URL.revokeObjectURL(urls.get(n)); urls.delete(n); } };
    const rx = () => { $('.prx', p).innerHTML = U.reacts(l[i].cid); };
    const draw = () => {
      const x = l[i], mine = x.by === U.me(), r = !sample() && vid(x) && U.reelOf(x.id), tm = x.taken && x.taken.slice(0, 10) === x.day ? ', ' + ltr(x.taken.slice(11, 16)) : '';
      $('.pinfo', p).innerHTML = `<div class="ln1">${U.face(U.person(x.by).look, 40)}<span class="bodyb"><b>${U.who(x.by)}</b><small>${before(x) ? 'לפני הטיול, ' : ''}${dayName(x.day)}${tm}</small></span><small class="nn">${ltr(`${i + 1} / ${l.length}`)}</small></div><div class="acts"><button class="btn sm pri" data-o="get">להוריד</button>${!sample() && vid(x) ? `<button class="btn sm" data-o="feed">${r ? 'לראות בפיד' : 'להוסיף לפיד'}</button>` : ''}${mine ? '<button class="btn sm" data-o="day">ליום אחר</button><button class="btn sm" data-o="del">מחיקה</button>' : ''}</div>`;
      rx(); $('.sayf', p).t.value = ''; $('.sayf .btn', p).textContent = 'שליחה'; delete $('.saybox', p).dataset.h; U.sayBind(p, x.cid, null);
    };
    const show = n => { if (n === cur || !l[n]) return; if (job) job.abort(); job = held = null; stop(); if (cur >= 0) { slots[cur].classList.remove('live'); } cur = i = n; for (let q = 0; q < l.length; q++) if (Math.abs(q - n) < 2) fill(q); else if (slots[q].firstChild) empty(q); draw(); if (loud && vid(l[n])) start(n); };
    const at = () => Math.round(Math.abs(strip.scrollLeft) / (strip.clientWidth || 1)), go = (n, b) => strip.scrollTo({ left: -n * strip.clientWidth, behavior: b });
    strip.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => show(at()), 90); }, { passive: true }); strip.onkeydown = e => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d && l[i + d]) { e.preventDefault(); go(i + d, 'smooth'); } };
    strip.scrollLeft = -i * strip.clientWidth; loud = false; show(i); if (vid(l[i])) start(i);   // נכנסו בלחיצה, ולכן הסרטון מתחיל מיד עם קול
    strip.onclick = e => { const b = e.target.closest('.bigv'); if (b) { const s = b.closest('.slot'), n = $('.nog', s); if (n) n.remove(); start(slots.indexOf(s)); } };
    $('.prx', p).onclick = async e => { const b = e.target.closest('[data-a=react]'); if (b) { await U.react(b.dataset.k); rx(); } };
    $('.pinfo', p).onclick = async e => { const b = e.target.closest('[data-o]'), x = l[i]; if (!b) return; const o = b.dataset.o;
      if (o === 'get') { if (held) { try { if (await keepFiles([held])) { b.textContent = 'נשמר'; held = null; } } catch (y) { toast(y.message); } return; } if (job) { job.abort(); job = null; b.textContent = 'להוריד'; return; }
        const j = job = new AbortController(); b.textContent = 'רגע…'; try { const f = await full(x, n => { if (job === j) b.textContent = `${pc(n, x.size)}, לעצור`; }, j.signal); if (job !== j) return; held = f; b.textContent = 'לשמור לטלפון'; b.classList.add('hot'); } catch (y) { if (y.name !== 'AbortError') toast(y.message); if (job === j) b.textContent = 'להוריד'; } finally { if (job === j) job = null; } return; }
      if (o === 'feed') { const r = U.reelOf(x.id); await closeSheet(); return r ? U.toReel(r.id) : U.newReel(x); }
      if (o === 'del') { await closeSheet(); return del(x); }
      if (o === 'day') { await closeSheet(); toDay(x); }
    };
    p._bye = () => { if (job) job.abort(); clearTimeout(t); stop(); urls.forEach(u => URL.revokeObjectURL(u)); W.onerror = null; };
  });
  const p = $('#sheet .panel');
  new MutationObserver((_, o) => { if (!p.isConnected) { o.disconnect(); p._bye(); } }).observe($('#sheet'), { childList: true });
}
async function del(x) {
  if (DEMO) { await store.remove(x.cid); return toast('נמחק', () => store.restore(x.cid)); }
  const r = U.reelOf(x.id), own = r && r.by === U.me(); try { await D.call('del', { id: x.id }); } catch (e) { return toast(e.message); }
  D.put({ ...x, gone: new Date().toISOString() }); if (own) await store.remove(r.id); toast(own ? 'נמחק מהאלבום ומהפיד' : 'נמחק. נשמר בסל המחזור', async () => { await undel(x.cid); if (own) await store.restore(r.id); });
}
export async function undel(k) { const x = D.L.items.get(k); if (!x) return; try { await D.call('undel', { id: x.id }); await D.sync(); toast('שוחזר'); } catch (e) { toast(e.message); } }
// מה שמחקתי מהאלבום בחודש האחרון, לסל המחזור
export const bin = () => sample() ? [] : [...D.L.items.values()].filter(x => x.gone && x.by === U.me() && Date.now() - Date.parse(x.gone) < 29 * DAY).sort((a, b) => b.gone.localeCompare(a.gone));
function toDay(x) {
  const l = [['', 'לפני הטיול'], ...Array.from({ length: 8 }, (_, n) => [plus(n), dayName(plus(n))])], on = before(x) ? '' : x.day;
  sheet(`<h2>לאיזה יום?</h2><div class="chips">${l.map(([v, n]) => `<button data-v="${v}" aria-pressed="${v === on}">${n}</button>`).join('')}</div>`, p => { p.onclick = async e => { const b = e.target.closest('[data-v]'); if (!b) return; const v = b.dataset.v; await closeSheet(); if (v === on) return; const day = v || plus(-1);
    if (DEMO) await store.save({ id: x.cid, day }); else { try { await D.call('move', { id: x.id, day }); } catch (y) { return toast(y.message); } D.put({ ...x, day }); } toast('עבר ל' + (v ? '־' + +v.slice(8) + '.' + +v.slice(5, 7) : 'לפני הטיול')); }; });
}
// ---------- הורדה של כמה יחד ----------
// הכל עובר דרך הזיכרון של הטלפון, ולכן מחלקים למנות. סרטון גדול הוא מנה לבד
const BATCH = 120e6, MANY = 25;
function bulk() {
  const l = groups().flatMap(g => g[1]).filter(x => picks.has(x.cid)), sets = []; let s = 0; for (const x of l) { const g = sets[sets.length - 1]; if (!g || s + +x.size > BATCH || g.length >= MANY) { sets.push([x]); s = +x.size; } else { g.push(x); s += +x.size; } }
  let n = 0, saved = 0, job = null, ready = null; const c = {}; l.forEach(x => { x._n = c[x.day] = (c[x.day] || 0) + 1; });
  sheet('<h2>הורדה לטלפון</h2><div class="gt"></div>', p => {
    const box = $('.gt', p), many = sets.length > 1;
    const draw = (t, h, w) => { box.innerHTML = `<p class="mut">${t}</p>${w == null ? '' : `<div class="prog" aria-hidden="true"><i style="width:${w}%"></i></div>`}${h}`; };
    const next = async () => {
      if (n >= sets.length) { draw(saved === l.length ? `הכל נשמר: ${count(l)}.` : `נשמרו ${ltr(saved)} מתוך ${ltr(l.length)}.`, '<button class="btn pri" data-x>סגירה</button>'); if (picks) { picks = null; U.render(); } return; }
      const g = sets[n], j = job = new AbortController(), sum = g.reduce((a, x) => a + +x.size, 0), out = []; let had = 0; const head = many ? `חלק ${ltr(n + 1)} מתוך ${ltr(sets.length)}. ` : '';
      draw(head + 'מכינים את הקבצים. לא לסגור את האפליקציה.', '<button class="btn" data-x>ביטול</button>', 0); const w = $('.prog i', box);
      try { for (const x of g) { out.push(await full(x, k => { if (w) w.style.width = pc(had + k, sum); }, j.signal, D.nameOf(x, x._n))); had += +x.size; } }
      catch (e) { if (e.name === 'AbortError') return; return draw(head + esc(e.message), '<button class="btn pri" data-r>לנסות שוב</button><button class="btn" data-x>ביטול</button>'); }
      if (!p.isConnected) return; ready = out; draw(head + `מוכן: ${count(g)}.${n ? '' : ' בחלון שנפתח בוחרים שמירה.'}`, `<button class="btn hot" data-s>לשמור לטלפון</button>`, 100);
    };
    p.onclick = async e => { if (e.target.closest('[data-x]')) return closeSheet(); if (e.target.closest('[data-r]')) return next(); const b = e.target.closest('[data-s]'); if (!b || b.disabled || !ready) return; b.disabled = true; try { if (await keepFiles(ready)) { saved += ready.length; ready = null; n++; return next(); } } catch (y) { toast(y.message); } b.disabled = false; };
    p._bye = () => { if (job) job.abort(); ready = null; }; next();
  }, () => { if (job) job.abort(); ready = null; });
}
// ---------- חיבור מחדש לגוגל, רק למי שמנהל ----------
function link() {
  sheet('<h2>לחבר את האלבום</h2><div class="gt"><p class="mut">רגע…</p></div>', async p => {
    const box = $('.gt', p), back = async () => { if (!p.isConnected) return document.removeEventListener('visibilitychange', back); if (document.hidden) return; await D.sync(); if (D.L.state === 'on' && p.isConnected) { await closeSheet(); toast('האלבום מחובר'); } };
    try { const { url } = await D.call('start'); if (!/^https:\/\/accounts\.google\.com\//.test(url)) throw new Error('משהו לא הצליח'); if (!p.isConnected) return; box.innerHTML = `<p class="mut">מאשרים בגוגל עם חשבון הטיול, וחוזרים לכאן. האפליקציה רואה רק קבצים שהיא עצמה העלתה.</p><a class="btn pri" href="${esc(url)}" target="_blank" rel="noopener">לאשר בגוגל</a><p class="hint">האישור תקף לרבע שעה.</p>`; document.addEventListener('visibilitychange', back); }
    catch (e) { box.innerHTML = `<p class="err">${esc(e.message)}</p>`; }
  });
}
// התיקייה עצמה, ומי יכול לפתוח אותה. רק למי שמנהל
function dir() {
  sheet('<h2>התיקייה בגוגל</h2><div class="gt"></div>', p => {
    const draw = () => { const on = D.L.opened; $('.gt', p).innerHTML = `<div class="rows"><button class="it" data-w aria-pressed="${on}"><span class="bodyb"><b>פתוחה לכל מי שיש לו קישור</b><small>${on ? 'כל החברים רואים את הכפתור לתיקייה. צפייה והורדה בלבד' : 'סגורה. נפתחת רק עם חשבון הטיול'}</small></span><i class="sw ${on ? 'on' : ''}"></i></button></div><p class="hint">מי שהקישור מגיע אליו רואה את כל התמונות, גם אם הוא לא מהחבורה. אפשר לסגור בכל רגע.</p><a class="btn pri" href="${dirUrl()}" target="_blank" rel="noopener noreferrer">לפתוח את התיקייה</a>`; };
    draw(); p.onclick = async e => { const b = e.target.closest('[data-w]'); if (!b || b.disabled) return; b.disabled = true; const on = !D.L.opened; try { await D.call('share', { on }); D.L.opened = on; toast(on ? 'התיקייה פתוחה למי שיש לו קישור' : 'התיקייה סגורה'); } catch (y) { toast(y.message); } if (p.isConnected) draw(); D.sync(); };
  });
}
export const broken = () => !sample() && api.admin && D.L.state === 'broken';
// ---------- פס ההעלאה: מעל התפריט, בכל מסך ----------
const strip = document.createElement('button'); strip.id = 'upbar'; strip.hidden = true; strip.innerHTML = '<i></i><span role="status"></span>'; document.body.append(strip); strip.onclick = () => { if (!sheetOpen()) U.go(); };
function drawBar() {
  const s = up.status(), n = ltr(s.left), t = { copy: `שומרים בטלפון, ${ltr(s.total)} קבצים. לא לסגור עדיין`, up: s.tight ? `עולה ${ltr(s.went)} מתוך ${ltr(s.total)}. לא לסגור, אין מקום פנוי בטלפון` : `עלו ${ltr(s.went)} מתוך ${ltr(s.total)}`, off: s.left === 1 ? 'אין קליטה. קובץ אחד מחכה וימשיך לבד' : `אין קליטה. ${n} קבצים מחכים וימשיכו לבד`, done: s.last === 1 ? 'הגיע לאלבום' : `${ltr(s.last)} קבצים הגיעו לאלבום`, stop: s.stop.length === 1 ? 'קובץ אחד לא עלה. לפרטים' : `${ltr(s.stop.length)} קבצים לא עלו. לפרטים` }[s.st];
  const on = !!t && U.main(); strip.hidden = !on; document.documentElement.classList.toggle('upping', on); if (!on) return; strip.dataset.st = s.st; if (strip._t !== t) { strip._t = t; strip.lastChild.innerHTML = t; } strip.firstChild.style.transform = `scaleX(${s.st === 'done' ? 1 : s.st === 'stop' ? 0 : s.part})`;
}
let was = ''; const upd = () => { drawBar(); const w = JSON.stringify(why().map(([t, l]) => [t, l.length])); if (w !== was) { was = w; U.album() && U.render(); } };
export { drawBar as bar };
// ---------- מה קרה, ופתיחה מהתראה ----------
// שורה אחת לכל אדם ושעה, ולא שורה לכל תמונה
export function news() { const m = new Map(); if (!sample()) for (const x of items()) { const k = x.by + (x.at || '').slice(0, 13), o = m.get(k); if (o) { o.l.push(x); if (x.at > o.at) o.at = x.at; } else m.set(k, { by: x.by, at: x.at, l: [x] }); } return [...m.values()].map(o => [o, `${count(o.l)} לאלבום`, 'album']); }
export const nameOf = k => { const x = get(k); return x && (vid(x) ? 'סרטון באלבום' : 'תמונה באלבום'); };
export async function want(k) { if (!get(k) && !DEMO) await D.sync(); if (!get(k)) return false; U.go(); setTimeout(() => open(k), 350); return true; }
export const playable = r => /^drive:/.test(r.vid || '') ? D.media({ id: r.vid.slice(6), size: r.size, mime: r.mime }) : '';
export const gone = id => { if (sample() || !D.L.since) return false; const x = D.byFile(id); return !x || !!x.gone; };
// ---------- פעולות ----------
// סימון בלי לבנות את המסך מחדש, כדי שהתמונות לא יהבהבו
function mark() {
  document.querySelectorAll('.wall [data-a=pic]').forEach(b => { const on = picks.has(b.dataset.k); if (b.getAttribute('aria-pressed') !== String(on)) { b.setAttribute('aria-pressed', on); $('u', b).innerHTML = on ? icon('check') : ''; } });
  for (const b of document.querySelectorAll('[data-a=albDay]')) b.textContent = [...b.closest('.alday').querySelectorAll('[data-a=pic]')].every(x => picks.has(x.dataset.k)) ? 'לבטל את כולם' : 'לבחור את כולם';
  const g = $('[data-a=albGet]'); g.disabled = !picks.size; g.innerHTML = `<span>להוריד${picks.size ? ' ' + ltr(picks.size) : ''}</span>`; $('.albt b').innerHTML = picks.size ? `נבחרו ${ltr(picks.size)}` : 'נוגעים במה שרוצים להוריד';
}
const picker = file('image/*,video/*', true);
const addDemo = async l => { for (const f of l) { const id = store.uid(), n = Math.floor((Date.now() - Date.parse(START)) / DAY); local.set(id, URL.createObjectURL(f)); await store.save({ id, by: U.me(), at: new Date().toISOString(), type: 'photo', local: 1, mime: f.type || 'image/jpeg', size: f.size, day: Math.min(7, Math.max(-1, n)) }); } toast(l.length === 1 ? 'נוסף לאלבום' : l.length + ' פריטים נוספו'); };
export const acts = {
  upload() { picker.onchange = () => { const l = [...picker.files]; picker.value = ''; if (l.length) DEMO ? addDemo(l) : up.add(l).catch(e => toast(e.message)); }; picker.click(); },
  pic(k) { if (!picks) return open(k); picks.has(k) ? picks.delete(k) : picks.add(k); mark(); },
  albPick() { picks = picks ? null : new Set(); U.render(); },
  albDay(k) { const l = (groups().find(g => (g[0] || 'pre') === k) || [, []])[1], all = l.every(x => picks.has(x.cid)); l.forEach(x => all ? picks.delete(x.cid) : picks.add(x.cid)); mark(); },
  albGet() { if (picks && picks.size) bulk(); }, albLink() { link(); }, albDir() { dir(); },
  albAgain(k) { const g = why()[+k]; if (g) up.again(g[1]); }, async albDrop(k) { const g = why()[+k]; if (g) { await up.drop(g[1]); toast('ירדו מהרשימה'); } }
};
export const leave = () => { picks = null; };
let late = 0; const soon = () => { late ||= setTimeout(() => { late = 0; if (U.shows()) U.draw(); }, 900); };
export function setup(x) {
  U = x; if (DEMO) return; D.onList(() => { if (D.L.state === 'on') up.relink(); soon(); }); up.onUp(upd); up.onArrive(U.arrive);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && U.main()) D.sync(); }); addEventListener('online', () => D.sync());
  setInterval(() => { if (!document.hidden && U.main() && U.album() && !sheetOpen()) D.sync(); }, 30000);
}
export const enter = async () => { if (DEMO) return; await D.start(U.me()); await up.start(); D.sync(); };
export const sync = () => DEMO || D.sync(); export const forget = () => DEMO || D.forget(); export const fragile = () => !DEMO && up.fragile(); export const send = (f, reel) => up.add([f], reel); export const linked = () => sample() || D.L.state === 'on';
