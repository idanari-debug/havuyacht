// שרת לכמה אנשים: קוד הזמנה ושם, בלי מייל ובלי סיסמה. פונקציה אחת בשרת, והיא בודקת כל בקשה.
import { CONFIG } from './config.js';
import { ApiError } from './error.js';
const TKEY = CONFIG.id + '.member';
let me = null; try { me = JSON.parse(localStorage.getItem(TKEY) || 'null'); } catch (e) {}
const keep = m => { me = m; try { m ? localStorage.setItem(TKEY, JSON.stringify(m)) : localStorage.removeItem(TKEY); } catch (e) {} };
export const hasSession = () => !!me;
export const needsCode = () => false;
export const userId = () => me && me.id;
export const token = () => me && me.token;
async function call(a, b = {}) {
  let r, j = null;
  try { r = await fetch(`${CONFIG.url}/rest/v1/rpc/${CONFIG.table}_call`, { method: 'POST', headers: { apikey: CONFIG.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ a, t: me ? me.token : null, b }) }); }
  catch (e) { throw new ApiError(0, 'אין חיבור לרשת'); }
  try { j = await r.json(); } catch (e) {}
  if (!r.ok) throw new ApiError(r.status, 'השרת החזיר שגיאה (' + r.status + ')');
  if (j && j.error) { if (j.status === 401) keep(null); throw new ApiError(j.status || 400, j.error); }
  return j;
}
export async function join(code, name) { const j = await call('join', { code: code.trim().toUpperCase(), name: name.trim() }); keep({ id: j.id, token: j.token, name: name.trim() }); }
// קישור אישי למעבר בין מכשירים. מי שמחזיק בו נכנס בשם החבר, ולכן הוא סודי כמו סיסמה
export const moveLink = () => location.origin + location.pathname + '?live#m=' + btoa(JSON.stringify([me.id, me.token]));
export async function acceptMove(hash) { const [id, token] = JSON.parse(atob(hash)); const was = me; me = { id, token }; try { const j = await call('me'); keep({ id, token, name: j.name }); } catch (e) { me = was; throw e; } }
export async function signOut() { keep(null); members = []; try { localStorage.removeItem(MKEY); } catch (e) {} }
// שמות החברים נשמרים גם במכשיר, כדי שהפתיחה תדע מיד מי על הסיפון, גם בלי קליטה
const MKEY = CONFIG.id + '.crew'; let mem = []; try { mem = (me && JSON.parse(localStorage.getItem(MKEY))) || []; } catch (e) {}
export let members = mem;
export async function listDocs() {
  const out = [];
  for (let off = 0; ; off += 1000) { const j = await call('list', { off }); members = j.members; try { localStorage.setItem(MKEY, JSON.stringify(members)); } catch (e) {} out.push(...j.docs); if (j.docs.length < 1000) return out; }
}
export async function upsertDocs(rows) { return call('put', { rows }); }
