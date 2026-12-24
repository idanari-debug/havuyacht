// הכניסה לאפליקציה האמיתית: קודם סמל במסך הבית, אחר כך שם. מי שכבר נרשם חוזר באישור של מי שמנהל את החבורה.
// באייפון הסמל וספארי שומרים בנפרד. לכן בספארי לא נרשמים, ומה שצריך עובר אל הסמל בתוך הכתובת.
import { CONFIG } from './config.js';
import { api } from './api.js';
import { esc, ltr, toast } from './ui.js';
import * as store from './store.js';
const U = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(U) || /Macintosh/.test(U) && navigator.maxTouchPoints > 1;
export const isIos = ios;
export const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
// דפדפן שנפתח בתוך אפליקציה אחרת לא יודע להוסיף סמל
const inside = ios && !/Safari\//.test(U) || /FBAN|FBAV|Instagram|Line\//.test(U), SK = CONFIG.id + '.nosym';
// נרשמים רק מתוך הסמל. אחרת אותו אדם היה נרשם פעם בספארי ופעם בסמל. לדלג אפשר רק מי שכבר מחובר
let skip = false; try { skip = sessionStorage.getItem(SK) === '1'; } catch (e) {}
export const G = { view: 'join', err: '', wait: false, name: '', raw: '', list: null, draw: () => {}, enter: () => {} };
export const needsSymbol = () => ios && !installed && !(skip && api.hasSession());
const url = h => history.replaceState(null, '', location.pathname + location.search + h);
export const codeHash = c => '#i=' + encodeURIComponent(c), inviteLink = c => location.origin + location.pathname + '?live' + codeHash(c);
// מתוך כל טקסט: הודעת ההזמנה כולה, קישור אישי, או הקוד לבד
export function read(t) {
  t = String(t || '').trim(); let m = t.match(/#m=([\w+/=%-]+)/); if (m) return { move: safe(m[1]) };
  m = t.match(/#i=([\w%-]+)/); if (m) return { code: safe(m[1]).toUpperCase() };
  m = t.match(/(?:^|[^A-Za-z0-9])([A-Za-z0-9]{12})(?![A-Za-z0-9])/); return m ? { code: m[1].toUpperCase() } : {};
}
const safe = s => { try { return decodeURIComponent(s); } catch (e) { return s; } };
// פתיחה: מה הגיע בכתובת. מוחזר אמת אם אפשר להיכנס ישר
export async function start() {
  // האחסון הראשי נמחק והשני נשאר: חוזרים לאותו חשבון לבד
  if (!api.hasSession()) { const s = await store.savedSession(); if (s) api.revive(s); else if (api.last()) G.view = 'mine'; }
  const h = read(location.hash);
  if (h.code) api.setDoor({ code: h.code });
  // בסמל הכתובת חוזרת בכל פתיחה, ולכן קישור אישי ישן לא מחליף חיבור שעובד
  if (h.move && !(installed && api.hasSession())) { try { await api.acceptMove(h.move); } catch (e) { G.err = e.status === 401 || e.status === 400 ? 'הקישור האישי כבר לא תקף. אפשר לחזור עם השם' : e.message; } }
  if (needsSymbol()) { url(api.hasSession() ? api.moveHash() : api.door.code ? codeHash(api.door.code) : ''); return false; }
  if (location.hash) url('');
  if (api.hasSession()) G.view = 'join';
  return api.hasSession();
}
export function dropped() { G.view = api.last() ? 'mine' : 'join'; G.err = ''; }

const SH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.500M8 7l4-3.700L16 7M8 10.500H5.500V20.500h13v-10H16"/></svg>', PL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.500 4.500h15v15h-15zM12 8.500v7M8.500 12h7"/></svg>', AP = '<img src="icons/icon-180.png" alt="">';
const err = () => G.err ? `<p class="err" role="alert">${esc(G.err)}</p>` : '', b = (k, t, cls = '', v = '') => `<button type="button" class="btn ${cls}" data-a="gate" data-k="${k}|${esc(v)}" ${G.wait ? 'disabled' : ''}>${t}</button>`, quiet = (k, t) => `<button type="button" class="lnkb" data-a="gate" data-k="${k}|" ${G.wait ? 'disabled' : ''}>${t}</button>`;
// מי ששינה שם יזהה את עצמו גם לפי השם הקודם
const nameOf = x => esc(x.name) + (x.old && x.old.length ? `<small>קודם: ${esc(x.old.join(', '))}</small>` : '');
const V = {
  symbol() {
    const n = api.hasSession() && api.myName();
    if (inside) return ['עוד רגע על הסיפון', `<h2>פותחים בספארי</h2><p>הדף נפתח בתוך אפליקציה אחרת, ומכאן אי אפשר להוסיף סמל. מעתיקים את הקישור, פותחים את ספארי ומדביקים בשורת הכתובת.</p>${b('copy', 'להעתיק את הקישור', 'pri')}${err()}`];
    return [n ? `${esc(n)}, החשבון שלך כאן` : 'עוד רגע על הסיפון', `<h2>${n ? 'מעבירים אותו לסמל' : 'קודם מוסיפים את הסמל'}</h2><ol class="ins"><li><i>${SH}</i><span><b>שיתוף</b><small>נוגעים בשלושת הקווים ליד הכתובת ובוחרים שיתוף. יש אייפונים שבהם אלה שלוש נקודות, או ישר כפתור שיתוף</small></span></li><li><i>${PL}</i><span><b>הוספה למסך הבית</b><small>לא רואים? נוגעים בהצגת עוד. את המתג הירוק משאירים דלוק, ולוחצים הוסף</small></span></li><li><i class="app">${AP}</i><span><b>פותחים מהסמל החדש</b><small>${n ? 'החשבון כבר יחכה שם' : 'שם כותבים שם ועולים לסיפון'}</small></span></li></ol>${n ? '<p class="mut">הסמל כבר במסך הבית? פשוט פותחים ממנו.</p>' : ''}${err()}${n ? quiet('skip', 'להמשיך בדפדפן') : ''}`];
  },
  join() {
    const c = api.door.code;
    return ['עולים לסיפון', `<form data-form="join">${c ? `<div class="okc"><span>ההזמנה התקבלה</span>${quiet('nocode', 'קוד אחר')}</div>` : `<label class="fld"><span>ההזמנה או הקוד</span><div class="pst3"><input name="code" required dir="ltr" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(G.raw)}"><button type="button" class="btn sun" data-a="gate" data-k="paste|">הדבקה</button></div><small>מעתיקים את הודעת ההזמנה מוואטסאפ ומדביקים כאן</small></label>`}<label class="fld"><span>השם שלך, כמו שכולם מכירים</span><input name="name" required maxlength="20" autocomplete="nickname" value="${esc(G.name)}"></label>${err()}<button class="btn pri" ${G.wait ? 'disabled' : ''}>${G.wait ? 'רגע…' : 'להצטרף להפלגה'}</button>${quiet('who', 'כבר נרשמתי פעם')}</form>`];
  },
  // הטלפון הזה כבר היה מחובר למישהו. קודם מציעים לחזור אליו, ולא להירשם
  mine() { const l = api.last(); return ['חוזרים לסיפון', `<h2>החיבור של ${esc(l.name)} נותק</h2><p>החשבון וכל מה שנרשם בו שמורים. שולחים בקשה, ואחרי אישור ממשיכים מאותו מקום.</p>${api.door.code ? '' : `<label class="fld"><span>ההזמנה או הקוד</span><div class="pst3"><input name="code" dir="ltr" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(G.raw)}"><button type="button" class="btn sun" data-a="gate" data-k="paste|">הדבקה</button></div></label>`}${b('back', 'לחזור לחשבון שלי', 'pri', l.id + '|' + l.name)}${err()}${quiet('who', 'זה לא השם שלי')}`]; },
  // לפני כל חשבון חדש, גם אם השם שונה לגמרי
  sure() { return ['רגע לפני שעולים', `<h2>השם שלך כבר כאן?</h2><p>אם נרשמת פעם, גם בשם קצת אחר, בוחרים אותו כאן. כך לא נוצר חשבון כפול בחלוקת הכסף.</p><div class="nms">${G.list.map(x => b('back', nameOf(x), '', x.id + '|' + x.name)).join('')}</div>${b('new', `לא, ${esc(G.name)} כאן בפעם הראשונה`, 'pri')}${err()}${quiet('join', 'חזרה')}`]; },
  taken() { return ['רגע, מי זה?', `<h2>${esc(G.taken.name)} כבר ברשימה</h2><p>אם נרשמת פעם, בספארי או בטלפון אחר, אפשר לחזור לאותו חשבון.</p>${b('back', 'זה החשבון שלי', 'pri', G.taken.id + '|' + G.taken.name)}${b('join', 'לבחור שם אחר')}${err()}`]; },
  who() { return ['חוזרים לסיפון', `<h2>מה השם שלך כאן?</h2>${G.list && G.list.length ? `<div class="nms">${G.list.map(x => b('back', nameOf(x), '', x.id + '|' + x.name)).join('')}</div>` : '<p>עוד אין שמות ברשימה.</p>'}${err()}<p class="mut">יש קישור אישי שמור? הוא מכניס מיד, בלי אישור.</p>${b('paste', 'להדביק קישור אישי')}${quiet('join', 'חזרה')}`]; },
  wait() {
    const w = api.door.back, o = api.door.owner;
    return ['כמעט בפנים', `<h2>מחכים לאישור${o ? ' של ' + esc(o) : ''}</h2><p>זה המספר של ${esc(w.name)}:</p><b class="pnum">${ltr(w.pin)}</b><p class="mut">ברגע שמאשרים, האפליקציה נפתחת כאן לבד. אפשר לסגור ולחזור אחר כך.</p><a class="btn pri" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${w.name} כאן, אני רוצה לחזור לאפליקציה של הטיול. המספר אצלי: ${w.pin}\nמאשרים בהגדרות, ניהול החבורה.`)}">לשלוח הודעה בוואטסאפ</a>${err()}${quiet('stop', 'ביטול')}`];
  }
};
export const now = () => needsSymbol() ? 'symbol' : api.door.back ? 'wait' : G.view;
export function html(logo) { const [t, h] = V[now()](); return `<main class="gate join g2"><canvas id="sea"></canvas>${logo}<p class="gt">${t}</p><section class="gcard" data-v="${now()}">${h}</section></main>`; }

const run = async f => { if (G.wait) return; G.wait = true; G.err = ''; G.draw(); try { await f(); } catch (e) { G.err = e.message || 'משהו לא הצליח'; } G.wait = false; if (api.hasSession() && !needsSymbol()) { if (location.hash) url(''); return G.enter(); } G.draw(); };
export async function take(text) {   // הדבקה: קוד, הזמנה שלמה או קישור אישי
  const r = read(text); if (r.move) { await run(() => api.acceptMove(r.move).catch(e => { throw e.status === 401 ? new Error('הקישור האישי כבר לא תקף. אפשר לחזור עם השם') : e; })); return true; }
  if (r.code) { api.setDoor({ code: r.code }); G.err = G.raw = ''; G.draw(); return true; } return false;
}
export async function submit(f) { const d = new FormData(f), raw = String(d.get('code') || ''); G.name = String(d.get('name') || '').trim(); G.raw = raw; document.activeElement && document.activeElement.blur(); await signUp(api.door.code || read(raw).code || raw.trim(), false); }
const signUp = (code, sure) => run(async () => {
  try { await api.join(code, G.name, sure); G.first = true; }
  catch (e) {
    if (e.names) { api.setDoor({ code }); G.list = e.names; G.view = 'sure'; return; }
    if (e.taken) { api.setDoor({ code }); G.taken = { id: e.taken, name: e.as || G.name }; G.view = 'taken'; return; }
    if (e.closed) { const j = await api.names(code); api.setDoor({ code, owner: j.owner }); G.list = j.names; G.view = 'who'; throw e; }
    if (/קוד/.test(e.message)) api.setDoor({ code: '' }); else if (code) api.setDoor({ code }); if (G.view === 'sure') G.view = 'join'; throw e;
  }
});
export async function act(k) {
  const [a, id, name] = k.split('|'), q = n => document.querySelector(`.gcard [name=${n}]`); if (q('name')) G.name = q('name').value; if (q('code')) G.raw = q('code').value;
  if (a === 'skip') { skip = true; try { sessionStorage.setItem(SK, '1'); } catch (e) {} return run(async () => {}); }
  if (a === 'copy') { try { await navigator.clipboard.writeText(location.href); toast('הקישור הועתק'); } catch (e) { toast('ההעתקה לא הצליחה. לחיצה ארוכה על הכתובת למעלה'); } return; }
  if (a === 'nocode') { api.setDoor({ code: '' }); return G.draw(); }
  if (a === 'new') return signUp(api.door.code, true);
  if (a === 'join') { G.view = 'join'; G.err = ''; return G.draw(); }
  if (a === 'stop') { api.setDoor({ back: null }); G.view = api.last() ? 'mine' : 'join'; G.err = ''; return G.draw(); }
  if (a === 'paste') { let t = ''; try { t = await navigator.clipboard.readText(); } catch (e) { return toast('לחיצה ארוכה על השדה, ואז הדבקה'); } if (!await take(t)) { G.err = 'לא מצאנו כאן הזמנה. מעתיקים את ההודעה כולה, ומנסים שוב'; G.draw(); } return; }
  if (a === 'who') {
    const code = api.door.code || (q('code') && read(G.raw).code); if (!code) { G.err = 'קודם מדביקים את ההזמנה'; return G.draw(); }
    return run(async () => { const j = await api.names(code); api.setDoor({ code, owner: j.owner }); G.list = j.names; G.view = 'who'; });
  }
  if (a === 'back') return run(async () => { if (!api.door.code) { const c = q('code') && read(G.raw).code; if (!c) throw new Error('קודם מדביקים את ההזמנה'); api.setDoor({ code: c }); } if (!api.door.owner) try { api.setDoor({ owner: (await api.names(api.door.code)).owner }); } catch (e) { if (!e.status) throw e; } await api.askBack(api.door.code, id, name); });
}
// כל עוד מחכים לאישור שואלים את השרת, רק כשהמסך פתוח
let asking = false;
export async function poll() {
  if (asking || document.hidden || api.hasSession() || now() !== 'wait') return; asking = true;
  try { const s = await api.checkBack(); if (s === 'ok') G.enter(); else if (s !== 'wait' && api.door.back) { api.setDoor({ back: null }); G.view = api.last() ? 'mine' : 'join'; G.err = s === 'no' ? 'הבקשה לא אושרה' : 'הבקשה כבר לא בתוקף. אפשר לשלוח שוב'; G.draw(); } else if (G.err) { G.err = ''; G.draw(); } }
  catch (e) { if (!e.status && !G.err) { G.err = 'אין חיבור לרשת. ננסה שוב לבד'; G.draw(); } } asking = false;
}
export function listen() { setInterval(poll, 4000); document.addEventListener('visibilitychange', poll); }
