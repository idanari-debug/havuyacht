// המסכים. "פריטים" הוא דוגמה בלבד: מחליפים אותה בתוכן האמיתי, ומשאירים את הכניסה, המערכת והסל.
import { CONFIG } from './config.js';
import { api, connect } from './api.js';
import * as store from './store.js';
import * as PK from './passkey.js';
import * as db from './db.js';
import { $, esc, icon, toast, sheet, closeSheet, sheetOpen, confirmSheet, sortable, sorting, saveFile, pickFile, ltr } from './ui.js';
import { moving, flip, play, T } from './motion.js';
import { watchUpdates, version } from './update.js';
const S = store.S, root = $('#root'), vault = CONFIG.level === 'vault', group = CONFIG.level === 'group';
let screen = 'boot', tab = 'home', err = '', wait = false, dirty = false, mfa = null, row = null, face = false, ver = '', shown = '';
const typing = () => /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') && root.contains(document.activeElement);
const busy = () => sorting || moving() || sheetOpen() || typing();

// ---------- מסכי כניסה ----------
const field = (n, label, type = 'text', more = '') => `<label class="fld"><span>${label}</span><input name="${n}" type="${type}" required ${more}></label>`;
const gate = (title, sub, body, btn, extra = '') => `<main class="gate"><img src="icons/icon-192.png" alt="" width="72" height="72"><h1>${title}</h1><p class="mut">${sub}</p><form data-form="${screen}">${body}${err ? `<p class="err" role="alert">${esc(err)}</p>` : ''}<button class="btn pri" ${wait ? 'disabled' : ''}>${wait ? 'רגע…' : btn}</button></form>${extra}</main>`;
const G = {
  login: () => gate(esc(CONFIG.name), 'כניסה לחשבון', field('email', 'מייל', 'email', 'dir="ltr" autocomplete="username"') + field('pass', 'סיסמה', 'password', 'dir="ltr" autocomplete="current-password"'), 'כניסה'),
  join: () => gate(esc(CONFIG.name), 'הצטרפות עם קוד הזמנה', field('code', 'קוד הזמנה', 'text', `dir="ltr" autocapitalize="characters" autocomplete="off" value="${esc(invite)}"`) + field('name', 'השם שלך', 'text', 'maxlength="20" autocomplete="nickname"'), 'הצטרפות'),
  code: () => gate('קוד אימות', mfa && mfa.qr ? 'סורקים את הריבוע באפליקציית אימות, ואז מקלידים את הקוד שמופיע בה' : 'הקוד מאפליקציית האימות', (mfa && mfa.qr ? `<img class="qr" alt="ריבוע לסריקה" src="${esc(mfa.qr)}"><p class="mut">מהטלפון הזה אי אפשר לסרוק. מעתיקים את המפתח:</p><p class="mono">${ltr(mfa.secret)}</p>` : '') + field('otp', 'שש ספרות', 'text', 'dir="ltr" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,7}"'), 'אישור'),
  newvault: () => gate('סיסמה לכספת', 'הסיסמה הזאת מצפינה את הכל, ואף אחד לא יכול לשחזר אותה בשבילך. לפחות 10 תווים', field('p1', 'סיסמת הכספת', 'password', 'minlength="10" dir="ltr" autocomplete="new-password"') + field('p2', 'שוב, לאימות', 'password', 'minlength="10" dir="ltr" autocomplete="new-password"'), 'יצירת הכספת'),
  recovery: () => `<main class="gate"><h1>מפתח השחזור</h1><p class="mut">זו הדרך היחידה להיכנס אם הסיסמה נשכחת. כותבים על נייר ושומרים במקום בטוח. הוא לא יוצג שוב.</p><p class="mono big">${ltr(mfa)}</p><button class="btn pri" data-a="recoveryDone">כתבתי ושמרתי</button></main>`,
  unlock: () => gate(esc(CONFIG.name), 'סיסמת הכספת או מפתח השחזור', field('secret', 'סיסמה', 'password', 'dir="ltr" autocomplete="current-password"'), 'פתיחה', face ? '<button class="btn" data-a="face">פתיחה בזיהוי פנים</button>' : ''),
  offline: () => `<main class="gate"><h1>אין חיבור</h1><p class="mut">הכניסה הראשונה דורשת רשת. אחריה האפליקציה נפתחת גם בלי.</p><button class="btn pri" data-a="retry">ניסיון נוסף</button></main>`
};
let invite = '';

