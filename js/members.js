// ניהול החבורה. מוצג רק אצל מי שמנהל, והשרת בודק את זה שוב בכל פעולה.
import { api } from './api.js';
import * as M from './model.js';
import * as store from './store.js';
import { CONFIG } from './config.js';
import { inviteLink } from './gate.js';
import { $, esc, ltr, toast, sheet, closeSheet, confirmSheet } from './ui.js';
// הקוד מגיע מהשרת, רק למי שמנהל. אין מה להקליד ואין מה לזכור
const link = async renew => (await api.manage('invite', { new: !!renew })).code;
export const inviteText = c => `עולים ל־Havuyacht, אפליקציית היאכטה של החבו.\n\n${inviteLink(c)}\n\n1. פותחים את הקישור בספארי\n2. שלושת הקווים ליד הכתובת, ואז שיתוף\n3. הצגת עוד, ואז הוספה למסך הבית, והוסף\n4. פותחים מהסמל החדש, כותבים שם ובוחרים סיסמה\n\nבאייפד או במחשב פשוט פותחים את הקישור. כבר נרשמת? אותו שם ואותה סיסמה פותחים את אותו משתמש.`;
let X = null; export const setup = x => { X = x; };
const go = async (a, b, ok) => { try { await api.manage(a, b); await store.sync(); toast(ok); X.render(true); return true; } catch (e) { toast(e.message); return false; } };
// מי שהצטרף ועוד לא אמרתי שהוא מוכר. כאן תופסים חשבון כפול מיד
const NK = CONFIG.id + '.known', known = () => { try { return JSON.parse(localStorage.getItem(NK)); } catch (e) { return null; } }, know = l => { try { localStorage.setItem(NK, JSON.stringify(l)); } catch (e) {} };
export const newbies = () => { if (!api.admin) return []; const k = known(); if (!k) { know(api.members.map(m => m.id)); return []; } return api.members.filter(m => !m.left && !k.includes(m.id) && m.id !== api.userId()); };
export const asks = () => (api.backs || []).map(b => ({ ...b, name: (api.members.find(m => m.id === b.member) || {}).name || '' }));
const askRow = b => `<li class="it ofr"><span class="bodyb"><b>${esc(b.name)}: בקשה לחזור</b><small>המספר ${ltr(b.pin)}. לוודא שזה מה שכתוב שם</small></span><span class="yn"><button class="btn pri sm" data-a="crewYes" data-k="${b.id}">לאשר</button><button class="btn sm" data-a="crewNo" data-k="${b.id}">לא לאשר</button></span></li>`;
// שם שמזכיר מישהו שכבר כאן: אותה מילה ראשונה, או שם שמוכל בשם. רק רמז למנהל, החבר עצמו לא נשאל כלום
const words = n => String(n).toLowerCase().replace(/[\u0591-\u05C7"'`׳״.,_-]/g, '').split(/\s+/).filter(Boolean);
export const alike = (m, l) => l.find(x => x.id !== m.id && !x.left && [x.name, ...(x.old || [])].some(n => { const a = words(n), b = words(m.name), p = a.join(''), q = b.join(''); return a[0] === b[0] || Math.min(p.length, q.length) > 2 && (p.includes(q) || q.includes(p)); }));
const newRow = m => `<li class="it ofr"><span class="bodyb"><b>הצטרפות חדשה: ${esc(m.name)}</b><small>${(x => x ? `השם דומה ל־${esc(x.name)}. אותו אדם? מאחדים` : 'אם זה אדם שכבר נמצא ברשימה בשם אחר, מאחדים')(alike(m, api.members))}</small></span><span class="yn"><button class="btn pri sm" data-a="crewKnow" data-k="${m.id}">מוכר לי</button><button class="btn sm" data-a="crewSame" data-k="${m.id}">חשבון כפול</button><button class="btn sm" data-a="crewGhost" data-k="${m.id}">רוח רפאים</button></span></li>`;
export function view() {
  const l = X.people(), on = l.filter(p => !p.left && !p.ghost), gh = l.filter(p => p.ghost && !p.left), off = l.filter(p => p.left), q = asks(), nw = newbies(), row = (p, s) => `<li class="it"><button class="bodyb pc" data-a="crewOne" data-k="${p.id}">${X.face(p.look, 44)}<span><b>${esc(p.name)}</b>${s ? `<small>${s}</small>` : ''}</span></button></li>`;
  return `${q.length ? `<h2>מחכים לאישור שלך</h2><ul class="rows">${q.map(askRow).join('')}</ul>` : ''}${nw.length ? `<h2>חדשים</h2><ul class="rows">${nw.map(newRow).join('')}</ul>` : ''}<button class="btn pri" data-a="crewInvite">להזמין לחבורה</button><div class="rows"><button class="it" data-a="crewClose" aria-pressed="${!api.closed}"><span class="bodyb"><b>הרשמה פתוחה</b><small>${api.closed ? 'סגורה. אי אפשר לפתוח חשבון חדש, רק לחזור לקיים' : 'אחרי שכולם נרשמו כדאי לכבות, ואז לא ייתכן חשבון כפול'}</small></span><i class="sw ${api.closed ? '' : 'on'}"></i></button></div><h2>על הסיפון<em class="cnt2">${ltr(on.length)}</em></h2><ul class="rows">${on.map(p => row(p, p.id === X.me() ? 'הניהול אצלך' : p.old && p.old.length ? `קודם: ${esc(p.old.join(', '))}` : '')).join('')}</ul>${gh.length ? `<h2>רוחות רפאים<em class="cnt2">${ltr(gh.length)}</em></h2><ul class="rows gry">${gh.map(p => row(p, 'עוד לא בטוח. לא בהוצאות ולא בהצבעות')).join('')}</ul>` : ''}${off.length ? `<h2>כבר לא איתנו</h2><ul class="rows">${off.map(p => row(p, p.counted ? 'נשאר בחישוב ההוצאות' : 'לא בחישוב ההוצאות')).join('')}</ul>` : ''}`;
}
// מה יקרה למאזן שלו אם יוצאים מההוצאות של "כולם"
function effect(id) { const b = X.book(), n = M.ledger(b.e, b.p, b.m.map(m => m.id === id ? { ...m, out: true } : m))[id] || 0; return [b.net[id] || 0, n]; }
const bal = n => n > 0 ? `מגיע ${X.money(n)}` : n < 0 ? `נשאר להעביר ${X.money(-n)}` : 'מאוזן';
// הודעה למי שננעל בחוץ. הבקשה עצמה מגיעה לכאן לאישור
async function help(name) {
  let c = ''; try { c = await link(); } catch (e) { return toast(e.message); }
  const t = `${name}, ככה חוזרים לאפליקציה של הטיול:\n\n1. פותחים את האפליקציה, או את הקישור שכאן\n2. לוחצים "כבר יש לי משתמש", וכותבים את השם ${name} ואת הסיסמה\n\nשכחת את הסיסמה? לוחצים "שכחתי סיסמה", בוחרים ${name}, ושולחים לי את המספר שמופיע. אחרי אישור בוחרים סיסמה חדשה.\n\n${inviteLink(c)}`;
  sheet(`<h2>לעזור ל${esc(name)} לחזור</h2><p class="mut">שולחים את ההודעה. עם הסיסמה נכנסים לבד. בלי הסיסמה תגיע לכאן ולמסך הבית בקשה עם מספר, ואחרי אישור נפתח אותו חשבון, עם כל מה שנרשם.</p><a class="btn pri" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(t)}">לשלוח בוואטסאפ</a><button class="btn" data-x>סגירה</button>`, y => { y.onclick = e => { if (e.target.closest('[data-x]')) closeSheet(); }; });
}
export const acts = {
  crewYes: k => go('yes', { id: k }, 'אושר. עכשיו נבחרת שם סיסמה חדשה'), crewNo: k => go('no', { id: k }, 'הבקשה נדחתה'),
  crewKnow: k => { know([...known() || [], k]); X.render(true); },
  // רוח רפאים או מגיע בוודאות. קודם רואים מה זה עושה לכסף, ורק אז מאשרים
  async crewGhost(k) {
    const p = X.people().find(x => x.id === k), b = X.book(), as = out => M.ledger(b.e, b.p, b.m.map(m => m.id === k ? { ...m, out } : m)), was = b.net, n = as(!p.ghost), all = b.e.filter(e => e.who === 'all' && !(e.not || []).includes(k)).length, mine = (n[X.me()] || 0) - (was[X.me()] || 0), nm = esc(p.name);
    const cash = !all ? 'עוד אין הוצאות של כולם, ולכן שום סכום לא משתנה.' : p.ghost ? `${all === 1 ? 'הוצאה אחת' : ltr(all) + ' הוצאות'} של כולם יחולקו מחדש, גם אחורה. ${nm}: ${bal(n[k] || 0)}.${mine > 0 ? ` אצלך ירדו ${X.money(mine)}.` : ''} אף העברה שכבר נרשמה לא משתנה.` : `החלק בהוצאות של כולם חוזר לשאר החבורה. ${nm}: ${bal(n[k] || 0)}.`;
    sheet(`<div class="pp ${p.ghost ? '' : 'gry'}">${X.face(p.look, 84)}<h2>${p.ghost ? `${nm} על הסיפון, סופית?` : `${nm}: רוח רפאים`}</h2></div><p class="mut">${p.ghost ? 'הדמות עולה על היאכטה, והכל נפתח: כסף, הצבעות ורשימות. כולם מקבלים הודעה.' : 'נשארים באפליקציה ורואים הכל, עם שירים, סרטונים ותגובות. הדמות זוהרת, מנצנצת ומרחפת סביב היאכטה. הוצאות, הצבעות ורשימות לא מתייחסות אליה עד שמשנים.'}</p><p class="note">${cash}</p><button class="btn pri" data-y>${p.ghost ? 'להעלות לסיפון' : 'להפוך לרוח רפאים'}</button><button class="btn" data-x>ביטול</button>`, y => { y.onclick = async v => { const ok = v.target.closest('[data-y]'); if (!ok && !v.target.closest('[data-x]')) return; await closeSheet(); if (!ok) return; if (await go('ghost', { id: k, on: !p.ghost }, p.ghost ? `${p.name} על הסיפון` : `${p.name} עכשיו רוח רפאים`) && !(known() || []).includes(k)) acts.crewKnow(k); }; });
  },
  crewClose: () => go('close', { on: !api.closed }, api.closed ? 'ההרשמה נפתחה' : 'ההרשמה נסגרה'),
  // איחוד: k הוא הכפול, ובוחרים את החשבון שנשאר
  crewSame(k) {
    const p = X.people().find(x => x.id === k), l = X.people().filter(x => x.id !== k && !x.left);
    sheet(`<h2>${esc(p.name)} הוא חשבון כפול של מי?</h2><p class="mut">בוחרים את החשבון שנשאר. כל מה שנרשם בכפול עובר אליו, והכסף מתחלק מחדש בלי הכפילות.</p><div class="nms">${l.map(x => `<button type="button" class="btn" data-w="${x.id}">${esc(x.name)}</button>`).join('')}</div><button class="btn" data-x>ביטול</button>`, y => { y.onclick = async v => {
      const o = v.target.closest('[data-w]'); if (!o && !v.target.closest('[data-x]')) return; await closeSheet(); if (!o) return; const t = l.find(x => x.id === o.dataset.w), own = t.id === X.me();
      if (await confirmSheet(`לאחד את ${p.name} לתוך ${t.name}?`, `יישאר רק ${t.name}. ${own ? 'רק המכשירים שלך נשארים מחוברים.' : `כל המכשירים של ${p.name} ושל ${t.name} ימשיכו יחד בשם ${t.name}, עם הסיסמה של ${t.name}.`} ביטול האיחוד אפשרי רק מתוך השרת.`, 'לאחד')) go('merge', { id: k, to: t.id }, 'החשבונות אוחדו');
    }; });
  },
  async crewInvite() {
    let c; try { c = await link(); } catch (e) { return toast(e.message); }
    sheet(`<h2>להזמין לחבורה</h2><p class="mut">הודעה אחת לכולם, עם הקישור ועם הוראות ההתקנה. אפשר לשלוח לקבוצה בוואטסאפ.</p><div class="note" dir="auto" style="white-space:pre-line;overflow-wrap:anywhere;user-select:text;-webkit-user-select:text">${esc(inviteText(c))}</div><a class="btn pri" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(inviteText(c))}">לשלוח בוואטסאפ</a><button class="btn" data-cp>להעתיק את ההודעה</button><button class="btn" data-new>להחליף את הקישור</button><p class="hint">מחליפים רק אם הקישור הגיע למי שלא צריך. מי שכבר נרשם לא מושפע.</p>`, p => { p.onclick = async e => {
      if (e.target.closest('[data-cp]')) { try { await navigator.clipboard.writeText(inviteText(c)); toast('ההזמנה הועתקה'); } catch (x) { toast('ההעתקה לא הצליחה. אפשר ללחוץ שוב'); } return; }
      if (!e.target.closest('[data-new]')) return; await closeSheet(); if (!await confirmSheet('להחליף את קישור ההזמנה?', 'הקישור הקודם יפסיק לעבוד, וצריך לשלוח את החדש למי שעוד לא נרשם. מי שכבר בפנים לא מושפע.', 'להחליף')) return;
      try { await link(true); toast('יש קישור חדש'); acts.crewInvite(); } catch (x) { toast(x.message); }
    }; });
  },
  crewOne(k) {
    const p = X.people().find(x => x.id === k), own = k === X.me(), n = esc(p.name);
    sheet(`<div class="pp">${X.face(p.look, 84)}<h2>${n}</h2></div>${p.left ? `<p class="mut">${bal(X.book().net[k] || 0)}</p><div class="btns"><button class="btn pri" data-do="unleave">להחזיר לחבורה</button></div><p class="hint">אחרי ההחזרה נכנסים שוב עם השם והסיסמה.</p>` : `<div class="btns">${own ? '' : `<button class="btn ${p.ghost ? 'pri' : ''}" data-do="ghost">${p.ghost ? 'סופי: להעלות לסיפון' : 'עוד לא בטוח: רוח רפאים'}</button>`}<button class="btn" data-do="rename">לתקן את השם</button>${own ? '' : '<button class="btn" data-do="help">לעזור לחזור לחשבון</button><button class="btn" data-do="same">זה חשבון כפול: לאחד</button>'}<button class="btn" data-do="${own ? 'rotate' : 'cut'}">${own ? 'לנתק את שאר המכשירים שלי' : 'מכשיר אבד: לנתק הכל'}</button>${own ? '' : '<button class="btn bad" data-do="leave">להסיר מהחבורה</button>'}</div>`}`, q => { q.onclick = async e => {
      const d = e.target.closest('[data-do]'); if (!d) return; const a = d.dataset.do; await closeSheet();
      if (a === 'rename') return sheet(`<h2>תיקון שם</h2><form><label class="fld"><span>השם שכולם יראו</span><input name="n" required maxlength="20" autocomplete="off" value="${n}"></label><p class="err" hidden></p><button class="btn pri">שמירה</button></form>`, z => { const f = $('form', z); f.onsubmit = async v => { v.preventDefault(); try { await api.manage('rename', { id: k, name: f.n.value }); await store.sync(); await closeSheet(); toast('השם עודכן'); X.render(true); } catch (x) { const r = $('.err', z); r.hidden = false; r.textContent = x.message; } }; });
      if (a === 'ghost') return acts.crewGhost(k);
      if (a === 'same') return acts.crewSame(k);
      if (a === 'help') return help(p.name);
      if (a === 'unleave') return go('unleave', { id: k }, 'חזרה לחבורה נרשמה');
      if (a === 'cut') { if (await confirmSheet(`לנתק את כל המכשירים של ${p.name}?`, 'שום דבר שנרשם לא נמחק. כדי לחזור נכנסים עם השם והסיסמה.', 'לנתק')) go('cut', { id: k }, 'המכשירים נותקו'); return; }
      if (a === 'rotate') { if (await confirmSheet('לנתק את שאר המכשירים?', 'רק המכשיר הזה יישאר מחובר. גם קישור החירום הישן יפסיק לעבוד, וצריך לשמור חדש.', 'לנתק')) { try { await api.rotate(); toast('נותקו. עכשיו לשמור קישור חירום חדש, בסיסמה ומכשירים'); } catch (x) { toast(x.message); } } return; }
      const [w, z] = effect(k); sheet(`<h2>להסיר את ${n}?</h2><p class="mut">הגישה נסגרת, ומה שנלקח ברשימות חוזר להיות פנוי. שום רישום לא נמחק, ואפשר להחזיר. נשאר רק לבחור מה קורה בכסף:</p><div class="pickr tls c1"><button type="button" data-w="0"><b>יוצאים מהחישוב</b><small>הטיול ירד. החלק בהוצאות של כולם מתחלק מחדש. ${n}: ${bal(z)}</small></button><button type="button" data-w="1"><b>נשארים בחישוב</b><small>החלק בהוצאות לא משתנה. ${n}: ${bal(w)}</small></button></div><button class="btn" data-x>ביטול</button>`, y => { y.onclick = async v => { const o = v.target.closest('[data-w]'); if (!o && !v.target.closest('[data-x]')) return; await closeSheet(); if (o) go('leave', { id: k, counted: o.dataset.w === '1' }, `${p.name} כבר לא בחבורה`); }; });
    }; });
  }
};
