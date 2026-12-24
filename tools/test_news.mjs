// כל חידוש חייב להיות מוסבר על המסך: כותרת, הסבר, שלב קיים במדריך, והדגמה קיימת. מריצים לפני כל העלאה.
// node tools/test_news.mjs [הגרסה הקודמת של js/news.js]: אם קיבלנו אותה, נבדק גם שנוספה רשומה חדשה
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const { NEWS, GUIDE } = await import('../js/news.js'), src = fs.readFileSync(new URL('../js/tour.js', import.meta.url), 'utf8'), show = src.slice(src.indexOf('export const SHOW'), src.indexOf('export const newsBeats')), ids = GUIDE.flatMap(c => c.steps.map(s => s.id)), bad = [];
if (new Set(ids).size !== ids.length) bad.push('מזהה כפול במדריך');
GUIDE.forEach(c => { if (!c.s || !c.w) bad.push(`${c.n}: חסר מה זה או איפה זה`); });
NEWS.forEach((n, i) => { if (i && NEWS[i - 1].v <= n.v) bad.push(`סדר הגרסאות: ${n.v}`); n.items.forEach(x => { if (x.go && !ids.includes(x.go)) bad.push(`${x.t}: אין שלב ${x.go}`); if (x.show && !new RegExp(`^  ${x.show}: async`, 'm').test(show)) bad.push(`${x.t}: אין הדגמה ${x.show}`); }); });
NEWS[0].items.forEach(x => { if (!x.t || !x.d || !x.go) bad.push(`${x.t}: בעדכון האחרון חובה כותרת, הסבר ומסך`); });
if (process.argv[2]) { const old = await import(pathToFileURL(path.resolve(process.argv[2]))); if (NEWS[0].v <= old.NEWS[0].v) bad.push('לא נוספה רשומה לעדכון הזה'); }
console.log(bad.length ? 'נכשל:\n' + bad.join('\n') : `עבר: גרסה ${NEWS[0].v}, ${NEWS[0].items.length} חידושים`); process.exit(bad.length ? 1 : 0);