// ---------- מסכים ----------
const items = () => store.list('item').sort((a, b) => (a.order ?? 1e9) - (b.order ?? 1e9));
const state = () => S.failed ? `<button class="note bad" data-a="retryFailed">${S.failed} שינויים נדחו בשרת ושמורים במכשיר. לחיצה מנסה שוב</button>` : S.warning ? `<p class="note bad">${esc(S.warning)}</p>` : !S.online ? `<p class="note">אין חיבור. ${S.pending ? S.pending + ' שינויים ' : 'הכל '}${S.pending ? 'מחכים במכשיר ויעלו לבד' : 'שמור במכשיר'}</p>` : '';
let limit = 100;
const V = {
  home() { const l = items(); return `<header class="top"><h1>${esc(CONFIG.name)}</h1><button class="ib" data-a="tab" data-k="sys" aria-label="מערכת">${icon('gear')}</button></header>${state()}${!S.loaded ? '<div class="ghost"></div><div class="ghost"></div><div class="ghost"></div>' : l.length ? `<ul class="rows" id="list">${l.slice(0, limit).map(i => `<li class="it ${i.done ? 'done' : ''}" data-id="${esc(i.id)}"><button class="tick" data-a="done" data-k="${esc(i.id)}" aria-pressed="${!!i.done}" aria-label="סימון">${icon('check')}</button><button class="bodyb" data-a="edit" data-k="${esc(i.id)}"><b>${esc(i.title)}</b>${i.note ? `<small>${esc(i.note)}</small>` : ''}</button><span class="grip" data-grip aria-hidden="true">${icon('grip')}</span></li>`).join('')}</ul>${l.length > limit ? `<button class="btn" data-a="more">עוד ${l.length - limit}</button>` : ''}` : `<div class="empty"><p>עוד אין כאן כלום.</p><button class="btn pri" data-a="edit">להוסיף ראשון</button></div>`}${l.length ? '<div class="dock"><button class="btn pri" data-a="edit">הוספה</button></div>' : ''}`; },
  sys() { const look = window.Look.pref(), t = store.trash().length; return `<header class="top"><button class="ib" data-a="tab" data-k="home" aria-label="חזרה">${icon('back')}</button><h1>מערכת</h1><span class="ib ghosted"></span></header>${state()}
  <h2>תצוגה</h2><div class="seg" role="group">${[['auto', 'לפי השעה'], ['day', 'יום'], ['night', 'לילה']].map(([k, n]) => `<button data-a="look" data-k="${k}" aria-pressed="${look === k}">${n}</button>`).join('')}</div>
  <h2>שמירה</h2><div class="rows"><button class="row" data-a="sync"><b>סנכרון עכשיו</b><small>${S.pending ? S.pending + ' שינויים מחכים' : S.lastSync ? 'הכל עלה, ' + S.lastSync.toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) : 'עוד לא סונכרן'}</small></button><button class="row" data-a="backup"><b>גיבוי לקובץ</b><small>${vault ? 'מוצפן, נפתח רק עם סיסמת הכספת' : 'הקובץ קריא לכל מי שמחזיק בו'}</small></button><button class="row" data-a="restoreFile"><b>שחזור מגיבוי</b><small>מוסיף מה שחסר, לא דורס כלום</small></button><button class="row" data-a="tab" data-k="bin"><b>סל מחזור</b><small>${t ? t + ' פריטים' : 'ריק'}</small></button></div>
  <h2>${group ? 'החיבור שלי' : 'אבטחה'}</h2><div class="rows">${vault ? `<button class="row" data-a="faceToggle"><b>פתיחה בזיהוי פנים</b><small>${face ? 'פעילה במכשיר הזה' : 'כבויה'}</small></button><button class="row" data-a="lock"><b>נעילה עכשיו</b></button>` : ''}${group && api.moveLink ? '<button class="row" data-a="move"><b>מעבר לטלפון אחר</b><small>קישור אישי. מי שמחזיק בו נכנס בשמך</small></button>' : ''}<button class="row" data-a="out"><b>יציאה</b></button></div><p class="mut ver">גרסה ${esc(ver || '–')}${CONFIG.mode === 'demo' ? ' · הדגמה, שום דבר לא עולה לשרת' : ''}</p>`; },
  bin() { const l = store.trash(); return `<header class="top"><button class="ib" data-a="tab" data-k="sys" aria-label="חזרה">${icon('back')}</button><h1>סל מחזור</h1><span class="ib ghosted"></span></header><p class="mut">אפשר לשחזר כל פריט בלחיצה.</p>${l.length ? `<ul class="rows">${l.map(i => `<li class="it" data-id="${esc(i.id)}"><span class="bodyb"><b>${esc(i.title)}</b><small>נמחק ב־${ltr(new Date(i.deleted_at).toLocaleDateString('he-IL'))}</small></span><button class="btn sm" data-a="undel" data-k="${esc(i.id)}">שחזור</button></li>`).join('')}</ul>` : '<div class="empty"><p>הסל ריק.</p></div>'}`; }
};
function render(force) {
  if (!force && busy()) { dirty = true; return; } dirty = false;
  const h = screen === 'main' ? `<main class="view">${V[tab]()}</main>` : screen === 'boot' ? null : G[screen](); if (h === null || h === shown) return;
  const old = $('.view'), y = old && root.dataset.tab === tab ? old.scrollTop : 0, enter = root.dataset.tab !== tab; shown = h; root.innerHTML = h; root.dataset.tab = screen === 'main' ? tab : '';
  const v = $('.view'); if (v) { v.scrollTop = y; if (enter) play(v, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { ms: T.view }); }
  const L = $('#list'); if (L) sortable(L, ids => store.saveMany(ids.map((id, n) => ({ id, order: n })).filter(x => store.get(x.id).order !== x.order)));
}
const smooth = () => { const L = $('#list'); if (L && !busy()) flip(root, () => render(true)); else render(); };
document.addEventListener('still', () => { if (dirty) smooth(); }); root.addEventListener('focusout', () => setTimeout(() => { if (dirty) render(); }, 60));
store.onChange(() => { if (S.needLogin) { S.needLogin = false; if (!api.hasSession()) { screen = group ? 'join' : 'login'; err = 'צריך להיכנס מחדש. מה שנשמר במכשיר לא נמחק'; return render(true); } } if (screen === 'main') smooth(); });

