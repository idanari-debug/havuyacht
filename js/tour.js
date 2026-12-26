// הסיור. האפליקציה האמיתית, בגודל מלא, על נתוני דוגמה: נגיעה מסומנת פותחת את המסך האמיתי, ממלאת את הטופס האמיתי, והתוצאה מופיעה במקום האמיתי.
// הכלל (דנדול, 24.12.2026): מי שמגיע לא מכיר כלום. קודם מה זה ובשביל מה, אחר כך איפה זה ואיך מגיעים, ורק אז איך משתמשים. לא מתחילים מהאמצע.
//   k: פרק · tab, set: המסך שבו השלב מתחיל · at: על מה מצביעים · sheet: חלון שפתוח בתחילת השלב, ו־fill ממלא אותו
//   run: מה קורה לבד. t.tap נגיעה, t.type הקלדה, t.lit סימון, t.wait המתנה · then: מה נשאר בנתוני הדוגמה לשלבים הבאים
import { play, calm, T } from './motion.js';
import { $, icon, ltr, sheetOpen, dropSheet } from './ui.js';
import { seed } from './sample.js';

const PLACES = [['home', 'בית', 'מה קורה עכשיו ומה צריך אותך'], ['money', 'כסף', 'מי שילם ומי מחזיר למי'], ['lists', 'רשימות', 'מה להביא, לסגור ולקנות'], ['music', 'פלייליסט', 'השירים של ההפלגה'], ['feed', 'הפיד', 'סרטונים שנותנים רעיונות']];
const NAME = { home: 'בית', tools: 'בית', album: 'בית', money: 'כסף', lists: 'רשימות', music: 'פלייליסט', feed: 'הפיד', sys: 'הגדרות' }, IC = { tools: 'home', album: 'home', sys: 'set' };
const visit = (k, at) => async t => { await t.wait(2100); await t.tap(`.tabs [data-k=${k}]`); await t.lit(at); };
const bill = p => { const f = $('form', p); if (f.s.value === '900') return; const c = p.querySelector('.cur [data-v=ILS]'); if (c) c.click(); f.s.value = '900'; f.t.value = 'דלק'; for (const i of [f.s, f.t]) i.dispatchEvent(new Event('input', { bubbles: true })); };

