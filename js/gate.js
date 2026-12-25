// הכניסה לאפליקציה האמיתית: שם וסיסמה, במסך אחד. אותם שם וסיסמה פותחים את אותו משתמש בכל מכשיר. שכחו סיסמה? באישור של מי שמנהל.
// באייפון קודם סמל במסך הבית: הסמל וספארי שומרים בנפרד, ומה שצריך עובר אל הסמל בתוך הכתובת. באייפד ובמחשב נכנסים ישר.
import { CONFIG } from './config.js';
import { api } from './api.js';
import { esc, ltr, toast } from './ui.js';
import * as store from './store.js';
const U = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(U) || /Macintosh/.test(U) && navigator.maxTouchPoints > 1;
export const isIos = ios, isPhone = /iPhone|iPod/.test(U);
export const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
// דפדפן שנפתח בתוך אפליקציה אחרת לא יודע להוסיף סמל
const inside = ios && !/Safari\//.test(U) || /FBAN|FBAV|Instagram|Line\//.test(U), SK = CONFIG.id + '.nosym';
// נרשמים רק מתוך הסמל. אחרת אותו אדם היה נרשם פעם בספארי ופעם בסמל. לדלג אפשר רק מי שכבר מחובר
let skip = false; try { skip = sessionStorage.getItem(SK) === '1'; } catch (e) {}
export const G = { view: 'join', err: '', wait: false, name: '', pass: '', raw: '', list: null, draw: () => {}, enter: () => {} };
export const needsSymbol = () => isPhone && !installed && !(skip && api.hasSession());
const url = h => history.replaceState(null, '', location.pathname + location.search + h);
export const codeHash = c => '#i=' + encodeURIComponent(c), inviteLink = c => location.origin + location.pathname + '?live' + codeHash(c), loginLink = (c, n) => inviteLink(c) + '&u=' + encodeURIComponent(n);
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
  if (!api.hasSession()) { const s = await store.savedSession(); if (s) api.revive(s); else if (api.last()) again(); }
  const h = read(location.hash);
  if (h.code) api.setDoor({ code: h.code });
  // קישור שנשלח מההגדרות למכשיר נוסף: ישר לכניסה, והשם כבר כתוב
  const u = location.hash.match(/&u=([^&]+)/); if (u && !api.hasSession()) { G.view = 'login'; G.name = safe(u[1]).slice(0, 20); }
  // בסמל הכתובת חוזרת בכל פתיחה, ולכן קישור אישי ישן לא מחליף חיבור שעובד
  if (h.move && !(installed && api.hasSession())) { try { await api.acceptMove(h.move); } catch (e) { G.err = e.status === 401 || e.status === 400 ? 'הקישור האישי כבר לא תקף. אפשר להיכנס עם השם והסיסמה' : e.message; } }
  if (needsSymbol()) { url(api.hasSession() ? api.moveHash() : api.door.code ? codeHash(api.door.code) : ''); return false; }
  if (location.hash) url('');
  return api.hasSession();
}
const again = () => { const l = api.last(); G.view = l ? 'login' : 'join'; G.name = l ? l.name : ''; G.pass = ''; };
export function dropped() { again(); G.err = api.last() ? 'המכשיר הזה נותק. נכנסים שוב עם הסיסמה, והכל שמור' : ''; }

