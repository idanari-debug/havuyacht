// כל החישובים. בלי גישה למסך, ולכן אפשר לבדוק הכל בלי טלפון. כל סכום הוא מספר שלם של סנטים.
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export const KITTY = 'kitty';
// חלוקה שמסתכמת תמיד בדיוק לסכום. הסנטים העודפים מתחלקים לפי השארית, ובשוויון לפי הגרלה קבועה כדי שלא ייפלו תמיד על אותו אדם
export function split(total, parts, seed = '') {
  const W = parts.reduce((s, p) => s + p.w, 0), out = {}; if (!W) return out;
  const r = parts.map(p => { const x = total * p.w, f = Math.floor(x / W); out[p.id] = f; return { id: p.id, rem: x - f * W, h: hash(seed + p.id) }; });
  let left = total - Object.values(out).reduce((a, b) => a + b, 0);
  r.sort((a, b) => b.rem - a.rem || a.h - b.h || (a.id < b.id ? -1 : 1)); for (let i = 0; left > 0; i++, left--) out[r[i % r.length].id]++;
  return out;
}
export const toEur = (cents, cur, rate) => cur === 'ILS' ? Math.round(cents * 10000 / rate) : cents;   // rate: שקלים לאירו, כפול עשרת אלפים
export const going = members => members.filter(m => !m.out);
// מי משתתף בהוצאה. "כולם" לא נשמר כרשימה, אלא מחושב מהחברים שיש עכשיו: כך מי שהצטרף אחר כך נכנס לבד, גם אחורה
export function who(e, members) {
  if (e.who === 'all') return going(members).filter(m => !(e.not || []).includes(m.id)).map(m => m.id);
  return (e.ids || []).filter(id => members.some(m => m.id === id));
}
export function shares(e, members) {
  if (e.mode === 'amt' && e.who !== 'all') return { ...e.amt };
  const ids = who(e, members); if (!ids.length) return { [e.payer]: e.eur };
  const n = id => (e.mode === 'nights' ? Math.max(0, (members.find(m => m.id === id) || {}).nights ?? 7) : 1);
  let parts = ids.map(id => ({ id, w: n(id) })); if (!parts.some(p => p.w)) parts = parts.map(p => ({ ...p, w: 1 }));
  return split(e.eur, parts, e.id);
}
// מאזן: חיובי = מגיע לו. הקופה היא "משתתפת" לכל דבר, ולכן הסכום הכולל תמיד אפס
export function ledger(exps, pays, members) {
  const net = { [KITTY]: 0 }; members.forEach(m => { net[m.id] = 0; }); const add = (id, x) => { net[id] = (net[id] || 0) + x; };
  exps.forEach(e => { add(e.payer, e.eur); for (const [id, x] of Object.entries(shares(e, members))) add(id, -x); });
  pays.forEach(p => { add(p.from, p.eur); add(p.to, -p.eur); });
  return net;
}
// המספר הקטן ביותר של העברות שסוגר הכל: מחפשים כמה שיותר קבוצות קטנות שמתאפסות בתוך עצמן
export function settle(net) {
  const a = Object.entries(net).filter(([, x]) => x !== 0).sort(([p], [q]) => p < q ? -1 : 1), n = a.length, out = []; if (!n) return out;
  let groups = [a];
  if (n <= 14) {
    const N = 1 << n, sum = new Float64Array(N), best = new Int8Array(N), from = new Int8Array(N).fill(-1);
    for (let m = 1; m < N; m++) { const low = 31 - Math.clz32(m & -m); sum[m] = sum[m & (m - 1)] + a[low][1]; let b = -1; for (let i = 0; i < n; i++) if (m >> i & 1 && best[m ^ 1 << i] > b) { b = best[m ^ 1 << i]; from[m] = i; } best[m] = b + (sum[m] === 0 ? 1 : 0); }
    groups = []; let m = N - 1, g = []; while (m) { if (sum[m] === 0 && g.length) { groups.push(g); g = []; } g.push(a[from[m]]); m ^= 1 << from[m]; } groups.push(g);
  }
  for (const g of groups) {
    const c = g.filter(x => x[1] > 0).map(x => [...x]).sort((p, q) => q[1] - p[1]), d = g.filter(x => x[1] < 0).map(x => [x[0], -x[1]]).sort((p, q) => q[1] - p[1]);
    let i = 0, j = 0; while (i < c.length && j < d.length) { const x = Math.min(c[i][1], d[j][1]); out.push({ from: d[j][0], to: c[i][0], eur: x }); c[i][1] -= x; d[j][1] -= x; if (!c[i][1]) i++; if (!d[j][1]) j++; }
  }
  return out.sort((p, q) => q.eur - p.eur);
}
// כמה החזרים היו בלי הקיזוז: כל זוג אנשים שיש ביניהם חוב פתוח, הוצאה אחרי הוצאה. להשוואה בלבד
export function tangle(exps, pays, members) {
  const d = {}, add = (a, b, x) => { if (a === b || !x) return; const [k, v] = a < b ? [a + '|' + b, x] : [b + '|' + a, -x]; d[k] = (d[k] || 0) + v; };
  exps.forEach(e => { for (const [id, x] of Object.entries(shares(e, members))) add(id, e.payer, x); }); pays.forEach(p => add(p.from, p.to, -p.eur));
  return Object.values(d).filter(x => Math.abs(x) >= 100).length;
}
// מה כדאי לאדם אחד לעשות עכשיו. מי שחייב לשלושה אנשים ומעלה מעביר פעם אחת לקופה, והשאר מקבלים זיכוי
export function advice(net, me) {
  const t = settle(net), n = {}; t.forEach(x => { n[x.from] = (n[x.from] || 0) + 1; }); const kit = id => id !== KITTY && n[id] >= 3, mine = t.filter(x => x.from === me), got = t.filter(x => x.to === me);
  // פחות משקל לא שווה העברה. זה נשאר במאזן ומתקזז בהוצאה הבאה
  const big = l => l.filter(x => x.eur >= 100);
  return { pay: kit(me) ? [{ from: me, to: KITTY, eur: mine.reduce((a, x) => a + x.eur, 0) }] : big(mine), instead: kit(me) ? mine.length : 0, get: big(got.filter(x => !kit(x.from))), via: got.filter(x => kit(x.from)).reduce((a, x) => a + x.eur, 0) };
}
// מה השתנה לכל אחד בגלל שאדם מסוים הצטרף
export function joinEffect(id, exps, pays, members) {
  const a = ledger(exps, pays, members), b = ledger(exps, pays, members.map(m => m.id === id ? { ...m, out: true } : m)), o = {}; for (const k in a) if (a[k] !== b[k]) o[k] = a[k] - b[k]; return o;
}
export const kittyCash = (exps, pays) => pays.reduce((s, p) => s + (p.to === KITTY ? p.eur : p.from === KITTY ? -p.eur : 0), 0) - exps.reduce((s, e) => s + (e.payer === KITTY ? e.eur : 0), 0);
export const daysTo = (iso, now = new Date()) => { const d = new Date(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(now)); return Math.round((new Date(iso) - d) / 864e5); };
export function link(u) {   // מזהה סרטון מתוך קישור
  let m; try { u = new URL(String(u).trim().match(/https?:\/\/\S+/)[0]); } catch (e) { return null; } const h = u.hostname.replace(/^(www|m)\./, '');
  if (/(^|\.)tiktok\.com$/.test(h)) { m = u.pathname.match(/video\/(\d+)/); return { src: 'tiktok', id: m ? m[1] : null, url: u.origin + u.pathname }; }
  if (h === 'instagram.com' && /^\/share\//.test(u.pathname)) return { src: 'instagram', id: null, url: u.href }; if (h === 'instagram.com') { m = u.pathname.match(/\/(reels?|p|tv)\/([\w-]+)/); return m ? { src: 'instagram', id: m[2], url: `https://www.instagram.com/${m[1] === 'p' ? 'p' : 'reel'}/${m[2]}/` } : null; }
  if (h === 'youtube.com' || h === 'youtu.be') { m = u.href.match(/(?:shorts\/|v=|youtu\.be\/)([\w-]{11})/); return m ? { src: 'youtube', id: m[1], url: 'https://youtu.be/' + m[1] } : null; }
  return null;
}