export const BEATS = [
  { k: 'start', tab: 'home', at: '', h: 'מה זו האפליקציה הזאת?', d: 'ביוני מפליגים ביחד ליוון, כל החבורה על יאכטה אחת. כאן נמצא כל מה שצריך לסדר לקראת הטיול ובזמן הטיול: הכסף, הציוד, המוזיקה וההחלטות. מה שאחד מוסיף, כולם רואים.', next: 'להראות לי' },
  { k: 'start', tab: 'home', at: '.tabs', h: 'יש בה חמישה מקומות', d: 'התפריט הזה תמיד למטה, ועוברים ממנו לכל מקום.', map: 1, run: async t => { await t.wait(900); for (const [k] of PLACES) { t.row(k); await t.lit(`.tabs [data-k=${k}]`); await t.wait(950); } t.row(''); await t.lit('.tabs'); } },

  { k: 'home', tab: 'home', at: '#hero', h: 'זה מסך הבית', d: 'הוא נפתח ראשון. זו היאכטה שלנו, וכל דמות עליה היא מישהו מהחבורה. לידה כתוב כמה ימים נשארו להפלגה.' },
  { k: 'home', tab: 'home', at: '#hero', h: 'נוגעים בדמות', d: 'נפתח כרטיס, ורואים מה באחריות האדם הזה ומה נוסף ממנו. בדמות שלך משנים את השם ואת המראה.', run: async t => { await t.wait(1700); await t.tap('.prs[data-k="m3"]'); await t.wait(500); await t.lit('.panel'); } },
  { k: 'home', tab: 'home', at: '#hero', h: 'הדמויות מדברות', d: 'כשמישהו מוסיף או לוקח משהו, לידו צף ציור קטן שנפתח למשפט. זה רק כדי להרגיש מה קורה. כל מה שצריך אותך נמצא ברשימה שמתחת, תמיד.', run: async t => { await t.wait(900); document.dispatchEvent(new Event('voice')); } },
  { k: 'home', tab: 'home', at: '#now', h: 'מה מחכה לך', d: 'מתחת ליאכטה יש רשימה של דברים שצריכים אותך. כאן למשל: הצבעה בלי תשובה ממך, וציוד שעוד אף אחד לא מביא. נוגעים בשורה, והמסך שלה נפתח.' },
  { k: 'home', tab: 'home', at: '.hb', h: 'מי על ההגה?', d: 'מי שעוזר, מוסיף ומצביע צובר נקודות. כל מוצאי שבת המוביל עולה על ההגה, עם כובע זהב. כאן רואים מי שם עכשיו ומה המקום שלך. נגיעה פותחת את הטבלה.' },
  { k: 'tools', tab: 'home', at: '.quad', h: 'הצבעות', d: 'ככה מחליטים ביחד, למשל איפה עוגנים בלילה. הכפתור נמצא במסך הבית, מתחת לרשימה.', run: async t => { await t.wait(2300); await t.tap('.quad [data-k=polls]'); await t.lit('.pcard'); } },
  { k: 'tools', tab: 'polls', at: '.pcard', h: 'בוחרים תשובה', d: 'נוגעים במה שמעדיפים. הפרצופים מראים מי בחר מה, ואפשר לשנות. ההצבעה נסגרת לבד כשהזמן נגמר, והתוצאה מוכרזת על היאכטה. בכפתור שלמטה פותחים שאלה חדשה.', run: async t => { await t.wait(1500); await t.tap('.opt'); await t.wait(700); await t.lit('.pcard'); }, then: w => w.vote() },

  { k: 'album', tab: 'home', at: '.quad [data-k=album]', h: 'האלבום', d: 'התמונות והסרטונים של כולם מהטיול, במקום אחד. במקום לשלוח אחד לשני ולחפש אחר כך. הכפתור נמצא במסך הבית, ליד ההצבעות.', run: async t => { await t.wait(2300); await t.tap('.quad [data-k=album]'); await t.lit('.scene'); } },
  { k: 'album', tab: 'album', at: '.dock .btn', h: 'מעלים הרבה יחד', d: 'נוגעים כאן, ובוחרים מהגלריה כמה תמונות וסרטונים שרוצים בבת אחת. הם מסתדרים לבד לפי היום שבו צולמו, ובינתיים אפשר לעבור למסך אחר. סגרת את האפליקציה? זה ימשיך בפעם הבאה שנכנסים.' },
  { k: 'album', tab: 'album', at: '.wall', h: 'צופים ומגיבים', d: 'נגיעה פותחת תמונה או סרטון, והחלקה לצד עוברת לבא. מתחת מגיבים, באימוג׳י או במילים.', run: async t => { await t.wait(1900); await t.tap('.wall button'); await t.wait(500); await t.lit('.strip'); } },
  { k: 'album', tab: 'album', at: '.albt', h: 'בוחרים כמה יחד', d: 'נוגעים ב"בחירה", ומסמנים תמונות או יום שלם. למטה מופיע מה אפשר לעשות: להוריד לטלפון, ומה שהעלית גם להעביר ליום אחר או למחוק.', run: async t => { await t.wait(1900); await t.tap('[data-a=albPick]'); await t.wait(400); await t.tap('[data-a=albDay]'); await t.wait(500); await t.lit('.dock'); } },

  { k: 'money', tab: 'polls', tab1: 'home', at: '.tabs [data-k=money]', h: 'כסף', d: 'בטיול כל פעם מישהו אחר משלם. כאן רושמים מי שילם ועל מה, והאפליקציה מחשבת לבד מי מחזיר למי.', run: visit('money', '.scene') },
  { k: 'money', tab: 'money', at: '.dock .btn', h: 'שילמת על משהו?', d: 'נוגעים ב"הוצאה חדשה", וכותבים כמה ועל מה. למשל: 900 שקלים על דלק.', run: async t => { await t.wait(1500); await t.tap('.dock .btn'); await t.wait(450); await t.lit('.stg'); await t.tap('.cur [data-v=ILS]'); await t.type('[name=s]', '900'); await t.type('.ttlin', 'דלק'); await t.lit('.stg'); }, leaves: 'exp' },
  { k: 'money', tab: 'money', sheet: 'exp', fill: bill, at: '.sect:has([data-n=i])', h: 'על מי זה מתחלק', d: 'על כולם, או רק על מי שהיה שם. 900 שקלים על תשעה אנשים הם 100 לכל אחד. האפליקציה מחלקת לבד.', leaves: 'exp' },
  { k: 'money', tab: 'money', sheet: 'exp', fill: bill, at: '[data-cta]', h: 'המספר שלך', d: 'אחרי כל הוצאה המספר הגדול מתעדכן. כאן מגיע לך 800, כי שילמת 900 ורק 100 מזה עליך. כשמישהו אחר משלם, הוא יורד.', run: async t => { await t.wait(700); await t.tap('[data-cta]'); await t.wait(500); await t.lit('#bal'); }, then: w => w.bill() },
  { k: 'money', tab: 'money', at: '.sheetish>.rows', h: 'הכל מתקזז לבד', d: 'בינתיים שילמו עוד שניים: מסעדה וסופר. במקום שכולם יחזירו לכולם, האפליקציה מקזזת הכל יחד ומשאירה כמה שפחות העברות. לא צריך להחזיר אחרי כל הוצאה: סוגרים בסוף, או מתי שנוח.', run: async t => { await t.wait(2400); t.more(); await t.wait(500); await t.lit('.smart'); }, then: w => w.more() },
  { k: 'money', tab: 'money', at: '.sheetish>.rows .it', h: 'סוגרים חשבון', d: 'הכסף עצמו עובר מחוץ לאפליקציה, כמו תמיד. כאן רק מסמנים: מי שהחזיר נוגע ב"העברתי", ומי שקיבל נוגע ב"קיבלתי". סומן בטעות? פותחים את ההעברה ומבטלים.' },
  { k: 'money', tab: 'money', at: '[data-a=kitty]', h: 'קופה משותפת', d: 'כסף שכולם שמים מראש לדלק, לעגינה ולסופר. כאן רושמים כמה נכנס וכמה יצא.' },

  { k: 'lists', tab: 'money', tab1: 'home', at: '.tabs [data-k=lists]', h: 'רשימות', d: 'כל מה שצריך להביא, לסגור ולקנות לפני ההפלגה. הרשימה משותפת, ולכן שום דבר לא נשכח ולא מגיע פעמיים.', run: visit('lists', '.scene') },
  { k: 'lists', tab: 'lists', set: { lists: 'gear' }, at: '#seg', h: 'יש שלוש רשימות', d: 'ציוד שמביאים, משימות שסוגרים וקניות לסופר. עוברים ביניהן כאן.' },
  { k: 'lists', tab: 'lists', set: { lists: 'gear' }, at: '.hotg', h: 'לקחת משהו על עצמך', d: 'פותחן היין עוד חסר. נוגעים ב"אני אביא", וכולם רואים שיש מי שמביא. אחרי שארזנו מסמנים "ארזתי".', run: async t => { await t.wait(2000); await t.tap('.hotg [data-a=claim]'); await t.wait(1300); await t.lit('.grps .grp'); }, then: w => w.claim() },
  { k: 'lists', tab: 'lists', set: { lists: 'gear' }, at: '.dock .btn', h: 'חסר משהו ברשימה?', d: 'מוסיפים אותו כאן. אפשר גם לבקש אותו ממישהו מסוים, והבקשה מופיעה אצל אותו אדם במסך הבית.' },
  { k: 'lists', tab: 'lists', set: { lists: 'gear' }, at: '#seg', h: 'סופר בלי לחשב', d: 'כותבים כמה צריך לאדם, והכמות לכל החבורה מחושבת לבד. בחנות מסמנים "לקחתי", וכולם רואים מה כבר בעגלה.', run: async t => { await t.wait(900); await t.tap('#seg [data-k="lists|shop"]'); await t.wait(200); await t.lit('.grps .rows'); } },

  { k: 'music', tab: 'lists', tab1: 'home', at: '.tabs [data-k=music]', h: 'פלייליסט', d: 'השירים של ההפלגה. כל אחד מוסיף מה שכיף לשמוע על הסיפון, והכל נכנס לרשימה אחת.', run: visit('music', '.scene') },
  { k: 'music', tab: 'music', at: '.dock .btn', h: 'מוסיפים שיר', d: 'נוגעים ב"להוסיף שיר", כותבים את השם ובוחרים אותו מהתוצאות.', run: async t => { await t.wait(1700); await t.tap('.dock .btn'); await t.wait(450); await t.lit('.stg'); } },
  { k: 'music', tab: 'music', at: '.songs li', h: 'שומעים ומגיבים', d: 'נגיעה בעטיפה משמיעה קטע מהשיר. מתחתיו מגיבים, וככה יודעים אילו שירים כולם אוהבים.', run: async t => { await t.wait(1900); await t.tap('.songs li .rx button:nth-child(2)'); await t.wait(500); await t.lit('.songs li'); } },
  { k: 'music', tab: 'music', at: '.sheetish>.two', h: 'גם בספוטיפיי ובאפל מיוזיק', d: 'השירים שכולם מוסיפים כאן נכנסים אוטומטית גם לפלייליסט המשותף בספוטיפיי וגם לזה שבאפל מיוזיק. נוגעים בכפתור, הפלייליסט נפתח, ומאזינים משם.' },

  { k: 'feed', tab: 'music', tab1: 'home', at: '.tabs [data-k=feed]', h: 'הפיד', d: 'ראית בטיקטוק או באינסטגרם מקום יפה, מסעדה או רעיון לצילום ביוון? שומרים את הסרטון כאן, וכולם רואים.', run: visit('feed', '.fgrid') },
  { k: 'feed', tab: 'feed', set: { fv: 'grid', feed: 'all' }, at: '#paste', h: 'מוסיפים סרטון', d: 'בטיקטוק או באינסטגרם נוגעים בשיתוף ובהעתקת קישור. חוזרים לכאן, נוגעים ב"להוסיף" ומדביקים.', run: async t => { await t.wait(2100); await t.tap('#paste'); await t.wait(450); await t.lit('.linkb'); } },
  { k: 'feed', tab: 'feed', set: { fv: 'grid', feed: 'all' }, at: '.fgrid', h: 'שתי דרכים לצפות', d: 'בקוביות רואים את כל הסרטונים יחד. הכפתור שלמעלה עובר למסך מלא, ושם גוללים מסרטון לסרטון. אותו כפתור מחזיר לקוביות.', run: async t => { await t.wait(2400); await t.tap('.ftop [data-a=full0]'); await t.lit('.view'); await t.wait(700); await t.swipe(); await t.wait(500); await t.swipe(); await t.wait(700); await t.tap('.ftop [data-a=grid]'); await t.lit('.fgrid'); } },
  { k: 'feed', tab: 'feed', set: { fv: 'grid', feed: 'all' }, at: '.fgrid>*', h: 'צופים ומצטרפים', d: 'נגיעה בסרטון פותחת אותו. בצד מגיבים, ומסמנים "אני בפנים" על רעיון שרוצים לעשות ביחד.', run: async t => { await t.wait(1700); await t.tap('.fgrid>button'); await t.wait(400); await t.lit('.side'); } },

  { k: 'sys', tab: 'home', at: '#gear', h: 'הגדרות', d: 'הכפתור שבפינת מסך הבית. כאן מפעילים התראות, משנים את הדמות, ומכבים צלילים.', run: async t => { await t.wait(1900); await t.tap('#gear'); await t.lit('.mecard'); } },
  { k: 'sys', tab: 'sys', at: '[data-k=guide]', h: 'ואם משהו לא ברור', d: 'המדריך מחכה כאן, עם הסבר על כל מסך. כמעט בכל מסך יש גם סימן שאלה בפינה למעלה, שפותח את ההסבר שלו.' },
  { k: 'end', tab: 'home', at: '', h: 'זהו, הכרנו', d: 'מה שהופיע עד עכשיו היה דוגמה. עכשיו נפתחת האפליקציה האמיתית, עם מה שהחבורה הוסיפה.', next: 'להיכנס לאפליקציה' }
];