const SH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.500M8 7l4-3.700L16 7M8 10.500H5.500V20.500h13v-10H16"/></svg>', PL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.500 4.500h15v15h-15zM12 8.500v7M8.500 12h7"/></svg>', AP = '<img src="icons/icon-180.png" alt="">';
const err = () => G.err ? `<p class="err" role="alert">${esc(G.err)}</p>` : '', b = (k, t, cls = '', v = '') => `<button type="button" class="btn ${cls}" data-a="gate" data-k="${k}|${esc(v)}" ${G.wait ? 'disabled' : ''}>${t}</button>`, quiet = (k, t) => `<button type="button" class="lnkb" data-a="gate" data-k="${k}|" ${G.wait ? 'disabled' : ''}>${t}</button>`;
// מי ששינה שם יזהה את עצמו גם לפי השם הקודם
const nameOf = x => esc(x.name) + (x.old && x.old.length ? `<small>קודם: ${esc(x.old.join(', '))}</small>` : '');
const codeFld = () => api.door.code ? `<div class="okc"><span>ההזמנה התקבלה</span>${quiet('nocode', 'קוד אחר')}</div>` : `<label class="fld"><span>ההזמנה או הקוד</span><div class="pst3"><input name="code" required dir="ltr" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(G.raw)}"><button type="button" class="btn sun" data-a="gate" data-k="paste|">הדבקה</button></div><small>מעתיקים את הודעת ההזמנה מוואטסאפ ומדביקים כאן</small></label>`;
// שם וסיסמה באותו טופס, עם הסימונים שלפיהם האייפון מציע לשמור ולמלא. הסיסמה עצמה לא נכתבת כאן: put מחזיר אותה לשדה אחרי ציור
export const passFld = (n, l, kind, note = '') => `<div class="fld"><label for="f-${n}">${l}</label><div class="pst3 pwf"><input id="f-${n}" name="${n}" type="password" required ${kind === 'new-password' ? 'minlength="6" passwordrules="minlength: 6;"' : ''} maxlength="100" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="${kind}"><button type="button" class="eye" data-eye aria-pressed="false">הצגה</button></div>${note ? `<small>${note}</small>` : ''}</div>`;
export const eye = e => { const x = e.target.closest('[data-eye]'); if (!x) return false; const i = x.parentElement.querySelector('input'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; x.textContent = on ? 'הסתרה' : 'הצגה'; x.setAttribute('aria-pressed', on); return true; };
const nameFld = l => `<label class="fld"><span>${l}</span><input name="name" required maxlength="20" autocomplete="username" value="${esc(G.name)}"></label>`;
const V = {
  symbol() {
    const n = api.hasSession() && api.myName();
    if (inside) return ['עוד רגע על הסיפון', `<h2>פותחים בספארי</h2><p>הדף נפתח בתוך אפליקציה אחרת, ומכאן אי אפשר להוסיף סמל. מעתיקים את הקישור, פותחים את ספארי ומדביקים בשורת הכתובת.</p>${b('copy', 'להעתיק את הקישור', 'pri')}${err()}`];
    return [n ? `${esc(n)}, החשבון שלך כאן` : 'עוד רגע על הסיפון', `<h2>${n ? 'מעבירים אותו לסמל' : 'קודם מוסיפים את הסמל'}</h2><ol class="ins"><li><i>${SH}</i><span><b>שיתוף</b><small>נוגעים בשלושת הקווים ליד הכתובת ובוחרים שיתוף. יש אייפונים שבהם אלה שלוש נקודות, או ישר כפתור שיתוף</small></span></li><li><i>${PL}</i><span><b>הוספה למסך הבית</b><small>לא רואים? נוגעים בהצגת עוד. את המתג הירוק משאירים דלוק, ולוחצים הוסף</small></span></li><li><i class="app">${AP}</i><span><b>פותחים מהסמל החדש</b><small>${n ? 'החשבון כבר יחכה שם' : 'שם כותבים שם, בוחרים סיסמה ועולים לסיפון'}</small></span></li></ol>${n ? '<p class="mut">הסמל כבר במסך הבית? פשוט פותחים ממנו.</p>' : ''}${err()}${n ? quiet('skip', 'להמשיך בדפדפן') : ''}`];
  },
  join() { return ['עולים לסיפון', `<form data-form="join" data-go="join">${codeFld()}${nameFld('השם שלך, כמו שכולם מכירים')}${passFld('pass', 'סיסמה לבחירתך', 'new-password', 'לפחות 6 תווים. איתה נכנסים גם מאייפד או ממחשב')}${err()}<button class="btn pri" ${G.wait ? 'disabled' : ''}>${G.wait ? 'רגע…' : 'להצטרף להפלגה'}</button>${quiet('login', 'כבר יש לי משתמש')}</form>`]; },
  login() { return ['חוזרים לסיפון', `<form data-form="join" data-go="login">${codeFld()}${nameFld('השם שלך')}${passFld('pass', 'הסיסמה', 'current-password')}${err()}<button class="btn pri" ${G.wait ? 'disabled' : ''}>${G.wait ? 'רגע…' : 'להיכנס'}</button><div class="lnks">${quiet('who', 'שכחתי סיסמה')}${quiet('join', 'זו הפעם הראשונה שלי')}</div></form>`]; },
  // חשבון קיים שעוד אין לו סיסמה
  taken() { return ['רגע, מי זה?', `<h2>${esc(G.taken.name)} כבר ברשימה</h2><p>לחשבון הזה עוד אין סיסמה. זה החשבון שלך? שולחים בקשה, ואחרי אישור בוחרים סיסמה.</p>${b('back', 'זה החשבון שלי', 'pri', G.taken.id + '|' + G.taken.name)}${b('join', 'לבחור שם אחר')}${err()}`]; },
  who() { return ['חוזרים לסיפון', `<h2>מה השם שלך כאן?</h2><p>מי שמנהל את החבורה מאשר, ואז בוחרים סיסמה חדשה. כל מה שרשמת נשאר.</p>${G.list && G.list.length ? `<div class="nms">${G.list.map(x => b('back', nameOf(x), '', x.id + '|' + x.name)).join('')}</div>` : '<p>עוד אין שמות ברשימה.</p>'}${err()}${quiet('login', 'חזרה')}`]; },
  wait() {
    const w = api.door.back, o = api.door.owner;
    return ['כמעט בפנים', `<h2>מחכים לאישור${o ? ' של ' + esc(o) : ''}</h2><p>זה המספר של ${esc(w.name)}:</p><b class="pnum">${ltr(w.pin)}</b><p class="mut">ברגע שמאשרים, האפליקציה נפתחת כאן לבד. אפשר לסגור ולחזור אחר כך.</p><a class="btn pri" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${w.name} כאן, שכחתי את הסיסמה לאפליקציה של הטיול. המספר אצלי: ${w.pin}\nמאשרים בהגדרות, ניהול החבורה.`)}">לשלוח הודעה בוואטסאפ</a>${err()}${quiet('stop', 'ביטול')}`];
  }
};
export const now = () => needsSymbol() ? 'symbol' : api.door.back ? 'wait' : G.view;
export function html(logo) { const [t, h] = V[now()](); return `<main class="gate join g2"><canvas id="sea"></canvas>${logo}<p class="gt">${t}</p><section class="gcard" data-v="${now()}">${h}</section></main>`; }

