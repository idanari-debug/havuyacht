// נתוני הדוגמה של הסיור. האפליקציה האמיתית מציגה אותם, וכל נגיעה בזמן הסיור משנה רק את העותק הזה. שום דבר לא נשמר ולא נשלח.
const NAMES = ['', 'תומר', 'נועה', 'גיא', 'מאיה', 'רוני', 'איתי', 'ליאור', 'שירה'];
export const crew = name => NAMES.map((n, i) => ({ id: 'm' + i, name: i ? n : name, on: i % 3 !== 2 }));
export function seed(look) {
  const docs = new Map(), now = Date.now(); let n = 0;
  const add = (by, type, b, ago = 1) => { const id = '00000000-0000-4000-9000-' + String(++n).padStart(12, '0'); docs.set(id, { id, data: { type, by: 'm' + by, at: new Date(now - ago * 36e5).toISOString(), ...b }, updated_at: new Date(now).toISOString(), deleted_at: null }); return id; };
  add(0, 'me', { look }, 90);
  const g2 = add(2, 'gear', { title: 'רמקול', need: 1 }, 30), g3 = add(4, 'gear', { title: 'ערכת עזרה ראשונה', need: 1 }, 50); add(1, 'gear', { title: 'פותחן יין', need: 1, more: 'עדיף אחד עם ידיות, לא מתקפל.\nיש בכל סופר גדול, בערך 40 שקלים.' }, 3);
  add(3, 'claim', { of: g2, st: 'doing' }, 28); add(4, 'claim', { of: g3, st: 'done' }, 40);
  const t1 = add(5, 'task', { title: 'להזמין מונית מהשדה למרינה', due: '2027-05-15', need: 1 }, 70); add(3, 'claim', { of: t1, st: 'doing' }, 8); add(5, 'task', { title: 'לברר על ביטוח נסיעות', due: '2027-04-01', need: 1 }, 26);
  add(2, 'shop', { title: 'בקבוקי מים', per: 14 }, 9); add(2, 'shop', { title: 'ביצים', per: 6 }, 9); add(8, 'shop', { title: 'אבטיח', per: .34 }, 5);
  const s1 = add(2, 'song', { title: 'שקיעה בסיפון', artist: 'להקה לדוגמה' }, 5), s2 = add(3, 'song', { title: 'רוח גבית', artist: 'זמר לדוגמה' }, 25); add(1, 'song', { title: 'עד הבוקר', artist: 'די ג׳יי לדוגמה' }, 48);
  for (const [b, o, e] of [[1, s1, '🔥'], [3, s1, '🔥'], [7, s1, '😍'], [2, s2, '👏']]) add(b, 'react', { of: o, e });
  const f1 = add(4, 'reel', { url: 'https://www.instagram.com/reel/EXAMPLE1/', src: 'instagram', vid: 'EXAMPLE1', cat: 'eat', note: 'טברנה על המים' }, 4), f2 = add(3, 'reel', { url: 'https://www.tiktok.com/@example/video/1', src: 'tiktok', vid: '1', cat: 'do', note: 'שנורקל במערה' }, 27); add(6, 'reel', { url: 'https://www.instagram.com/reel/EXAMPLE2/', src: 'instagram', vid: 'EXAMPLE2', cat: 'shoot', note: 'קפיצה ביחד מהסירה' }, 52);
  add(1, 'react', { of: f1, e: '😍' }); add(2, 'react', { of: f1, e: 'in' }); add(3, 'react', { of: f2, e: '😍' });
  const p = add(5, 'poll', { title: 'איפה עוגנים בלילה הראשון?', opts: ['מפרץ שקט', 'נמל עם חיים'], mins: 2880, until: new Date(now + 20 * 36e5).toISOString() }, 6); [[3, 0], [4, 0], [8, 0], [2, 1], [7, 1]].forEach(([b, o]) => add(b, 'vote', { of: p, opt: o }, 5));
  const q = add(2, 'poll', { title: 'מי קופץ ראשון למים?', opts: NAMES.slice(1, 5), ppl: ['m1', 'm2', 'm3', 'm4'], mins: 60, closed: true }, 30); [[1, 2], [4, 2], [6, 2], [2, 0], [8, 3]].forEach(([b, o]) => add(b, 'vote', { of: q, opt: o }, 29)); add(2, 'verdict', { of: q, win: 2, cnt: [1, 0, 3, 1], n: 5, all: 9 }, 28); add(2, 'helm', { week: '2027-01-02', p: 26, board: {} }, 20);
  [[2, 1, 3], [3, 0, 3], [4, 5, 3], [1, 2, 3], [8, 4, 3], [6, 3, 2], [7, 1, 2], [2, 5, 2], [1, 3, -30]].forEach(([b, art, day], i) => { const id = add(b, 'photo', { art, day }, 3 + i); if (!i) { add(5, 'react', { of: id, e: '😍' }); add(4, 'say', { of: id, t: 'איזה יום' }, 1); } });
  return { docs, add };
}
