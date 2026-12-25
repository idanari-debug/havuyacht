// האלבום: המסך, הצפייה, ההורדה ופס ההעלאה. הנתונים ב־drive.js, ההעלאה ב־uploads.js. בדגם הכל נשאר במכשיר.
import { CONFIG } from './config.js';
import { api } from './api.js';
import * as store from './store.js';
import * as D from './drive.js';
import * as up from './uploads.js';
import { $, esc, icon, toast, sheet, closeSheet, sheetOpen, confirmSheet, ltr } from './ui.js';
// sample: דגם, או הסיור, שמציג נתוני דוגמה גם במצב האמיתי
const DEMO = CONFIG.mode === 'demo', sample = () => DEMO || store.staged(), START = '2027-06-12', END = '2027-06-19', DAY = 864e5;
let U = null, picks = null, wanted = '';   // picks: מה נבחר, או null כשלא בוחרים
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
const pend = (id, day, n) => { const u = D.thumb(id, n); return `<img data-th="${id}" data-d="${day || ''}" data-n="${n}" alt="" ${u ? `class="had" src="${u}"` : ''}>`; };
// שער של סרטון בפיד
export const cover = id => sample() ? '' : pend(id, (D.byFile(id) || {}).day, 800);
// ---------- הקיר: שורות לפי הפרופורציות האמיתיות של כל תמונה, בלי לחתוך ראשים ----------
const SHAPES = [.75, 1.4, .8, 1, 1.33, .72], ratio = x => Math.min(1.9, Math.max(.56, (x.art != null ? SHAPES[x.art] : D.shape(x.id).r) || (vid(x) ? .5625 : .75)));
const secs = x => { const s = sample() ? 0 : D.shape(x.id).s; return s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : ''; };
// מחלק לשורות של עד ארבע, כך שהגובה נשאר נעים. השורה הראשונה בכל יום גדולה יותר
function rows(l) {
  const W = innerWidth >= 700 && innerHeight >= 560 ? Math.max(1, innerWidth / 560) : 1;   // מסך רחב: יותר תמונות בשורה, באותו גובה
  const R = l.map(ratio), best = [0], cut = [0];
  for (let i = 1; i <= l.length; i++) { best[i] = Infinity; for (let k = 1, s = 0; k <= Math.min(4 * Math.ceil(W), i); k++) { s += R[i - k]; const c = best[i - k] + Math.log(s / ((i === k ? 1.45 : 2.1) * W)) ** 2 + (k === 1 ? .12 : 0); if (c < best[i]) { best[i] = c; cut[i] = k; } } }
  const out = []; for (let i = l.length; i > 0; i -= cut[i]) out.unshift([l.slice(i - cut[i], i), R.slice(i - cut[i], i)]); return out;
}
const wall = (l, c) => `<div class="wall">${rows(l).map(([g, R]) => `<div class="jr" style="aspect-ratio:${Math.max(innerWidth >= 700 && innerHeight >= 560 ? innerWidth / 420 : .86, R.reduce((a, b) => a + b, 0)).toFixed(3)}">${g.map((x, i) => tile(x, c.get(x.cid), R[i])).join('')}</div>`).join('')}</div>`;
const tile = (x, c, r) => { const on = picks && picks.has(x.cid); return `<button data-a="pic" data-k="${x.cid}" style="flex:${r} 1 0" ${picks ? `aria-pressed="${on}"` : ''} aria-label="${vid(x) ? 'סרטון' : 'תמונה'} של ${esc(U.person(x.by).name)}">${shot(x, 800)}${vid(x) ? `<i class="dur">${PLAY}${ltr(secs(x))}</i>` : ''}${c ? `<em>${[...c.e].slice(0, 2).join('')}<b>${c.n}</b></em>` : ''}${picks ? `<u>${on ? icon('check') : ''}</u>` : ''}</button>`; };
// תגובות לכל פריט: כמה, ואילו אימוג׳י
function loved() { const m = new Map(), o = k => m.get(k) || m.set(k, { n: 0, e: new Set() }).get(k); for (const x of store.list('react')) if (x.e !== 'in') { const c = o(x.of); c.n++; c.e.add(x.e); } for (const x of store.list('say')) { const c = o(x.of); c.n++; if (!c.e.size) c.e.add('💬'); } for (const c of m.values()) if (c.e.size > 1) c.e.delete('💬'); return m; }
const top5 = (l, c) => [...l].sort((a, b) => (c.get(b.cid)?.n || 0) - (c.get(a.cid)?.n || 0) || vid(a) - vid(b) || when(b).localeCompare(when(a)) || a.cid.localeCompare(b.cid));
// ראש המסך: התמונות של החבורה עצמה, מתחלפות לאט
const hero = (l, c) => { const n = l.length >= 5 ? 5 : l.length >= 3 ? 3 : 1; return `<div class="acov c${n}" aria-hidden="true">${top5(l, c).slice(0, n).map((x, i) => `<div style="--i:${i}">${shot(x, 1200)}</div>`).join('')}</div>`; };
const crowd = l => { const w = [...new Set(l.map(x => x.by))]; return `<span class="crowd" role="img" aria-label="צולמו על ידי ${w.length === 1 ? esc(U.person(w[0]).name) : w.length}">${w.slice(0, 5).map(k => U.face(U.person(k).look, 30)).join('')}${w.length > 5 ? `<b>${ltr('+' + (w.length - 5))}</b>` : ''}</span>`; };
// ---------- בחירה מרובה ----------
const flat = () => groups().flatMap(g => g[1]), chosen = () => flat().filter(x => picks && picks.has(x.cid)), own = l => l.filter(x => x.by === U.me());
const mb = l => { const n = l.reduce((a, x) => a + +x.size, 0) / 1e6; return n < .1 ? '' : n >= 1000 ? `${ltr((n / 1000).toFixed(1))} ג״ב` : `${ltr(Math.max(1, Math.round(n)))} מ״ב`; };
const QUICK = { all: ['הכל', () => true], mine: ['מה שהעליתי', x => x.by === U.me()], vid: ['סרטונים', vid], pic: ['תמונות', x => !vid(x)] };
const quick = () => { const a = flat(); return Object.entries(QUICK).map(([k, [n, f]]) => { const l = a.filter(f); return !l.length || k !== 'all' && l.length === a.length ? '' : `<button class="btn sm" data-a="albQuick" data-k="${k}" aria-pressed="${l.every(x => picks.has(x.cid))}">${n}</button>`; }).join(''); };
const PIC = { get: 'M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14', day: 'M5 6h14v14H5zM5 10.500h14M9 3.500V7M15 3.500V7', del: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13' }, pico = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${PIC[k]}"/></svg>`;
// הפס התחתון בזמן בחירה: כמה, מה המשקל, ומה אפשר לעשות. להעביר ולמחוק אפשר רק את מה שהעליתי
let doing = '';
function pickBar() {
  const l = chosen(), m = own(l), act = (a, i, n, on) => `<button class="pa ${i}" data-a="${a}" ${on && !doing ? '' : 'disabled'}>${pico(i)}<span>${n}</span></button>`, size = mb(l);
  return `<div class="albt pkl"><button class="ib" data-a="albPick" aria-label="סיום הבחירה">${icon('x')}</button><span><b role="status">${doing || (l.length === 1 ? 'נבחר פריט אחד' : l.length ? `נבחרו ${ltr(l.length)}` : 'נוגעים, או מחליקים על כמה ברצף')}</b><small>${doing ? '' : !l.length ? 'אפשר גם לבחור יום שלם' : m.length && m.length < l.length ? `${m.length === 1 ? 'אחד מהם שלך' : `${ltr(m.length)} מהם שלך`}, ורק ${m.length === 1 ? 'אותו' : 'אותם'} אפשר להעביר או למחוק` : !m.length ? 'להעביר ולמחוק אפשר רק את מה שהעלית' : size}</small></span></div><div class="pas">${act('albGet', 'get', 'להוריד', l.length)}${act('albMove', 'day', 'ליום אחר', m.length)}${act('albDel', 'del', 'למחוק', m.length)}</div>`;
}
// מריץ פעולה על כמה פריטים, שלושה בכל פעם, ומראה התקדמות. מחזיר מה הצליח ומה הייתה התקלה
async function each(l, word, f) {
  const q = [...l], ok = []; let err = null, n = 0; const say = () => { if (l.length < 2) return; doing = `${word} ${ltr(n)} מתוך ${ltr(l.length)}`; if (picks) mark(); }; say();
  await Promise.all([0, 1, 2].map(async () => { for (let x; (x = q.shift());) { try { await f(x); ok.push(x); } catch (e) { err = e; if (e instanceof D.Off) q.length = 0; } n++; say(); } })); doing = ''; return { ok, err };
}
const part = (r, l, t) => r.err ? r.ok.length ? `${t}: ${r.ok.length} מתוך ${l.length}. ${r.err.message}` : r.err.message : '';
const dirUrl = () => `https://drive.google.com/drive/folders/${D.L.folder}`;
export function view(top, state) {
  const g = groups(), all = g.flatMap(x => x[1]), st = sample() ? 'on' : D.L.state, c = loved();
  const open = !sample() && D.L.folder && /^[\w-]+$/.test(D.L.folder), ready = st === 'on';
  const bar = all.length && ready ? `<div class="albt" id="albtop">${picks ? quick() : `<button class="btn sm" data-a="albPick">בחירה</button>${!open ? '' : api.admin ? '<button class="btn sm" id="gdir" data-a="albDir">התיקייה בגוגל</button>' : `<a class="btn sm" id="gdir" href="${dirUrl()}" target="_blank" rel="noopener noreferrer">התיקייה בגוגל</a>`}`}</div>` : '';
  const body = st === 'broken' ? `<div class="card"><b>החיבור לגוגל נותק</b><p class="mut">${api.admin ? 'מה שכבר עלה שמור בתיקייה. מחברים שוב עם חשבון הטיול, וממשיכים מאותו מקום.' : 'מה שכבר עלה שמור. מי שמנהל את החבורה צריך לחבר שוב.'}</p>${api.admin ? '<button class="btn pri" data-a="albLink">לחבר שוב</button>' : ''}</div>`
    : st === 'off' ? U.blank('האלבום עוד לא מחובר', 'אחרי החיבור, התמונות והסרטונים של כולם יופיעו כאן.') : st === null ? store.S.online ? '<p class="note">האלבום נטען…</p>' : '<p class="note">האלבום ייטען כשתהיה קליטה</p>'
    : g.length ? g.map(([k, l]) => `<section class="alday" data-day="${k || 'pre'}"><div class="alh"><span><h2>${k ? dayName(k) : 'לפני הטיול'}</h2><small>${count(l)}</small></span>${picks ? `<button class="btn sm" data-a="albDay" data-k="${k || 'pre'}">${l.every(x => picks.has(x.cid)) ? 'לבטל את כולם' : 'לבחור את כולם'}</button>` : crowd(l)}</div>${wall(l, c)}</section>`).join('')
    : U.blank('האלבום עוד ריק', 'תמונות וסרטונים של כולם, מסודרים לפי הימים שבהם צולמו.');
  const pic = all.length && ready, rail = pic && g.length > 1 ? `<div class="drail" role="group" aria-label="קפיצה ליום">${g.map(([k, l]) => `<button data-a="albJump" data-k="${k || 'pre'}">${shot(top5(l, c)[0], 400)}<span><b>${k ? k < START || k > END ? dm(k) : NAMES[new Date(k + 'T12:00:00Z').getUTCDay()] : 'לפני'}</b><small>${k ? dm(k) : 'הטיול'}</small></span></button>`).join('')}</div>` : '';
  return `${top('album', 'אלבום', 'home', all.length ? `<p>${count(all)}</p>` : '', pic ? 'photo' : '').replace('<div class="ttl">', () => (pic ? hero(all, c) : '') + '<div class="ttl">')}<section class="sheetish">${state}${DEMO && !store.staged() ? '<p class="note">בדגם, מה שמוסיפים נשאר רק בטלפון הזה עד שסוגרים.</p>' : ''}${stopped()}${bar}${rail}${body}</section>${!ready ? '' : `<div class="dock ${picks ? 'pk' : ''}">${picks ? pickBar() : '<button class="btn pri" data-a="upload">להוסיף תמונות וסרטונים</button>'}</div>`}`;
}
// קבצים שנעצרו וצריכים החלטה, לפי הסיבה. בלי שמות קבצים: האייפון משנה אותם
const why = () => { const m = new Map(); for (const x of up.status().stop) if (D.L.state !== 'broken' || !/^(grant|off)$/.test(x.kind || '')) m.has(x.stop) ? m.get(x.stop).push(x) : m.set(x.stop, [x]); return [...m]; };
const stopped = () => sample() ? '' : why().map(([t, l], i) => `<div class="card stopd"><b>${l.length === 1 ? 'קובץ אחד לא עלה' : ltr(l.length) + ' קבצים לא עלו'}</b><p>${esc(t)}</p><div class="two">${l[0].need ? '<button class="btn pri sm" data-a="upload">לבחור שוב</button>' : `<button class="btn pri sm" data-a="albAgain" data-k="${i}">לנסות שוב</button>`}<button class="btn sm" data-a="albDrop" data-k="${i}">לוותר</button></div></div>`).join('');
// ---------- תמונות מוקטנות: רק מה שקרוב למסך ----------
let seen = null; const again = new Map();
async function load(i, fresh) { const { th: id, d, n } = i.dataset; try { let u = await D.thumbFor(id, d, +n, fresh); const x = !u && D.byFile(id); if (x && vid(x)) u = await D.frame(x); if (!i.isConnected) return; if (u) { i.src = u; return; } } catch (e) {} const k = (again.get(id) || 0) + 1; again.set(id, k); if (i.isConnected && k < 40) setTimeout(() => i.isConnected && !i.getAttribute('src') && load(i, k > 1), Math.min(60000, 3000 * k)); }   // גוגל עוד מכינה אותה
export function hydrate(root) {
  touchy(root.querySelector('.view.v-album'));
  if (sample()) return; if (seen) seen.disconnect(); const l = root.querySelectorAll('img[data-th]:not([src])'); if (!l.length) return;
  seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); load(e.target); } }), { root: root.querySelector('.view'), rootMargin: '900px' }); l.forEach(i => seen.observe(i));
}
export const seenAs = i => { const x = i.dataset && i.dataset.th && D.byFile(i.dataset.th); if (x && !vid(x)) D.know(x.id, i.naturalWidth, i.naturalHeight); };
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
  sheet(`<button class="ib vx" aria-label="סגירה">${icon('x')}</button><div class="strip" tabindex="0" aria-label="החלקה לצד עוברת לפריט הבא">${'<div class="slot"></div>'.repeat(l.length)}</div>${l.length > 1 ? `<button class="ib arw pv0" data-go="-1" aria-label="הקודם">${icon('back')}</button><button class="ib arw nx" data-go="1" aria-label="הבא">${icon('back')}</button>` : ''}<div class="pinfo"></div><div class="prx"></div><div class="saybox"></div>${U.sayForm}`, p => {
    p.classList.add('dark', 'pvw'); $('.vx', p).onclick = () => closeSheet(); const strip = $('.strip', p), slots = [...strip.children]; let job = null, held = null, urls = new Map(), t = 0, cur = -1;
    const stop = () => { if (W.isConnected || W.src) { W.pause(); W.remove(); W.removeAttribute('src'); W.load(); } };
    const start = n => { const x = l[n], s = slots[n]; stop(); loud = true; W.poster = ''; s.append(W); W.src = srcOf(x); s.classList.add('live'); const q = W.play(); if (q) q.catch(e => { if (e.name === 'NotAllowedError') { stop(); s.classList.remove('live'); } }); };
    W.onerror = () => { const s = W.parentElement; if (!s || !W.getAttribute('src')) return; stop(); s.classList.remove('live'); if (!s.querySelector('.nog')) s.insertAdjacentHTML('beforeend', '<p class="nog">הסרטון לא נפתח כאן. אפשר לנסות שוב, או להוריד אותו</p>'); };
    const fill = n => { const x = l[n], s = slots[n]; if (!s || s.firstChild) return; s.innerHTML = `<div class="glow"></div><div class="ph">${shot(x, 1600)}</div>${vid(x) ? `<button class="bigv" aria-label="ניגון">${PLAY}</button>` : ''}`; const im = $('img[data-th]', s); if (!im) return; const low = D.thumb(x.id, 400); if (low) $('.glow', s).style.backgroundImage = $('.ph', s).style.backgroundImage = `url("${low}")`; if (!im.getAttribute('src')) load(im);
      // תמונה חדשה שגוגל עוד לא הקטינה: מביאים את המקור
      if (!vid(x)) setTimeout(async () => { if (!s.isConnected || im.getAttribute('src') || !im.isConnected || n !== cur) return; try { const f = await D.fetchFile(x); if (!im.isConnected) return; const u = URL.createObjectURL(f); urls.set(n, u); im.src = u; } catch (e) {} }, 2500); };
    const empty = n => { slots[n].innerHTML = ''; slots[n].classList.remove('live'); if (urls.has(n)) { URL.revokeObjectURL(urls.get(n)); urls.delete(n); } };
    const rx = () => { $('.prx', p).innerHTML = U.reacts(l[i].cid); };
    const draw = () => {
      const x = l[i], mine = x.by === U.me(), r = !sample() && vid(x) && U.reelOf(x.id), tm = x.taken && x.taken.slice(0, 10) === x.day ? ', ' + ltr(x.taken.slice(11, 16)) : '';
      $('.pinfo', p).innerHTML = `<div class="ln1">${U.face(U.person(x.by).look, 40)}<span class="bodyb"><b>${U.who(x.by)}</b><small>${before(x) ? 'לפני הטיול, ' : ''}${dayName(x.day)}${tm}</small></span><button class="btn sm pri" data-o="get">להוריד</button><small class="nn">${ltr(`${i + 1} / ${l.length}`)}</small></div><div class="acts">${!sample() && vid(x) ? `<button class="btn sm" data-o="feed">${r ? 'לראות בפיד' : 'להוסיף לפיד'}</button>` : ''}${mine ? '<button class="btn sm" data-o="day">ליום אחר</button><button class="btn sm" data-o="del">מחיקה</button>' : ''}</div>`;
      rx(); $('.sayf', p).t.value = ''; $('.sayf .btn', p).textContent = 'שליחה'; delete $('.saybox', p).dataset.h; U.sayBind(p, x.cid, null);
    };
    const show = n => { if (n === cur || !l[n]) return; p.querySelectorAll('.arw').forEach(b => { b.disabled = !l[n + +b.dataset.go]; }); if (job) job.abort(); job = held = null; stop(); if (cur >= 0) { slots[cur].classList.remove('live'); } cur = i = n; for (let q = 0; q < l.length; q++) if (Math.abs(q - n) < 2) fill(q); else if (slots[q].firstChild) empty(q); draw(); if (loud && vid(l[n])) start(n); };
    const at = () => Math.round(Math.abs(strip.scrollLeft) / (strip.clientWidth || 1)), go = (n, b) => strip.scrollTo({ left: -n * strip.clientWidth, behavior: b });
    strip.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => show(at()), 90); }, { passive: true }); strip.onkeydown = e => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d && l[i + d]) { e.preventDefault(); go(i + d, 'smooth'); } };
    p.querySelectorAll('.arw').forEach(b => { b.onclick = () => { const n = i + +b.dataset.go; if (l[n]) go(n, 'smooth'); strip.focus({ preventScroll: true }); }; });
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
const del = x => delAll([x]);
async function delAll(l) {
  const one = l.length === 1, reels = [];
  const r = await each(l, 'נמחקו', async x => { if (DEMO) return store.remove(x.cid); await D.call('del', { id: x.id }); D.put({ ...x, gone: new Date().toISOString() }); const f = U.reelOf(x.id); if (f && f.by === U.me()) { await store.remove(f.id); reels.push([x.cid, f.id]); } });
  picks = null; U.render(); if (!r.ok.length) return toast(r.err.message);
  toast(part(r, l, 'נמחקו') || (one ? DEMO ? 'נמחק' : reels.length ? 'נמחק מהאלבום ומהפיד' : 'נמחק. נשמר בסל המחזור' : `${r.ok.length} נמחקו${reels.length ? ', גם מהפיד' : DEMO ? '' : '. נשמרו בסל המחזור'}`), async () => {
    const b = await each(r.ok, 'שוחזרו', async x => { if (DEMO) return store.restore(x.cid); await D.call('undel', { id: x.id }); const f = reels.find(y => y[0] === x.cid); if (f) await store.restore(f[1]); }); if (!DEMO) await D.sync(); U.render(); toast(part(b, r.ok, 'שוחזרו') || (one ? 'שוחזר' : 'הכל שוחזר')); });
}
export async function undel(k) { const x = D.L.items.get(k); if (!x) return; try { await D.call('undel', { id: x.id }); await D.sync(); toast('שוחזר'); } catch (e) { toast(e.message); } }
// מה שמחקתי מהאלבום בחודש האחרון, לסל המחזור
export const bin = () => sample() ? [] : [...D.L.items.values()].filter(x => x.gone && x.by === U.me() && Date.now() - Date.parse(x.gone) < 29 * DAY).sort((a, b) => b.gone.localeCompare(a.gone));
const toDay = x => dayAll([x]);
async function moveAll(l, to, back) {
  const r = await each(l, 'הועברו', async x => { const day = to(x); if (DEMO) await store.save({ id: x.cid, day }); else { await D.call('move', { id: x.id, day }); D.put({ ...(D.L.items.get(x.cid) || x), day }); } }); picks = null; U.render(); if (back) return toast(part(r, l, 'חזרו') || 'חזר למקום'); const day = to(l[0]), w = day < START ? 'לפני הטיול' : `־${+day.slice(8)}.${+day.slice(5, 7)}`;
  toast(part(r, l, 'הועברו') || (l.length === 1 ? 'עבר ל' : `${l.length} עברו ל`) + w, r.ok.length ? () => moveAll(r.ok, x => x.day, true) : undefined);
}
function dayAll(l0) {
  const l = [['', 'לפני הטיול'], ...Array.from({ length: 8 }, (_, n) => [plus(n), dayName(plus(n))])], ds = new Set(l0.map(x => before(x) ? '' : x.day)), on = ds.size === 1 ? [...ds][0] : null;
  sheet(`<h2>${l0.length === 1 ? 'לאיזה יום?' : `לאיזה יום להעביר ${ltr(l0.length)}?`}</h2><div class="chips">${l.map(([v, n]) => `<button data-v="${v}" aria-pressed="${v === on}">${n}</button>`).join('')}</div>`, p => { p.onclick = async e => { const b = e.target.closest('[data-v]'); if (!b) return; const v = b.dataset.v; await closeSheet(); if (v === on) return; moveAll(l0.filter(x => (before(x) ? '' : x.day) !== v), () => v || plus(-1)); }; });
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
  // מחוץ לאלבום ההעלאה ממשיכה בשקט. הפס מופיע שם רק כשסגירה עכשיו תאבד קבצים (דנדול, 24.12.2026)
  const on = !!t && U.main() && (U.album() || up.fragile() && /copy|up/.test(s.st)); strip.hidden = !on; document.documentElement.classList.toggle('upping', on); if (!on) return; strip.dataset.st = s.st; if (strip._t !== t) { strip._t = t; strip.lastChild.innerHTML = t; } strip.firstChild.style.transform = `scaleX(${s.st === 'done' ? 1 : s.st === 'stop' ? 0 : s.part})`;
}
let was = ''; export const stuck = () => sample() ? 0 : why().reduce((n, g) => n + g[1].length, 0);
const upd = () => { drawBar(); const w = JSON.stringify(why().map(([t, l]) => [t, l.length])); if (w !== was) { was = w; if (U.album()) U.render(); else if (U.shows()) U.draw(); } };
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
  const d = $('.dock.pk'); if (d) d.innerHTML = pickBar(); const t = $('#albtop'); if (t) t.innerHTML = quick();
}
const picker = file('image/*,video/*', true);
const addDemo = async l => { for (const f of l) { const id = store.uid(), n = Math.floor((Date.now() - Date.parse(START)) / DAY); local.set(id, URL.createObjectURL(f)); await store.save({ id, by: U.me(), at: new Date().toISOString(), type: 'photo', local: 1, mime: f.type || 'image/jpeg', size: f.size, day: Math.min(7, Math.max(-1, n)) }); } toast(l.length === 1 ? 'נוסף לאלבום' : l.length + ' פריטים נוספו'); };
export const acts = {
  upload() { picker.onchange = () => { const l = [...picker.files]; picker.value = ''; if (l.length) DEMO ? addDemo(l) : up.add(l).catch(e => toast(e.message)); }; picker.click(); },
  pic(k) { if (Date.now() < hush) return; if (!picks) return open(k); picks.has(k) ? picks.delete(k) : picks.add(k); mark(); },
  albJump(k) { const e = document.querySelector(`.alday[data-day="${k}"]`); if (e) e.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); },
  albPick() { if (doing) return; picks = picks ? null : new Set(); U.render(); },
  albQuick(k) { const l = flat().filter(QUICK[k][1]), all = l.every(x => picks.has(x.cid)); l.forEach(x => all ? picks.delete(x.cid) : picks.add(x.cid)); mark(); },
  albMove() { const l = own(chosen()); if (l.length) dayAll(l); },
  async albDel() { const l = own(chosen()); if (!l.length) return; if (await confirmSheet(l.length === 1 ? 'למחוק פריט אחד?' : `למחוק ${l.length} פריטים?`, `${count(l).replace(/<[^>]+>/g, '')}. יימחקו אצל כולם${DEMO ? '' : ', ויחכו חודש בסל המחזור'}.`, 'למחוק', true)) delAll(l); },
  albDay(k) { const l = (groups().find(g => (g[0] || 'pre') === k) || [, []])[1], all = l.every(x => picks.has(x.cid)); l.forEach(x => all ? picks.delete(x.cid) : picks.add(x.cid)); mark(); },
  albGet() { if (picks && picks.size) bulk(); }, albLink() { link(); }, albDir() { dir(); },
  albAgain(k) { const g = why()[+k]; if (g) up.again(g[1]); }, async albDrop(k) { const g = why()[+k]; if (g) { await up.drop(g[1]); toast('ירדו מהרשימה'); } }
};
export const leave = () => { if (!doing) picks = null; };
// ---------- סימון באצבע, כמו בגלריה של הטלפון ----------
// לחיצה ארוכה נכנסת לבחירה, והחלקה לצד מסמנת ברצף. גלילה למעלה ולמטה ממשיכה לעבוד כרגיל
let hush = 0, drag = null;
function touchy(v) {
  if (!v || v._t) return; v._t = 1; const at = e => { const t = e.touches[0]; return [t.clientX, t.clientY]; };
  const tileAt = (x, y) => { const e = document.elementFromPoint(x, y), b = e && e.closest('.wall [data-a=pic]'); return b && b.dataset.k; };
  const begin = k => { const ids = flat().map(x => x.cid), add = !picks || !picks.has(k); if (!picks) { picks = new Set(); U.render(); } Object.assign(drag, { on: true, ids, a: ids.indexOf(k), base: new Set(picks), add }); paint(k); };
  const paint = k => { const c = drag.ids.indexOf(k); if (c < 0) return; const [p, q] = [Math.min(drag.a, c), Math.max(drag.a, c)]; picks = new Set(drag.base); for (const id of drag.ids.slice(p, q + 1)) drag.add ? picks.add(id) : picks.delete(id); mark(); };
  // קרוב לקצה המסך: האלבום גולל לבד והסימון נמשך
  const edge = () => { if (!drag || !drag.on) return; const w = $('.view.v-album'), y = drag.y, d = y < 120 ? -1 : y > innerHeight - 230 ? 1 : 0; if (w && d && drag.far) { w.scrollTop += d * 9; const k = tileAt(drag.x, Math.min(innerHeight - 235, Math.max(125, y))); if (k) paint(k); } drag.raf = requestAnimationFrame(edge); };
  const end = () => { if (!drag) return; clearTimeout(drag.t); cancelAnimationFrame(drag.raf); if (drag.on) hush = Date.now() + 400; drag = null; };
  v.addEventListener('touchstart', e => { end(); const b = e.target.closest('.wall [data-a=pic]'); if (!b || e.touches.length > 1 || doing || U.busy()) return; const [x, y] = at(e), k = b.dataset.k; drag = { x, y, x0: x, y0: y, k, t: setTimeout(() => { if (drag && !drag.on) { begin(k); drag.raf = requestAnimationFrame(edge); } }, 420) }; }, { passive: true });
  v.addEventListener('touchmove', e => { if (!drag) return; const [x, y] = at(e), dx = Math.abs(x - drag.x0), dy = Math.abs(y - drag.y0); drag.x = x; drag.y = y; if (dx + dy > 24) drag.far = true;
    if (!drag.on) { if (picks && dx > 10 && dx > dy * 1.4) { clearTimeout(drag.t); begin(drag.k); drag.raf = requestAnimationFrame(edge); } else if (dx > 9 || dy > 9) return end(); else return; }
    if (e.cancelable) e.preventDefault(); const k = drag.far && tileAt(x, y); if (k) paint(k); }, { passive: false });
  v.addEventListener('touchend', end); v.addEventListener('touchcancel', end); v.addEventListener('contextmenu', e => { if (e.target.closest('.wall')) e.preventDefault(); });
}
let late = 0; const soon = () => { late ||= setTimeout(() => { late = 0; if (U.shows()) U.draw(); }, 900); };
export function setup(x) {
  U = x; if (DEMO) return; D.onList(() => { if (D.L.state === 'on') up.relink(); soon(); }); up.onUp(upd); up.onArrive(U.arrive);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && U.main()) D.sync(); }); addEventListener('online', () => D.sync());
  setInterval(() => { if (!document.hidden && U.main() && U.album() && !sheetOpen()) D.sync(); }, 30000);
}
export const enter = async () => { if (DEMO) return; await D.start(U.me()); await up.start(); D.sync(); };
export const sync = () => DEMO || D.sync(); export const forget = () => DEMO || D.forget(); export const fragile = () => !DEMO && up.fragile(); export const send = (f, reel) => up.add([f], reel); export const linked = () => sample() || D.L.state === 'on';
