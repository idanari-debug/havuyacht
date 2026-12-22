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
// נגן אחד לכל האפליקציה: שיר חדש עוצר את הקודם, ויציאה מהאפליקציה משתיקה
const au = new Audio(); au.preload = 'none'; let now = null, tell = null;
export const playing = () => now;
export function stop() { au.pause(); if (tell) tell(null); now = null; tell = null; }
export function preview(id, url, on) { if (now === id) { stop(); return; } stop(); now = id; tell = on; au.src = url; if (on) on(id); au.play().catch(() => { if (now === id) stop(); }); }
au.addEventListener('ended', stop); au.addEventListener('error', () => { if (now) stop(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
// רשימת תוצאות מתחת לשדה. onPick מקבל את השיר שנבחר
export function finder(input, box, onPick) {
  let t = 0, list = [], skip = false; box.className = 'found'; box.hidden = true;
  const mark = id => box.querySelectorAll('[data-pv]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pv === id));
  const show = h => { box.innerHTML = h; box.hidden = !h; };
  input.addEventListener('input', () => { if (skip) return; clearTimeout(t); stop(); const q = input.value.trim(), n = ++seq; if (q.length < 2) return show('');
    t = setTimeout(async () => { if (!list.length) show('<p>מחפש…</p>'); try { const l = await search(q); if (n !== seq || !box.isConnected) return; list = l; show(l.length ? l.slice(0, 6).map((s, i) => `<div class="fd"><button type="button" class="pick" data-i="${i}">${s.art ? `<img src="${esc(s.art)}" alt="" referrerpolicy="no-referrer">` : ''}<span><b>${esc(s.title)}</b><small>${esc(s.artist)}</small></span></button>${s.preview ? `<button type="button" class="pv" data-pv="${esc(s.id)}" data-i="${i}" aria-pressed="false" aria-label="האזנה לקטע"></button>` : ''}</div>`).join('') : '<p>לא נמצא. אפשר לכתוב את השם והזמר ביד</p>'); } catch (e) { if (n === seq) { list = []; show(`<p>${esc(e.message)}. אפשר לכתוב ביד</p>`); } } }, 450); });
  box.addEventListener('click', e => { const p = e.target.closest('[data-pv]'), b = e.target.closest('.pick'); if (p) return preview(p.dataset.pv, list[p.dataset.i].preview, mark); if (b) { const s = list[b.dataset.i]; seq++; clearTimeout(t); stop(); show(''); list = []; skip = true; try { onPick(s); } finally { skip = false; } } });
}