// ---------- פעולות ----------
const A = {
  tab(k) { tab = k; render(true); }, look(k) { window.Look.set(k); render(true); }, more() { limit += 200; render(true); },
  retry: () => boot(), retryFailed: () => store.retryFailed(), done(k) { store.save({ id: k, done: !store.get(k).done }); },
  edit(k) { const i = k ? store.get(k) : { title: '', note: '' }; sheet(`<h2>${k ? 'עריכה' : 'חדש'}</h2><form><label class="fld"><span>שם</span><input name="title" required maxlength="200" value="${esc(i.title)}" autocomplete="off"></label><label class="fld"><span>הערה</span><textarea name="note" rows="3">${esc(i.note)}</textarea></label><div class="btns"><button class="btn pri">שמירה</button>${k ? `<button type="button" class="btn bad" data-del>מחיקה</button>` : ''}</div></form>`, p => {
    $('form', p).onsubmit = async e => { e.preventDefault(); const f = new FormData(e.target); await store.save({ ...(k ? { id: k } : { type: 'item', order: -Date.now(), done: false }), title: f.get('title').trim(), note: f.get('note').trim() }); closeSheet(); };
    if (k) $('[data-del]', p).onclick = async () => { await closeSheet(); await store.remove(k); toast('עבר לסל המחזור', () => store.restore(k)); };
  }); },
  async undel(k) { await store.restore(k); toast('שוחזר'); }, async sync() { await store.sync(); toast(S.online ? 'מסונכרן' : 'אין חיבור. הכל שמור במכשיר'); },
  async backup() { if (await saveFile(`${CONFIG.id}-${new Date().toISOString().slice(0, 10)}.json`, await store.backup())) toast('קובץ הגיבוי מוכן'); },
  async restoreFile() { const f = await pickFile(); if (f) await A.restoreText(await f.text()); },
  async restoreText(t) { try { const j = store.readBackup(t), go = async s => { const r = await store.restoreBackup(j, s); toast(`נוספו ${r.added}. ${r.kept} כבר היו כאן${r.bad ? '. ' + r.bad + ' לא נפתחו' : ''}`); }; try { await go(); } catch (e) { if (!e.needSecret) throw e; sheet(`<h2>סיסמת הגיבוי</h2><p class="mut">הגיבוי נעשה עם סיסמת כספת אחרת.</p><form>${field('s', 'סיסמה או מפתח שחזור', 'password', 'dir="ltr"')}<button class="btn pri">שחזור</button></form>`, p => { $('form', p).onsubmit = async x => { x.preventDefault(); try { await go(new FormData(x.target).get('s')); closeSheet(); } catch (y) { toast(y.message); } }; }); } } catch (e) { toast(e.message); } },
  async move() { if (await confirmSheet('קישור למעבר בין טלפונים', 'מי שפותח את הקישור נכנס בשמך. לשלוח רק לעצמך.', 'העתקת הקישור')) { try { await navigator.clipboard.writeText(api.moveLink()); toast('הועתק'); } catch (e) { toast('ההעתקה נחסמה במכשיר הזה'); } } },
  async face() { try { await store.unlockWith(await PK.unlock(), row); await enter(); } catch (e) { err = 'זיהוי הפנים לא הושלם. אפשר להיכנס עם הסיסמה'; render(true); } },
  async faceToggle() { try { if (face) await PK.remove(); else await PK.enroll(store.masterKey(), api.userId() || 'me'); face = !face; toast(face ? 'זיהוי הפנים פעיל' : 'כובה'); } catch (e) { toast(e.name === 'NotAllowedError' ? 'הפעולה בוטלה' : e.message); } render(true); },
  recoveryDone() { mfa = null; enter(); }, lock() { store.lock(); tab = 'home'; screen = 'unlock'; err = ''; render(true); },
  async out() { if (!await confirmSheet('לצאת?', group ? 'כדי לחזור צריך קישור אישי או קוד הזמנה. מה שעלה לשרת נשמר.' : 'מה שעלה לשרת נשמר, והעותק במכשיר הזה נמחק.', 'יציאה', true)) return; try { await store.signOut(); tab = 'home'; screen = group ? 'join' : 'login'; render(true); } catch (e) { toast(e.message); } }
};
const F = {
  async login(f) { await api.signIn(f.get('email').trim(), f.get('pass')); await next(); }, async join(f) { await api.join(f.get('code'), f.get('name')); await next(); },
  async code(f) { await api.verifyCode(mfa.id, f.get('otp').replace(/\D/g, '')); mfa = null; await next(); },
  async newvault(f) { if (f.get('p1') !== f.get('p2')) throw new Error('הסיסמאות לא זהות'); mfa = await store.createVault(f.get('p1')); screen = 'recovery'; },
  async unlock(f) { await store.unlock(f.get('secret'), row); await enter(); }
};
root.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b.dataset.k); });
root.addEventListener('submit', async e => { e.preventDefault(); if (wait) return; const f = new FormData(e.target), n = e.target.dataset.form; document.activeElement.blur(); wait = true; err = ''; const b = $('button.pri', e.target); b.disabled = true; b.textContent = 'רגע…'; try { await F[n](f); wait = false; } catch (x) { wait = false; err = x.message; } render(true); });