// מה שקורה לבד בשלב של "מה חדש". בעדכון חדש מוסיפים כאן הדגמה, ומפנים אליה מ־NEWS בשדה show
export const SHOW = {
  crown: async t => { document.dispatchEvent(new Event('crown')); await t.lit('#hero'); await t.wait(12500); await t.lit('.hb'); await t.wait(700); await t.tap('.hb'); await t.wait(500); await t.lit('.panel'); },
  rite: async t => { await t.wait(700); document.dispatchEvent(new Event('rite')); },
  mins: async t => { await t.wait(1900); await t.tap('.dock .btn'); await t.wait(500); await t.lit('.setr:has([data-n=mn])'); await t.wait(700); { const r = document.querySelector('[name=mr]'); for (let v = r ? +r.value : 0; r && v >= 2; v--) { r.value = v; r.dispatchEvent(new Event('input')); await t.wait(70); } } await t.lit('.setr:has([data-n=mn])'); },
  more: async t => { await t.wait(1900); await t.tap('.it:has(.hasm) .pc'); await t.wait(900); await t.lit('.moreview'); await t.wait(500); await t.lit('.moreview'); },
  ppl: async t => { await t.wait(1700); await t.tap('.dock .btn'); await t.wait(500); await t.lit('.sect:has([data-n=kd])'); await t.wait(900); await t.tap('[data-n=kd] [data-v=ppl]'); await t.wait(600); await t.lit('.sect:has([data-n=pp])'); },
  line: async t => { await t.wait(900); document.dispatchEvent(new Event('line')); },
  jump: async t => { await t.wait(900); document.dispatchEvent(new Event('voice')); await t.wait(1500); await t.lit('.bub'); await t.wait(1100); await t.tap('.bub'); },
  voice: async t => { await t.wait(900); document.dispatchEvent(new Event('voice')); },
  anon: async t => { await t.wait(1700); await t.tap('.dock .btn'); await t.wait(450); await t.lit('.sect:has([data-n=an])'); await t.wait(900); await t.tap('[data-n=an] [data-v=anon]'); await t.lit('.sect:has([data-n=an])'); },
  undo: async t => { await t.wait(1900); await t.tap('.sheetish .pc'); await t.wait(500); await t.lit('[data-x=del]'); await t.wait(1300); await t.tap('[data-x=del]'); await t.wait(1500); await t.lit('#bal'); },
  album: async t => { await t.wait(1900); await t.tap('.wall button'); await t.wait(500); await t.lit('.strip'); },
  pick: async t => { await t.wait(1700); await t.tap('[data-a=albPick]'); await t.wait(400); await t.tap('[data-a=albDay]'); await t.wait(500); await t.lit('.dock'); },
  ours: async t => { await t.wait(1700); await t.tap('#paste'); await t.wait(500); await t.lit('#gal'); },
  help: async t => { await t.wait(1900); await t.tap('.hlp'); await t.wait(500); await t.lit('.gw'); },
  guide: async t => { await t.wait(1700); await t.tap('[data-k=guide]'); await t.wait(300); await t.lit('.again'); }
};
// "מה חדש": אותו סיור, רק על מה שהשתנה. כרטיס פתיחה עם הכותרות, ואז כל חידוש על המסך שלו
export const newsBeats = items => [{ k: 'news', tab: 'home', at: '', full: 1, h: items.length === 1 ? 'יש משהו חדש' : `${items.length} דברים חדשים`, d: 'נוספו מאז הביקור האחרון שלך. זה לוקח בערך דקה.', list: items.map(x => x.t), next: 'להראות לי' }, ...items.map(x => ({ tab: 'home', at: '', ...x.step, k: x.step ? x.step.k : 'news', h: x.t, d: x.d, run: SHOW[x.show], full: 1, fresh: 1 }))];

