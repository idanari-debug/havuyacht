// ניהול החבורה. מוצג רק אצל מי שמנהל, והשרת בודק את זה שוב בכל פעולה.
import { api } from './api.js';
import * as M from './model.js';
import * as store from './store.js';
import { CONFIG } from './config.js';
import { inviteLink, read } from './gate.js';
import { $, esc, ltr, toast, sheet, closeSheet, confirmSheet } from './ui.js';
const KEY = CONFIG.id + '.invite', saved = () => { try { return localStorage.getItem(KEY) || ''; } catch (e) { return ''; } };
export const inviteText = c => `עולים לסיפון! האפליקציה של הטיול ליוון מוכנה: כסף, ציוד, שירים וסרטונים במקום אחד.\n\n${inviteLink(c)}\n\n1. פותחים את הקישור בספארי\n2. לוחצים על שיתוף, ואז על הוספה למסך הבית\n3. פותחים מהסמל החדש וכותבים שם\n\nהאפליקציה ביקשה הזמנה? מעתיקים את כל ההודעה הזאת ומדביקים שם.`;
let X = null; export const setup = x => { X = x; };
const go = async (a, b, ok) => { try { await api.manage(a, b); await store.sync(); toast(ok); X.render(true); return true; } catch (e) { toast(e.message); return false; } };
// מי שהצטרף ועוד לא אמרתי שהוא מוכר. כאן תופסים חשבון כפול מיד
const NK = CONFIG.id + '.known', known = () => { try { return JSON.parse(localStorage.getItem(NK)); } catch (e) { return null; } }, know = l => { try { localStorage.setItem(NK, JSON.stringify(l)); } catch (e) {} };
export const newbies = () => { if (!api.admin) return []; const k = known(); if (!k) { know(api.members.map(m => m.id)); return []; } return api.members.filter(m => !m.left && !k.includes(m.id) && m.id !== api.userId()); };
export const asks = () => (api.backs || []).map(b => ({ ...b, name: (api.members.find(m => m.id === b.member) || {}).name || '' }));
const askRow = b => `<li class="it ofr"><span class="bodyb"><b>${esc(b.name)}: בקשה לחזור</b><small>המספר ${ltr(b.pin)}. לוודא שזה מה שכתוב שם</small></span><span class="yn"><button class="btn pri sm" data-a="crewYes" data-k="${b.id}">לאשר</button><button class="btn sm" data-a="crewNo" data-k="${b.id}">לא לאשר</button></span></li>`;
const newRow = m => `<li class="it ofr"><span class="bodyb"><b>הצטרפות חדשה: ${esc(m.name)}</b><small>אם זה אדם שכבר נמצא ברשימה בשם אחר, מאחדים</small></span><span class="yn"><button class="btn pri sm" data-a="crewKnow" data-k="${m.id}">מוכר לי</button><button class="btn sm" data-a="crewSame" data-k="${m.id}">חשבון כפול</button></span></li>`;
export function view() {
  const l = X.people(), on = l.filter(p => !p.left), off = l.filter(p => p.left), q = asks(), nw = newbies(), row = (p, s) => `<li class="it"><button class="bodyb pc" data-a="crewOne" data-k="${p.id}">${X.face(p.look, 44)}<span><b>${esc(p.name)}</b>${s ? `<small>${s}</small>` : ''}</span></button></li>`;
  return `${q.length ? `<h2>מחכים לאישור שלך</h2><ul class="rows">${q.map(askRow).join('')}</ul>` : ''}${nw.length ? `<h2>חדשים</h2><ul class="rows">${nw.map(newRow).join('')}</ul>` : ''}<button class="btn pri" data-a="crewInvite">להזמין לחבורה</button><div class="rows"><button class="it" data-a="crewClose" aria-pressed="${!api.closed}"><span class="bodyb"><b>הרשמה פתוחה</b><small>${api.closed ? 'סגורה. אי אפשר לפתוח חשבון חדש, רק לחזור לקיים' : 'אחרי שכולם נרשמו כדאי לכבות, ואז לא ייתכן חשבון כפול'}</small></span><i class="sw ${api.closed ? '' : 'on'}"></i></button></div><h2>על הסיפון<em class="cnt2">${ltr(on.length)}</em></h2><ul class="rows">${on.map(p => row(p, p.id === X.me() ? 'הניהול אצלך' : p.old && p.old.length ? `קודם: ${esc(p.old.join(', '))}` : '')).join('')}</ul>${off.length ? `<h2>כבר לא איתנו</h2><ul class="rows">${off.map(p => row(p, p.counted ? 'נשאר בחישוב ההוצאות' : 'לא בחישוב ההוצאות')).join('')}</ul>` : ''}`;
}
// מה יקרה למאזן שלו אם יוצאים מההוצאות של "כולם"
function effect(id) { const b = X.book(), n = M.ledger(b.e, b.p, b.m.map(m => m.id === id ? { ...m, out: true } : m))[id] || 0; return [b.net[id] || 0, n]; }
const bal = n => n > 0 ? `מגיע ${X.money(n)}` : n < 0 ? `נשאר להעביר ${X.money(-n)}` : 'מאוזן';
// הודעה למי שננעל בחוץ. הבקשה עצמה מגיעה לכאן לאישור
function help(name) {
  const c = saved(), t = `${name}, ככה חוזרים לאפליקציה של הטיול:\n\n1. פותחים את הסמל. אין סמל? פותחים את הקישור בספארי ומוסיפים שוב\n2. לוחצים "כבר נרשמתי פעם" ובוחרים ${name}\n3. מופיע מספר בן 4 ספרות. שולחים לי אותו, ואני מאשר\n${c ? '\n' + inviteLink(c) : ''}`.replace('ואני מאשר', 'והאישור אצלי');
  sheet(`<h2>לעזור ל${esc(name)} לחזור</h2><p class="mut">שולחים את ההודעה. כשהבקשה תגיע, היא תופיע כאן ובמסך הבית עם מספר. מאשרים, והטלפון נפתח על אותו חשבון, עם כל מה שנרשם.</p>${c ? '' : '<p class="hint">כדי שגם הקישור ייכנס להודעה, פותחים פעם אחת "להזמין לחבורה" ומזינים את הקוד.</p>'}<a class="btn pri" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(t)}">לשלוח בוואטסאפ</a><button class="btn" data-x>סגירה</button>`, y => { y.onclick = e => { if (e.target.closest('[data-x]')) closeSheet(); }; });
}
export const acts = {
  crewYes: k => go('yes', { id: k }, 'אושר. הטלפון הקודם נותק'), crewNo: k => go('no', { id: k }, 'הבקשה נדחתה'),
  crewKnow: k => { know([...known() || [], k]); X.render(true); },
  crewClose: () => go('close', { on: !api.closed }, api.closed ? 'ההרשמה נפתחה' : 'ההרשמה נסגרה'),
  // איחוד: k הוא הכפול, ובוחרים את החשבון שנשאר
  crewSame(k) {
    const p = X.people().find(x => x.id === k), l = X.people().filter(x => x.id !== k && !x.left);
    sheet(`<h2>${esc(p.name)} הוא חשבון כפול של מי?</h2><p class="mut">בוחרים את החשבון שנשאר. כל מה שנרשם בכפול עובר אליו, והכסף מתחלק מחדש בלי הכפילות.</p><div class="nms">${l.map(x => `<button type="button" class="btn" data-w="${x.id}">${esc(x.name)}</button>`).join('')}</div><button class="btn" data-x>ביטול</button>`, y => { y.onclick = async v => {
      const o = v.target.closest('[data-w]'); if (!o && !v.target.closest('[data-x]')) return; await closeSheet(); if (!o) return; const t = l.find(x => x.id === o.dataset.w), own = t.id === X.me();
      if (await confirmSheet(`לאחד את ${p.name} לתוך ${t.name}?`, `יישאר רק ${t.name}. ${own ? 'הטלפון הזה נשאר מחובר.' : `הטלפון שמחובר עכשיו בשם ${p.name} ימשיך בשם ${t.name}, וטלפון קודם של ${t.name} יתנתק.`} ביטול האיחוד אפשרי רק מתוך השרת.`, 'לאחד')) go('merge', { id: k, to: t.id }, 'החשבונות אוחדו');
    }; });
  },
  crewInvite() {
    const c = saved(); sheet(`<h2>הזמנה לחבורה</h2><form data-inv><label class="fld"><span>קוד ההזמנה</span><input name="c" required dir="ltr" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(c)}"></label><p class="hint">הקוד נשמר רק בטלפון הזה. ההודעה כוללת את הקישור ואת הוראות ההתקנה.</p><p class="err" hidden></p><button class="btn pri">לשלוח בוואטסאפ</button><button type="button" class="btn" data-cp>להעתיק את ההודעה</button></form>`, p => {
      const f = $('form', p), take = async () => { const v = read(f.c.value).code, e = $('.err', p); e.hidden = true; if (v) { try { await api.names(v); try { localStorage.setItem(KEY, v); } catch (x) {} return v; } catch (x) { e.textContent = x.message; } } else e.textContent = 'הקוד הוא 12 אותיות ומספרים'; e.hidden = false; return null; };
      f.onsubmit = async e => { e.preventDefault(); const v = await take(); if (!v) return; const u = 'https://wa.me/?text=' + encodeURIComponent(inviteText(v)); const l = document.createElement('a'); Object.assign(l, { href: u, target: '_blank', rel: 'noopener' }); l.click(); };
      $('[data-cp]', p).onclick = async () => { const v = await take(); if (!v) return; try { await navigator.clipboard.writeText(inviteText(v)); toast('ההזמנה הועתקה'); } catch (x) { toast('ההעתקה לא הצליחה. אפשר ללחוץ שוב'); } };
    });
  },
  crewOne(k) {
    const p = X.people().find(x => x.id === k), own = k === X.me(), n = esc(p.name);
    sheet(`<div class="pp">${X.face(p.look, 84)}<h2>${n}</h2></div>${p.left ? `<p class="mut">${bal(X.book().net[k] || 0)}</p><div class="btns"><button class="btn pri" data-do="unleave">להחזיר לחבורה</button></div><p class="hint">אחרי ההחזרה נכנסים שוב מהאפליקציה, עם השם ובאישור שלך.</p>` : `<div class="btns"><button class="btn" data-do="rename">לתקן את השם</button>${own ? '' : '<button class="btn" data-do="help">לעזור לחזור לחשבון</button><button class="btn" data-do="same">זה חשבון כפול: לאחד</button>'}<button class="btn" data-do="${own ? 'rotate' : 'cut'}">${own ? 'לנתק את שאר הטלפונים שלי' : 'הטלפון אבד: לנתק אותו'}</button>${own ? '' : '<button class="btn bad" data-do="leave">להסיר מהחבורה</button>'}</div>`}`, q => { q.onclick = async e => {
      const d = e.target.closest('[data-do]'); if (!d) return; const a = d.dataset.do; await closeSheet();
      if (a === 'rename') return sheet(`<h2>תיקון שם</h2><form><label class="fld"><span>השם שכולם יראו</span><input name="n" required maxlength="20" autocomplete="off" value="${n}"></label><p class="err" hidden></p><button class="btn pri">שמירה</button></form>`, z => { const f = $('form', z); f.onsubmit = async v => { v.preventDefault(); try { await api.manage('rename', { id: k, name: f.n.value }); await store.sync(); await closeSheet(); toast('השם עודכן'); X.render(true); } catch (x) { const r = $('.err', z); r.hidden = false; r.textContent = x.message; } }; });
      if (a === 'same') return acts.crewSame(k);
      if (a === 'help') return help(p.name);
      if (a === 'unleave') return go('unleave', { id: k }, 'חזרה לחבורה נרשמה');
      if (a === 'cut') { if (await confirmSheet(`לנתק את הטלפון של ${p.name}?`, 'שום דבר שנרשם לא נמחק. כדי לחזור נכנסים מטלפון אחר, בוחרים את השם ומחכים לאישור שלך.', 'לנתק')) go('cut', { id: k }, 'הטלפון נותק'); return; }
      if (a === 'rotate') { if (await confirmSheet('לנתק את שאר הטלפונים?', 'רק הטלפון הזה יישאר מחובר. גם הקישור האישי הישן יפסיק לעבוד, וצריך לשמור חדש.', 'לנתק')) { try { await api.rotate(); toast('נותקו. עכשיו לשמור קישור אישי חדש, בהגדרות'); } catch (x) { toast(x.message); } } return; }
      const [w, z] = effect(k); sheet(`<h2>להסיר את ${n}?</h2><p class="mut">הגישה נסגרת, ומה שנלקח ברשימות חוזר להיות פנוי. שום רישום לא נמחק, ואפשר להחזיר. נשאר רק לבחור מה קורה בכסף:</p><div class="pickr tls c1"><button type="button" data-w="0"><b>יוצאים מהחישוב</b><small>הטיול ירד. החלק בהוצאות של כולם מתחלק מחדש. ${n}: ${bal(z)}</small></button><button type="button" data-w="1"><b>נשארים בחישוב</b><small>החלק בהוצאות לא משתנה. ${n}: ${bal(w)}</small></button></div><button class="btn" data-x>ביטול</button>`, y => { y.onclick = async v => { const o = v.target.closest('[data-w]'); if (!o && !v.target.closest('[data-x]')) return; await closeSheet(); if (o) go('leave', { id: k, counted: o.dataset.w === '1' }, `${p.name} כבר לא בחבורה`); }; });
    }; });
  }
};
