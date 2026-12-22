// פלייליסט אוטומטי בספוטיפיי. האפליקציה רק מבקשת מהשרת לעדכן, וכל הגישה לספוטיפיי נשארת בשרת.
import { CONFIG } from './config.js';
import { api } from './api.js';
import * as store from './store.js';
export async function call(a, more = {}) {
  let r, j; try { r = await fetch(`${CONFIG.url}/functions/v1/${CONFIG.table}-spotify`, { method: 'POST', headers: { apikey: CONFIG.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ a, t: api.token(), ...more }) }); j = await r.json(); } catch (e) { throw new Error('אין חיבור לרשת'); }
  if (!r.ok || j.error) throw Object.assign(new Error(j.error || 'משהו לא הצליח'), { kind: j.kind }); return j;
}
// מעדכן אחרי כל שינוי ברשימת השירים, רק כשהפלייליסט מחובר ורק אחרי שהשינוי כבר נשמר בשרת
let last = '', t = 0, on = false;
const linked = () => store.list('plist').some(x => x.app === 'spotify' && x.auto), sig = () => store.list('song').map(s => [s.id, s.title, s.artist, s.aid].join('|')).sort().join('\n');
export async function push(tries = 4) {
  if (on) return; on = true; const now = sig(); let again = 0;
  try { const r = await call('sync'); if (r.busy) again = 6000; else { last = now; if (r.more) again = 500; if (r.n) await store.sync(); } } catch (e) { if (e.kind === 'later') again = 30000; else last = now; } finally { on = false; }
  if (again && tries > 0) { clearTimeout(t); t = setTimeout(() => push(tries - 1), again); }
}
export function watch() { if (CONFIG.mode !== 'live') return; store.onChange(() => { if (!store.S.online || store.S.pending || !store.S.lastSync || !linked() || sig() === last) return; clearTimeout(t); t = setTimeout(() => push(), 1500); }); }