// app: מה שהאפליקציה מאפשרת לסיור (js/app.js). only: פרק אחד, או שלבים מהמדריך
export const tour = (app, only) => new Promise(over => {
  const part = !!only, l = Array.isArray(only) ? only : only ? BEATS.filter(b => b.k === only).map((b, i) => i ? b : { ...b, tab: b.tab1 || b.tab }) : BEATS;
  let now = null, i = 0, tok = 0, held = '', gone = false; const me = app.me(), box = document.createElement('div');
  // הנתונים בתחילת כל שלב נבנים מההתחלה, ולכן אפשר לדלג, לחזור ולעצור באמצע בלי להסתבך
  const world = b => {
    const w = seed(me.look), id = t => [...w.docs.values()].find(d => d.data.title === t).id;
    w.vote = () => w.add(0, 'vote', { of: id('איפה עוגנים בלילה הראשון?'), opt: 0 }, .02); w.claim = () => w.add(0, 'claim', { of: id('פותחן יין'), st: 'doing' }, .02);
    w.bill = () => w.add(0, 'exp', { title: 'דלק', cents: 90000, cur: 'ILS', rate: 39000, eur: 23077, payer: 'm0', who: 'all', ids: [], not: [], mode: 'eq' }, .02);
    w.more = () => { const x = { cents: 90000, cur: 'ILS', rate: 39000, eur: 23077, who: 'all', ids: [], not: [], mode: 'eq' }; w.add(1, 'exp', { title: 'מסעדה', payer: 'm1', ...x }, .01); w.add(2, 'exp', { title: 'סופר', payer: 'm2', ...x }, .01); }; now = w;
    if (b.full) { w.bill(); w.more(); w.add(0, 'pay', { from: 'm3', to: 'm0', ils: 30000, rate: 39000, eur: 7692 }, .005); } for (const x of BEATS) { if (x === b || x.h === b.h && x.k === b.k) break; if (!b.full && x.then) x.then(w); } return w.docs;
  };
  const H = () => innerHeight, find = q => q === '@me' ? app.root.querySelector('.prs[data-k="m0"]') : (sheetOpen() && $('#sheet').querySelector(q)) || app.root.querySelector(q);
  box.id = 'tour'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.innerHTML = '<i class="lit"></i><u class="dot" aria-hidden="true"></u><div class="tc"></div>'; const lit = $('.lit', box), dot = $('.dot', box), card = $('.tc', box);

  const STOP = {}, alive = my => { if (my !== tok || gone) throw STOP; }, sleep = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); r(); }); });
  const still = async (el, my) => { let a = '', n = 0; for (let j = 0; j < 90 && n < 3; j++) { await frame(); alive(my); const r = el.getBoundingClientRect(), b = [r.top, r.left, r.width, r.height].map(Math.round).join(); n = b === a ? n + 1 : 0; a = b; } };
  // הכרטיס יושב מעל התפריט, או למעלה כשמה שמסבירים נמצא למטה. התפריט נשאר גלוי, כדי שתמיד יהיה ברור איפה נמצאים
  const seat = side => { const n = app.root.querySelector('.tabs'), foot = n && !sheetOpen() ? n.offsetHeight + 12 : 14, y = side === 'top' ? 0 : side === 'mid' ? (H() - card.offsetHeight) / 2 : H() - foot - card.offsetHeight; card.dataset.side = side; card.style.setProperty('--y', (side === 'top' ? `calc(env(safe-area-inset-top) + 10px)` : Math.round(y) + 'px')); document.documentElement.style.setProperty('--tc', card.offsetHeight + 22 + 'px'); };
  const roll = (el, side) => { // מביאים את מה שמסבירים לאזור שהכרטיס לא מכסה
    if (el.matches('.view') || el.closest('.dock,.hero,.tabs,.ftop,.stg,.cfoot,.reels')) return; let s = el.parentElement; while (s && s !== document.body && !(s.scrollHeight > s.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement; if (!s || s === document.body) return;
    const r = el.getBoundingClientRect(), c = card.getBoundingClientRect(), sr = s.getBoundingClientRect(), a = side === 'top' ? Math.max(sr.top, c.bottom) : sr.top, z = side === 'top' ? sr.bottom : Math.min(sr.bottom, c.top), room = z - a, want = r.height > room - 24 ? a + 14 : a + (room - r.height) / 2; if (r.top >= a + 8 && r.bottom <= z - 8) return; s.scrollTop += r.top - want;
  };
  const side = el => sheetOpen() || el.closest('.dock,.side,.info') ? 'top' : 'low';
  const show = (el, my) => {
    const r = el.getBoundingClientRect(), c = card.getBoundingClientRect(), up = card.dataset.side === 'top';
    const g = el.closest('.panel') === el || el.matches('.scene') ? 0 : 7, under = up || r.top > c.top + 40, t = Math.max(under ? c.bottom + 4 : 6, r.top - g), z = Math.min(under ? H() : c.top - 10, el.matches('.scene') ? r.bottom - 26 : r.bottom + g), x = Math.max(4, r.left - g), w = Math.min(innerWidth - 4, r.right + g) - x;
    Object.assign(lit.style, { top: t + 'px', left: x + 'px', width: w + 'px', height: Math.max(44, z - t) + 'px', borderRadius: Math.min(26, 7 + (parseFloat(getComputedStyle(el).borderTopLeftRadius) || 12)) + 'px' }); lit.classList.remove('off');
  };
  const point = async (q, b, my, first) => {
    let el = q && find(q); for (let j = 0; q && !el && j < 12; j++) { await sleep(50); alive(my); el = find(q); }
    if (!el) { lit.classList.add('off'); lit.removeAttribute('style'); seat(q ? 'low' : 'mid'); return; }
    const s = side(el); if (first || s !== card.dataset.side) { seat(s); await still(card, my); } await still(el, my); roll(el, card.dataset.side); await still(el, my); show(el, my);
  };
  const tools = (b, my) => ({
    wait: async ms => { await sleep(ms); alive(my); }, lit: q => point(q, b, my), row: k => box.querySelectorAll('.tmap li').forEach(x => x.classList.toggle('on', x.dataset.k === k)),
    async tap(q) {
      const el = find(q); if (!el) return; if (side(el) !== card.dataset.side) { seat(side(el)); await still(card, my); } roll(el, card.dataset.side); await still(el, my); show(el.closest('.prs') ? $('#hero') : el, my); const r = (el.closest('.prs') ? el.querySelector('.fg') || el : el).getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      dot.style.transform = `translate(${x}px,${y}px)`; dot.classList.add('on'); play(dot, [{ opacity: 0, transform: `translate(${x - 46}px,${y + 70}px) scale(1.5)` }, { opacity: 1, transform: `translate(${x}px,${y}px)` }], { ms: 620 }); await sleep(calm() ? 200 : 760); alive(my);
      dot.classList.add('hit'); if (el.click) el.click(); else el.dispatchEvent(new MouseEvent('click', { bubbles: true })); await sleep(330); dot.classList.remove('on', 'hit'); alive(my);
    },
    more() { now.more(); app.draw(); },
    // החלקה למעלה, כמו באצבע
    async swipe() { const v = $('.view'), x = innerWidth / 2, y = card.getBoundingClientRect().top - 60; dot.style.transform = `translate(${x}px,${y - 170}px)`; dot.classList.add('on'); play(dot, [{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${x}px,${y - 170}px)` }], { ms: 520, ease: 'io' }); await sleep(120); alive(my); v.scrollTo({ top: v.scrollTop + v.clientHeight, behavior: calm() ? 'auto' : 'smooth' }); await sleep(520); dot.classList.remove('on'); await sleep(250); alive(my); },
    async type(q, text) { const e = find(q); if (!e) return; for (let n = 1; n <= text.length; n++) { e.value = text.slice(0, n); e.dispatchEvent(new Event('input', { bubbles: true })); await sleep(110); alive(my); } }
  });
  const draw = b => {
    const n = PLACES.findIndex(p => p[0] === (/^(tools|album)$/.test(b.k) ? 'home' : b.k)), last = i === l.length - 1, jump = !part && !/start|end/.test(b.k), nx = jump ? l.findIndex((x, j) => j > i && NAME[x.k] !== NAME[b.k]) : -1, same = l.filter(x => NAME[x.k] === NAME[b.k]), at = same.indexOf(b);
    const where = /start|end|news/.test(b.k) ? '' : `${app.ic(IC[b.k] || b.k)}<b>${NAME[b.k]}</b>${n > -1 && !part ? `<span>מקום ${ltr(n + 1)} מתוך ${ltr(PLACES.length)}</span>` : ''}`;
    card.innerHTML = `<div class="thd">${where || `<b>${b.k === 'news' ? 'מה חדש' : 'סיור'}</b>`}<em class="${b.fresh ? 'fresh' : ''}">${b.fresh ? 'חדש' : 'דוגמה'}</em><button class="ib" data-s aria-label="לסגור את הסיור">${icon('x')}</button></div>
    <h2 tabindex="-1">${b.h}</h2><p>${b.d}</p>${b.map ? `<ul class="tmap">${PLACES.map(([k, a, c]) => `<li data-k="${k}">${app.ic(k)}<b>${a}</b><span>${c}</span></li>`).join('')}</ul>` : ''}${b.list ? `<ul class="tnew">${b.list.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
    <div class="tbt">${i ? `<button class="ib" data-p aria-label="הקודם">${icon('back')}</button>` : ''}<button class="btn pri" data-n>${b.next || (last ? 'הבנתי' : 'הבא')}</button></div>
    ${b.k === 'start' && !part ? '<button class="tskip" data-s>דילוג על הסיור</button>' : b.list ? '<button class="tskip" data-s>אחר כך</button>' : b.fresh ? `<div class="tprog"><i aria-hidden="true">${l.filter(x => x.fresh).map((_, j) => `<s class="${j < i + (l[0].fresh ? 1 : 0) ? 'on' : ''}"></s>`).join('')}</i></div>` : ''}
    ${jump ? `<div class="tprog"><i aria-hidden="true">${same.map((_, j) => `<s class="${j <= at ? 'on' : ''}"></s>`).join('')}</i>${nx > -1 && at < same.length - 1 ? `<button data-j="${nx}">לדלג אל ${b.k === 'sys' ? 'הסוף' : NAME[l[nx].k] || 'הסוף'}</button>` : ''}</div>` : ''}`;
    $('h2', card).focus({ preventScroll: true });
  };
  const enter = async n => {
    const my = ++tok, b = l[i = n]; dot.classList.remove('on', 'hit');
    const keep = b.sheet && b.sheet === held && sheetOpen(); held = ''; if (!keep) { dropSheet(); app.load(world(b)); }
    app.view(b.tab, b.set); if (b.sheet) { if (!keep) app.open(b.sheet); b.fill($('.panel', $('#sheet'))); } draw(b); if (n && !calm()) play(card, [{ opacity: .35 }, { opacity: 1 }], { ms: T.small });
    const t = tools(b, my); try { await point(b.at, b, my, true); held = b.leaves && b.sheet ? b.leaves : ''; if (b.run) await b.run(t); held = b.leaves || ''; } catch (e) { if (e !== STOP) console.error(e); }
  };
  const end = async () => { if (gone) return; gone = true; tok++; window.removeEventListener('resize', fix); document.documentElement.classList.remove('in-tour'); dropSheet(); await app.end(part); box.remove(); over(); };
  const fix = () => { if (!gone) enter(i); };
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if ('s' in b.dataset) return end(); if ('p' in b.dataset) return enter(i - 1); if (b.dataset.j) return enter(+b.dataset.j); if (i === l.length - 1) return end(); enter(i + 1); });
  document.documentElement.classList.add('in-tour'); app.begin(); app.load(world(l[0])); document.body.append(box); window.addEventListener('resize', fix); enter(0);
});
export { crew } from './sample.js';
