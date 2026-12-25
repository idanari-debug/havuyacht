// כל רשומה שמגיעה, מהשרת או מגיבוי, עוברת כאן לפני שהיא נכנסת לזיכרון. השרת בודק מי כתב, וכאן בודקים מה כתוב:
// ערך שלא מתאים לשדה יורד, כדי שרשומה פגומה או זדונית לא תשבש את המסך של כולם. שדה חדש שאינו טקסט? להוסיף כאן.
import { LOOK } from './people.js';
const NUM = ['cents', 'eur', 'ils', 'rate', 'need', 'per', 'nights', 'size', 'out'], LIST = ['opts', 'fields', 'ids', 'not', 'ppl', 'picks'], OBJ = ['raw', 'amt', 'look'], TEXT = ['title', 'note', 'artist', 't', 'due', 'at'], WEB = ['url', 'thumb', 'preview', 'apple'], WORD = ['src', 'cat', 'cur', 'mode', 'who', 'st', 'app'];
const plain = v => v && typeof v === 'object' && !Array.isArray(v);
export function clean(x) {
  const d = plain(x) ? { ...x } : {}, drop = (l, ok) => { for (const k of l) if (d[k] != null && !ok(d[k])) delete d[k]; };
  delete d.id; delete d.deleted_at;   // המזהה נקבע רק לפי הרשומה עצמה
  for (const k of NUM) if (typeof d[k] === 'string') { const n = +d[k]; if (d[k].trim() && isFinite(n)) d[k] = n; else delete d[k]; }
  drop(NUM, v => typeof v === 'number' && isFinite(v)); drop(LIST, Array.isArray); drop(OBJ, plain); drop(TEXT, v => typeof v === 'string' || typeof v === 'number');
  drop(WEB, v => typeof v === 'string' && /^https?:\/\//i.test(v)); drop(['art'], v => typeof v === 'number' || typeof v === 'string' && (v === '' || /^https:\/\//i.test(v) || /^\w{1,30}$/.test(v)));
  drop(WORD, v => typeof v === 'string' && /^[\w-]{1,20}$/.test(v)); drop(['mime'], v => typeof v === 'string' && /^(image|video)\/[\w.+-]{1,60}$/.test(v)); drop(['vid'], v => typeof v === 'string' && /^[\w:-]{1,80}$/.test(v));
  // דמות: רק ערכים שקיימים בבחירה. חסר משהו שהציור צריך? יורדת כולה, ומוצגת הדמות האוטומטית
  if (d.look) { const l = Object.fromEntries(Object.entries(d.look).filter(([k, v]) => LOOK[k] ? LOOK[k][v] != null : Number.isInteger(v))); if (!LOOK.skin[l.skin] || !LOOK.hair[l.hair] || !LOOK.suit[l.suit] || l.g > 1 || l.cut == null) delete d.look; else d.look = l; }
  if (d.type === 'say' || d.type === 'line') d.t = String(d.t ?? '');
  if (d.type === 'poll') { d.opts = (d.opts || []).map(String); d.anon = d.anon === true; if (d.ppl) d.ppl = d.ppl.map(String); d.multi = d.multi === true; if (typeof d.open !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(d.open) || isNaN(new Date(d.open))) delete d.open; }
  if (d.type === 'vote' && d.picks) { d.picks = [...new Set(d.picks.filter(Number.isInteger))]; if (!d.picks.length) delete d.picks; } if (d.type === 'ask') d.fields = (d.fields || []).map(String);
  if (d.type === 'reel' && !['tiktok', 'instagram', 'youtube', 'file'].includes(d.src)) d.src = 'file';
  return d;
}
