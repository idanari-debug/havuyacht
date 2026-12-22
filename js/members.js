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
export const asks = () => (api.backs || []).map(b => ({ ...b, name: (api.members.find(m => m.id === b.member) || {}).name || '' }));
const askRow = b => `<li class="it ofr"><span class="bodyb"><b>${esc(b.name)}: בקשה לחזור</b><small>המספר ${ltr(b.pin)}. לוודא שזה מה שכתוב שם</small></span><span class="yn"><button class="btn pri sm" data-a="crewYes" data-k="${b.id}">לאשר</button><button class="btn sm" data-a="crewNo" data-k="${b.id}">לא לאשר</button></span></li>`;
export function view() {
  const l = X.people(), on = l.filter(p => !p.left), off = l.filter(p => p.left), q = asks(), row = (p, s) => `<li class="it"><button class="bodyb pc" data-a="crewOne" data-k="${p.id}">${X.face(p.look, 44)}<span><b>${esc(p.name)}</b>${s ? `<small>${s}</small>` : ''}</span></button></li>`;
  return `${q.length ? `<h2>מחכים לאישור שלך</h2><ul class="rows">${q.map(askRow).join('')}</ul>` : ''}<button class="btn pri" data-a="crewInvite">להזמין לחבורה</button><h2>על הסיפון<em class="cnt2">${ltr(on.length)}</em></h2><ul class="rows">${on.map(p => row(p, p.id === X.me() ? 'הניהול אצלך' : '')).join('')}</ul>${off.length ? `<h2>כבר לא איתנו</h2><ul class="rows">${off.map(p => row(p, p.counted ? 'נשאר בחישוב ההוצאות' : 'לא בחישוב ההוצאות')).join('')}</ul>` : ''}`;
}
// מה יקרה למאזן שלו אם יוצאים מההוצאות של "כולם"
function effect(id) { const b = X.book(), n = M.ledger(b.e, b.p, b.m.map(m => m.id === id ? { ...m, out: true } : m))[id] || 0; return [b.net[id] || 0, n]; }
const bal = n => n > 0 ? `מגיע ${X.money(n)}` : n < 0 ? `נשאר להעביר ${X.money(-n)}` : 'מאוזן';
export const acts = {
  crewYes: k => go('yes', { id: k }, 'אושר. הטלפון הקודם נותק'), crewNo: k => go('no', { id: k }, 'הבקשה נדחתה'),
  crewInvite() {
    const c = saved(); sheet(`<h2>הזמנה לחבורה</h2><form data-inv><label class="fld"><span>קוד ההזמנה</span><input name="c" required dir="ltr" autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(c)}"></label><p class="hint">הקוד נשמר רק בטלפון הזה. ההודעה כוללת את הקישור ואת הוראות ההתקנה.</p><p class="err" hidden></p><button class="btn pri">לשלוח בוואטסאפ</button><button type="button" class="btn" data-cp>להעתיק את ההודעה</button></form>`, p => {
      const f = $('form', p), take = async () => { const v = read(f.c.value).code, e = $('.err', p); e.hidden = true; if (v) { try { await api.names(v); try { localStorage.setItem(KEY, v); } catch (x) {} return v; } catch (x) { e.textContent = x.message; } } else e.textContent = 'הקוד הוא 12 אותיות ומספרים'; e.hidden = false; return null; };
      f.onsubmit = async e => { e.preventDefault(); const v = await take(); if (!v) return; const u = 'https://wa.me/?text=' + encodeURIComponent(inviteText(v)); const l = document.createElement('a'); Object.assign(l, { href: u, target: '_blank', rel: 'noopener' }); l.click(); };
      $('[data-cp]', p).onclick = async () => { const v = await take(); if (!v) return; try { await navigator.clipboard.writeText(inviteText(v)); toast('ההזמנה הועתקה'); } catch (x) { toast('ההעתקה לא הצליחה. אפשר ללחוץ שוב'); } };
    });
  },
  crewOne(k) {
    const p = X.people().find(x => x.id === k), own = k === X.me(), n = esc(p.name);
    sheet(`<div class="pp">${X.face(p.look, 84)}<h2>${n}</h2></div>${p.left ? `<p class="mut">${bal(X.book().net[k] || 0)}</p><div class="btns"><button class="btn pri" data-do="unleave">להחזיר לחבורה</button></div><p class="hint">אחרי ההחזרה נכנסים שוב מהאפליקציה, עם השם ובאישור שלך.</p>` : `<div class="btns"><button class="btn" data-do="rename">לתקן את השם</button><button class="btn" data-do="${own ? 'rotate' : 'cut'}">${own ? 'לנתק את שאר הטלפונים שלי' : 'הטלפון אבד: לנתק אותו'}</button>${own ? '' : '<button class="btn bad" data-do="leave">להסיר מהחבורה</button>'}</div>`}`, q => { q.onclick = async e => {
      const d = e.target.closest('[data-do]'); if (!d) return; const a = d.dataset.do; await closeSheet();
      if (a === 'rename') return sheet(`<h2>תיקון שם</h2><form><label class="fld"><span>השם שכולם יראו</span><input name="n" required maxlength="20" autocomplete="off" value="${n}"></label><p class="err" hidden></p><button class="btn pri">שמירה</button></form>`, z => { const f = $('form', z); f.onsubmit = async v => { v.preventDefault(); try { await api.manage('rename', { id: k, name: f.n.value }); await store.sync(); await closeSheet(); toast('השם עודכן'); X.render(true); } catch (x) { const r = $('.err', z); r.hidden = false; r.textContent = x.message; } }; });
      if (a === 'unleave') return go('unleave', { id: k }, 'חזרה לחבורה נרשמה');
      if (a === 'cut') { if (await confirmSheet(`לנתק את הטלפון של ${p.name}?`, 'שום דבר שנרשם לא נמחק. כדי לחזור נכנסים מטלפון אחר, בוחרים את השם ומחכים לאישור שלך.', 'לנתק')) go('cut', { id: k }, 'הטלפון נותק'); return; }
      if (a === 'rotate') { if (await confirmSheet('לנתק את שאר הטלפונים?', 'רק הטלפון הזה יישאר מחובר. גם הקישור האישי הישן יפסיק לעבוד, וצריך לשמור חדש.', 'לנתק')) { try { await api.rotate(); toast('נותקו. עכשיו לשמור קישור אישי חדש, בהגדרות'); } catch (x) { toast(x.message); } } return; }
      const [w, z] = effect(k); sheet(`<h2>להסיר את ${n}?</h2><p class="mut">הגישה נסגרת, ומה שנלקח ברשימות חוזר להיות פנוי. שום רישום לא נמחק, ואפשר להחזיר. נשאר רק לבחור מה קורה בכסף:</p><div class="pickr tls c1"><button type="button" data-w="0"><b>יוצאים מהחישוב</b><small>הטיול ירד. החלק בהוצאות של כולם מתחלק מחדש. ${n}: ${bal(z)}</small></button><button type="button" data-w="1"><b>נשארים בחישוב</b><small>החלק בהוצאות לא משתנה. ${n}: ${bal(w)}</small></button></div><button class="btn" data-x>ביטול</button>`, y => { y.onclick = async v => { const o = v.target.closest('[data-w]'); if (!o && !v.target.closest('[data-x]')) return; await closeSheet(); if (o) go('leave', { id: k, counted: o.dataset.w === '1' }, `${p.name} כבר לא בחבורה`); }; });
    }; });
  }
};
