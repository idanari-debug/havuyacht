// סיסמה ומכשירים: אותו משתמש בטלפון, באייפד ובמחשב. השרת מחזיק מפתח נפרד לכל מכשיר, ולכן ניתוק אחד לא נוגע באחרים.
import { CONFIG } from './config.js';
import { api } from './api.js';
import { $, esc, icon, toast, sheet, closeSheet, confirmSheet } from './ui.js';
import { passFld, loginLink } from './gate.js';
let X = {}; export const setup = x => { X = x; };
export const need = () => CONFIG.mode === 'live' && api.pass === false;
// שם המשתמש מצורף לטופס, אחרת האייפון שומר סיסמה בלי לדעת של מי היא
const who = () => `<input class="sr" name="username" autocomplete="username" value="${esc(api.myName())}" readonly tabindex="-1" aria-hidden="true">`;
export const askPass = () => new Promise(done => {
  const has = api.pass === true;
  sheet(`<h2>${has ? 'להחליף סיסמה' : 'בוחרים סיסמה'}</h2><p class="mut">${has ? 'אחרי ההחלפה נשאר מחובר רק המכשיר הזה. באחרים נכנסים שוב, עם הסיסמה החדשה.' : `השם ${esc(api.myName())} והסיסמה פותחים את אותו משתמש בכל מכשיר: טלפון, אייפד או מחשב. שום דבר שרשמת לא משתנה.`}</p><form>${who()}${has ? passFld('old', 'הסיסמה הנוכחית', 'current-password') : ''}${passFld('pass', has ? 'הסיסמה החדשה' : 'סיסמה לבחירתך', 'new-password', 'לפחות 6 תווים')}<p class="err" role="alert" hidden></p><button class="btn pri">שמירה</button></form>${has ? '' : '<button class="tskip" data-later>אחר כך</button>'}`, p => {
    const l = $('[data-later]', p), f = $('form', p); if (l) l.onclick = () => closeSheet();
    f.onsubmit = async e => {
      e.preventDefault(); const b = $('.pri', f), r = $('.err', f); if (b.disabled) return; b.disabled = true; r.hidden = true;
      try { await api.setPass(f.elements.pass.value, has ? f.elements.old.value : undefined); toast(has ? 'הסיסמה הוחלפה' : 'הסיסמה נשמרה'); await closeSheet(); }
      catch (x) { r.textContent = x.message; r.hidden = false; b.disabled = false; }
    };
  }, done);
});
const ago = t => { const m = (Date.now() - new Date(t)) / 6e4; return m < 70 ? 'בשעה האחרונה' : m < 1440 ? 'היום' : m < 2880 ? 'אתמול' : `לפני ${Math.floor(m / 1440)} ימים`; };
// הקישור למכשיר נוסף: ההזמנה שאיתה נכנסו לכאן, והשם. בלי הסיסמה
async function link() { let c = (api.last() || {}).code; if (!c && api.admin) c = (await api.manage('invite', {})).code; return c ? loginLink(c, api.myName()) : ''; }
export async function open() {
  sheet('<h2>סיסמה ומכשירים</h2><p class="mut">רגע…</p>'); let j, u = '';
  try { [j, u] = await Promise.all([api.devices(), link().catch(() => '')]); } catch (e) { const m = $('#sheet .mut'); if (m) m.textContent = e.message; return; }
  if (!$('#sheet .panel')) return; const l = j.devs || [];
  sheet(`<h2>סיסמה ומכשירים</h2><div class="rows"><button class="row" data-do="pass"><b>${j.pass ? 'להחליף סיסמה' : 'לבחור סיסמה'}</b><small>${j.pass ? `נכנסים עם השם ${esc(api.myName())} והסיסמה שלך` : 'בלי סיסמה אפשר להיכנס רק מהמכשיר הזה'}</small></button></div>
    ${j.pass ? `<h2>להיכנס ממכשיר נוסף</h2><p class="mut">${u ? 'פותחים את הקישור באייפד או במחשב וכותבים את הסיסמה. השם כבר מחכה שם.' : 'פותחים במכשיר השני את הודעת ההזמנה, נוגעים ב"כבר יש לי משתמש" וכותבים את השם והסיסמה.'}</p>${u ? '<button class="btn pri" data-do="link">לשלוח לעצמי את הקישור</button>' : ''}` : ''}
    <h2>מחוברים עכשיו</h2><ul class="rows">${l.map(d => `<li class="it"><span class="bodyb"><b>${esc(d.label || 'מכשיר')}</b><small>${d.me ? 'המכשיר הזה' : `בשימוש ${ago(d.seen)}`}</small></span>${d.me ? `<span class="lead">${icon('check')}</span>` : `<button class="btn sm" data-off="${esc(d.id)}">לנתק</button>`}</li>`).join('')}</ul>
    ${api.admin ? '<div class="rows"><button class="row" data-do="key"><b>קישור חירום, רק לך</b><small>מחזיר אותך גם בלי סיסמה, כי אין מי שיאשר לך. לשמור במקום פרטי</small></button></div>' : ''}${j.pass ? '<button class="btn bad" data-do="out">לצאת מהמכשיר הזה</button>' : ''}`, p => { p.onclick = async e => {
    const o = e.target.closest('[data-off]'), d = (e.target.closest('[data-do]') || { dataset: {} }).dataset.do;
    if (o) { const n = l.find(x => x.id === o.dataset.off); await closeSheet(); if (await confirmSheet(`לנתק את ה${n.label || 'מכשיר'}?`, 'מה שנרשם בו כבר שמור. כדי לחזור נכנסים בו שוב עם הסיסמה. אבד? אחרי הניתוק כדאי גם להחליף סיסמה.', 'לנתק')) { try { await api.dropDevice(n.id); toast('נותק'); } catch (x) { toast(x.message); } } return open(); }
    if (d === 'pass') { await closeSheet(); return askPass(); }
    if (d === 'link') { try { if (navigator.share && navigator.maxTouchPoints) await navigator.share({ text: `הכניסה שלי ל־Havuyacht ממכשיר נוסף:\n${u}` }); else { await navigator.clipboard.writeText(u); toast('הקישור הועתק. שולחים אותו לעצמך ופותחים במכשיר השני'); } } catch (x) { if (x.name !== 'AbortError') toast('לא הצליח. אפשר לנסות שוב'); } return; }
    if (d === 'key') { try { await navigator.clipboard.writeText(api.moveLink()); toast('הועתק. לשמור במקום פרטי ולא לשלוח לאף אחד'); } catch (x) { toast('ההעתקה לא הצליחה'); } return; }
    if (d === 'out') { await closeSheet(); if (await confirmSheet('לצאת מהמכשיר הזה?', 'הנתונים יימחקו רק מכאן. הכל שמור בחשבון, ומחכה לך במכשירים האחרים ובכניסה הבאה.', 'לצאת')) { try { await X.out(); } catch (x) { toast(x.message); } } }
  }; });
}
