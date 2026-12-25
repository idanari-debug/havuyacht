// הדגמה: חבורה ונתונים לדוגמה, הכל בתוך המכשיר. שום דבר לא יוצא ממנו.
import { CONFIG } from './config.js';
import { ApiError } from './error.js';
const Q = new URLSearchParams(location.search), K = CONFIG.id + '.demo'; let mem = null;
const read = () => { if (mem) return mem; try { mem = JSON.parse(localStorage.getItem(K)); } catch (e) {} return mem = mem || {}; };
const write = s => { mem = s; try { localStorage.setItem(K, JSON.stringify(s)); } catch (e) {} };
const gate = async () => { await new Promise(r => setTimeout(r, 40)); const f = window.__fail || Q.get('fail'); if (f === 'offline') throw new ApiError(0, 'אין חיבור לרשת'); if (f) throw new ApiError(+f, 'השרת החזיר שגיאה (' + f + ')'); };
const NAMES = ['עידן', 'תומר', 'נועה', 'גיא', 'מאיה', 'רוני', 'איתי', 'ליאור', 'שירה'], LATE = ['דנה', 'יואב', 'אלה'];
export let members = [];
function seed(name) {
  const docs = {}, now = Date.now(); let n = 0;
  const add = (by, type, b, ago = 1) => { const id = '00000000-0000-4000-8000-' + String(++n).padStart(12, '0'); docs[id] = { id, body: { type, by: 'm' + by, at: new Date(now - ago * 36e5).toISOString(), ...b }, updated_at: new Date(now).toISOString(), deleted_at: null }; return id; };
  const ms = NAMES.map((x, i) => ({ id: 'm' + i, name: i ? x : name }));
  add(0, 'exp', { title: 'היאכטה', cents: 900000, cur: 'EUR', eur: 900000, payer: 'm0', who: 'all', mode: 'eq' }, 400);
  for (let i = 1; i < 9; i++) if (i !== 5) add(i, 'pay', { from: 'm' + i, to: 'm0', eur: 100000 }, 300 - i);
  add(1, 'exp', { title: 'הסעה לשדה', cents: 54000, cur: 'ILS', rate: 39000, eur: 13846, payer: 'm1', who: 'some', ids: ['m0', 'm1', 'm2', 'm3'], mode: 'eq' }, 20);
  const g1 = add(1, 'gear', { title: 'פותחן יין', need: 1 }, 3), g2 = add(2, 'gear', { title: 'רמקול', need: 2 }, 30), g3 = add(4, 'gear', { title: 'ערכת עזרה ראשונה', need: 1 }, 50), g4 = add(3, 'gear', { title: 'קרם הגנה', each: true }, 60), g5 = add(6, 'gear', { title: 'משקפת שנורקל', each: true }, 61);
  add(3, 'claim', { of: g2, st: 'doing' }, 28); add(4, 'claim', { of: g3, st: 'done' }, 40); add(2, 'claim', { of: g4, st: 'done' }, 20);
  const t1 = add(0, 'task', { title: 'להזמין מונית מהשדה למרינה', due: '2027-05-15' }, 70), t2 = add(5, 'task', { title: 'לברר על ביטוח נסיעות קבוצתי', due: '2027-04-01' }, 26); add(7, 'claim', { of: t1, st: 'doing' }, 8);
  add(2, 'shop', { title: 'בקבוקי מים', per: 14 }, 9); add(2, 'shop', { title: 'ביצים', per: 6 }, 9); add(8, 'shop', { title: 'אבטיח', per: .34 }, 5);
  const s1 = add(2, 'song', { title: 'שקיעה בסיפון', artist: 'להקה לדוגמה' }, 1), s2 = add(6, 'song', { title: 'רוח גבית', artist: 'זמר לדוגמה' }, 25), s3 = add(1, 'song', { title: 'עד הבוקר', artist: 'די ג׳יי לדוגמה' }, 48);
  for (const [b, o, e] of [[1, s1, '🔥'], [3, s1, '🔥'], [4, s1, '🔥'], [7, s1, '😍'], [2, s2, '👏'], [5, s3, '🔥'], [8, s3, '😂']]) add(b, 'react', { of: o, e }, 1);
  const f1 = add(4, 'reel', { url: 'https://www.instagram.com/reel/EXAMPLE1/', src: 'instagram', vid: 'EXAMPLE1', cat: 'shoot', note: 'יאללה, קפיצה ביחד מהסירה בהילוך איטי' }, 4), f2 = add(8, 'reel', { url: 'https://www.tiktok.com/@example/video/1', src: 'tiktok', vid: '1', cat: 'eat', note: 'טברנה על המים, נראה מטורף' }, 27); add(6, 'reel', { url: 'https://www.instagram.com/reel/EXAMPLE2/', src: 'instagram', vid: 'EXAMPLE2', cat: 'do', note: 'שנורקל במערה' }, 52);
  add(1, 'react', { of: f1, e: '😂' }); add(2, 'react', { of: f1, e: '🔥' }); add(3, 'react', { of: f2, e: '😍' });
  const p = add(5, 'poll', { title: 'איפה עוגנים בלילה הראשון?', opts: ['מפרץ שקט', 'נמל עם חיים'], mins: 2880, until: new Date(now + 40 * 36e5).toISOString() }, 6); add(2, 'helm', { week: '2027-01-02', p: 26, board: {} }, 20);[[3, 0], [4, 0], [8, 0], [5, 1], [7, 1]].forEach(([b, o]) => add(b, 'vote', { of: p, opt: o }, 5));
  add(1, 'ask', { title: 'רשימת צוות לסקיפר', fields: ['שם באנגלית', 'מספר דרכון', 'תוקף הדרכון'] }, 7);
  for (let i = 0; i < 6; i++) add(i, 'photo', { art: i, day: i % 3 }, 2 + i);
  return { in: true, docs, members: ms };
}
const load = () => { members = read().members || []; }; load();
export const hasSession = () => !!read().in; export const needsCode = () => false; export const userId = () => 'm0';
export async function join(code, name) { await gate(); write(seed(name.trim() || 'עידן')); load(); }
export async function rename(name) { await gate(); const n = name.trim(), s = read(); if (s.members.some(m => m.id !== 'm0' && m.name === n)) throw new ApiError(400, 'השם הזה כבר תפוס'); s.members = s.members.map(m => m.id === 'm0' ? { ...m, name: n } : m); write(s); load(); return n; }
export function late() { const s = read(), n = s.members.length - 9; if (n >= LATE.length) return null; const m = { id: 'm' + s.members.length, name: LATE[n] }; s.members = [...s.members, m]; write(s); load(); return m; }
export async function signOut() { write({}); load(); }
export async function listDocs() { await gate(); load(); return Object.values(read().docs || {}); }
export async function upsertDocs(rows) { await gate(); const s = read(), at = new Date().toISOString(); s.docs = s.docs || {}; rows.forEach(r => { s.docs[r.id] = { ...r, updated_at: at }; }); write(s); }
export async function getKeys() { return null; } export async function putKeys() {}