const put = () => { const i = document.querySelector('.gcard [name=pass]'); if (i && !i.value) i.value = G.pass; }, draw = () => { G.draw(); put(); };
const run = async f => { if (G.wait) return; G.wait = true; G.err = ''; draw(); try { await f(); } catch (e) { G.err = e.message || 'משהו לא הצליח'; } G.wait = false; if (api.hasSession() && !needsSymbol()) { if (location.hash) url(''); G.pass = ''; G.raw = ''; return G.enter(); } draw(); };
export async function take(text) {   // הדבקה: קוד, הזמנה שלמה או קישור אישי
  const r = read(text); if (r.move) { await run(() => api.acceptMove(r.move).catch(e => { throw e.status === 401 ? new Error('הקישור האישי כבר לא תקף. אפשר להיכנס עם השם והסיסמה') : e; })); return true; }
  if (r.code) { api.setDoor({ code: r.code }); G.err = G.raw = ''; draw(); return true; } return false;
}
export async function submit(f) {
  const d = new FormData(f), raw = String(d.get('code') || ''); G.name = String(d.get('name') || '').trim(); G.pass = String(d.get('pass') || ''); G.raw = raw; document.activeElement && document.activeElement.blur();
  await go(f.dataset.go, api.door.code || read(raw).code || raw.trim());
}
// נרשמים ונכנסים מיד, בלי שאלות (דנדול, 24.12.2026). שם שכבר קיים אף פעם לא פותח חשבון שני: עם הסיסמה שלו פשוט נכנסים אליו
const go = (how, code) => run(async () => {
  try { try { await api[how](code, G.name, G.pass); G.first = how === 'join'; } catch (e) { if (how !== 'join' || !e.taken || !e.pass) throw e; await api.login(code, G.name, G.pass); } }
  catch (e) {
    if (e.status && !/קוד/.test(e.message)) api.setDoor({ code });
    if (e.taken && (e.nopass || !e.wrong)) { G.taken = { id: e.taken, name: e.as || G.name }; G.view = 'taken'; return; }
    if (e.wrong) { G.pass = ''; if (how === 'join') throw new Error(/ניסיונות/.test(e.message) ? e.message : `כבר יש כאן ${e.as}, והסיסמה לא מתאימה. זה לא החשבון שלך? בוחרים שם אחר`); throw e; }
    if (e.nobody) throw new Error('אין כאן משתמש בשם הזה. אולי נרשמת בשם אחר?');
    if (e.closed) G.view = 'login';
    if (/קוד/.test(e.message)) api.setDoor({ code: '' }); throw e;
  }
});
export async function act(k) {
  const [a, id, name] = k.split('|'), q = n => document.querySelector(`.gcard [name=${n}]`); if (q('name')) G.name = q('name').value; if (q('pass')) G.pass = q('pass').value; if (q('code')) G.raw = q('code').value;
  if (a === 'skip') { skip = true; try { sessionStorage.setItem(SK, '1'); } catch (e) {} return run(async () => {}); }
  if (a === 'copy') { try { await navigator.clipboard.writeText(location.href); toast('הקישור הועתק'); } catch (e) { toast('ההעתקה לא הצליחה. לחיצה ארוכה על הכתובת למעלה'); } return; }
  if (a === 'nocode') { api.setDoor({ code: '' }); return draw(); }
  if (a === 'join' || a === 'login') { G.view = a; G.err = ''; return draw(); }
  if (a === 'stop') { api.setDoor({ back: null }); G.view = 'login'; G.err = ''; return draw(); }
  if (a === 'paste') { let t = ''; try { t = await navigator.clipboard.readText(); } catch (e) { return toast('לחיצה ארוכה על השדה, ואז הדבקה'); } if (!await take(t)) { G.err = 'לא מצאנו כאן הזמנה. מעתיקים את ההודעה כולה, ומנסים שוב'; draw(); } return; }
  if (a === 'who') {
    const code = api.door.code || (q('code') && read(G.raw).code); if (!code) { G.err = 'קודם מדביקים את ההזמנה'; return draw(); }
    return run(async () => { const j = await api.names(code); api.setDoor({ code, owner: j.owner }); G.list = j.names; G.view = 'who'; });
  }
  if (a === 'back') return run(async () => { if (!api.door.owner) try { api.setDoor({ owner: (await api.names(api.door.code)).owner }); } catch (e) { if (!e.status) throw e; } await api.askBack(api.door.code, id, name); });
}
// כל עוד מחכים לאישור שואלים את השרת, רק כשהמסך פתוח
let asking = false;
export async function poll() {
  if (asking || document.hidden || api.hasSession() || now() !== 'wait') return; asking = true;
  try { const s = await api.checkBack(); if (s === 'ok') G.enter(); else if (s !== 'wait' && api.door.back) { api.setDoor({ back: null }); G.view = 'login'; G.err = s === 'no' ? 'הבקשה לא אושרה' : 'הבקשה כבר לא בתוקף. אפשר לשלוח שוב'; draw(); } else if (G.err) { G.err = ''; draw(); } }
  catch (e) { if (!e.status && !G.err) { G.err = 'אין חיבור לרשת. ננסה שוב לבד'; draw(); } } asking = false;
}
document.addEventListener('click', eye);
export function listen() { setInterval(poll, 4000); document.addEventListener('visibilitychange', poll); }