// ---------- פתיחה ----------
async function next() {
  if (!api.hasSession()) { screen = group ? 'join' : 'login'; return; }
  if (api.needsCode()) { mfa = await api.codeState(); screen = 'code'; return; }
  if (vault && !store.ready()) { row = await store.vaultRow(); face = await PK.enrolled(); screen = row ? 'unlock' : 'newvault'; return; }
  await enter();
}
async function enter() { screen = 'main'; err = ''; await store.loadLocal(); render(true); store.sync(); }
async function boot() {
  await connect(); const m = location.hash.match(/^#([mi])=(.+)$/); if (m) { history.replaceState(null, '', location.pathname + location.search); if (m[1] === 'i') invite = decodeURIComponent(m[2]); else if (api.acceptMove) { try { await api.acceptMove(m[2]); } catch (e) { err = 'הקישור לא תקף'; } } }
  try { await next(); } catch (e) { if (e.status === 401) screen = group ? 'join' : 'login'; else screen = 'offline'; }
  render(true); ver = await version(); face = vault && await PK.enrolled(); try { navigator.storage && navigator.storage.persist && await navigator.storage.persist(); } catch (e) {}
}
// נעילה אוטומטית של הכספת אחרי חמש דקות ברקע, וסנכרון בכל חזרה לאפליקציה
let hid = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { hid = Date.now(); return; } if (vault && screen === 'main' && Date.now() - hid > 300000) { closeSheet(); return A.lock(); } if (screen === 'main') store.sync(); });
addEventListener('online', () => store.sync()); addEventListener('offline', () => { S.online = false; if (screen === 'main') render(); });
watchUpdates(busy); boot();
if (CONFIG.mode === 'demo') window.__app = { store, A, db };   // לבדיקות אוטומטיות, רק בהדגמה
