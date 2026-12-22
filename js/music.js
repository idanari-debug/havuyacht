// חיפוש שירים והאזנה לקטע. החיפוש עובר דרך השרת שלנו, כי האייפון לא מצליח לפנות לאפל ישירות.
import { CONFIG } from './config.js';
import { api } from './api.js';
export const canSearch = () => CONFIG.mode === 'live' && !!api && !!api.token;
let seq = 0; const seen = new Map();
export async function search(q) {
  q = q.trim(); if (seen.has(q)) return seen.get(q); let r, j;
  try { r = await fetch(`${CONFIG.url}/functions/v1/${CONFIG.table}`, { method: 'POST', headers: { apikey: CONFIG.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ t: api.token(), q }) }); j = await r.json(); } catch (e) { throw new Error('אין חיבור לרשת'); }
  if (!r.ok || j.error) throw new Error(j.error || 'החיפוש לא הצליח'); seen.set(q, j.songs); return j.songs;
}
// נגן אחד לכל האפליקציה: שיר חדש עוצר את הקודם. נעצר גם כשהחלון שממנו הופעל נסגר, וביציאה מהאפליקציה
const au = new Audio(); au.preload = 'none'; let now = null, tell = null, home = null;
export const playing = () => now, audio = au;
export function stop() { const t = tell; au.pause(); now = tell = home = null; if (t) t(null); }
export function preview(id, url, on, owner) { if (now === id) return stop(); stop(); now = id; tell = on; home = owner || null; au.src = url; if (on) on(id); au.play().catch(() => { if (now === id) stop(); }); }
au.addEventListener('timeupdate', () => { if (home && !home.isConnected) stop(); }); au.addEventListener('ended', stop); au.addEventListener('error', () => { if (now) stop(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), norm = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
// רשימת תוצאות מתחת לשדה. לחיצה על השיר או על הניגון בוחרת אותו, והרשימה נשארת כדי שאפשר יהיה להתחרט
export function finder(input, box, onPick) {
  let t = 0, list = [], skip = false, sel = null; box.className = 'found'; box.hidden = true;
  const mark = id => box.querySelectorAll('[data-pv]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pv === id));
  const show = h => { box.classList.remove('has'); box.innerHTML = h; box.hidden = !h; };
  const choose = s => { sel = s; box.querySelectorAll('.fd').forEach((r, i) => r.classList.toggle('on', list[i] === s)); box.classList.add('has'); skip = true; try { onPick(s); } finally { skip = false; } };
  const go = () => { clearTimeout(t); const q = input.value.trim(), n = ++seq; if (q.length < 2) { list = []; return show(''); }
    t = setTimeout(async () => { if (!list.length) show('<div class="fd sk"><i></i><span></span></div>'.repeat(3) + '<p class="sr" role="status">מחפש</p>'); try { const l = (await search(q)).slice(0, 6); if (n !== seq || !box.isConnected) return; list = l; show(l.length ? '<p class="tip">בחרו את השיר</p>' + l.map((s, i) => `<div class="fd"><button type="button" class="pick" data-i="${i}"><i>${s.art ? `<img src="${esc(s.art)}" alt="" referrerpolicy="no-referrer">` : ''}</i><span><b>${esc(s.title)}</b><small>${esc(s.artist)}</small></span></button>${s.preview ? `<button type="button" class="pv" data-pv="${esc(s.id)}" data-i="${i}" aria-pressed="false" aria-label="האזנה לקטע"></button>` : ''}</div>`).join('') : '<p>לא נמצא. אפשר לכתוב ביד את השם ומי שר</p>'); } catch (e) { if (n === seq) { list = []; show(`<p>${esc(e.message)}. אפשר לכתוב ביד</p>`); } } }, 450); };
  input.addEventListener('input', () => { if (skip) return; sel = null; stop(); go(); });
  box.addEventListener('click', e => { const p = e.target.closest('[data-pv]'), b = e.target.closest('.pick'); if (p) { choose(list[p.dataset.i]); preview(p.dataset.pv, list[p.dataset.i].preview, mark, box); } else if (b) choose(list[b.dataset.i]); });
  // match: שם שנכתב ביד וזהה לתוצאה. waiting: יש תוצאות ועוד לא נבחר שיר
  return { go, match: (title, artist) => sel || list.find(s => norm(s.title) === norm(title) && (!artist || norm(s.artist) === norm(artist))) || null, waiting: () => !sel && list.length > 0 };
}
