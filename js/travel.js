import { play, calm, EASE } from './motion.js';
// מעבר בין מקומות: הסצנות של כל הלשוניות הן פנורמה אחת. הסצנה הישנה ממשיכה החוצה והחדשה נכנסת מהצד שבו היא נמצאת בתפריט,
// והתוכן יורד ועולה. מסך פנימי (הצבעות, אלבום, הגדרות) נכנס לעומק, וחזרה ממנו יוצאת.
const ROW = ['home', 'money', 'lists', 'music', 'feed'], MS = 480;
export function travel(root, old, y, v, from, to) {
  if (calm() || !old) return play(v, [{ opacity: 0 }, { opacity: 1 }]);
  const a = ROW.indexOf(from), b = ROW.indexOf(to), dark = from === 'feed' || to === 'feed', sceneOf = e => e.querySelector(':scope>.scene,:scope>.hero'), sheetOf = e => e.querySelector(':scope>.sheetish'), nav = root.querySelector('.tabs');
  const clear = e => e && e.getAnimations().forEach(x => { if (!x.animationName) x.cancel(); }); clear(sceneOf(old)); clear(sceneOf(v));   // הסירה היא אותו אובייקט בכל מסך, ולכן אסור שתישאר עליה תנועה קודמת
  old.classList.add('leaving'); old.removeAttribute('id'); old.querySelectorAll('iframe,video').forEach(e => e.remove()); old.style.bottom = (nav ? nav.offsetHeight : 0) + 'px'; root.append(old); old.scrollTop = y;
  const end = () => { if (old.isConnected) clear(sceneOf(old)); old.remove(); }, kids = (s, d) => s && [...s.children].slice(0, 7).forEach((e, i) => play(e, [{ opacity: 0, transform: `translateY(${d}px)` }, { opacity: 1, transform: 'none' }], { ms: 380, delay: 70 + i * 32, fill: 'backwards' }));
  if (a < 0 || b < 0 || dark) { const deep = b < 0 || to === 'feed'; play(old, [{ transform: 'none', opacity: 1 }, { transform: `scale(${deep ? 1.045 : .955})`, opacity: 0 }], { ms: 260, fill: 'forwards' }).then(end); play(v, [{ transform: `scale(${deep ? .945 : 1.05})`, opacity: 0 }, { transform: 'none', opacity: 1 }], { ms: 380 }); return deep && !dark ? kids(sheetOf(v), 16) : null; }
  // בעברית הלשונית הבאה יושבת משמאל
  const dir = b > a ? -1 : 1, so = sceneOf(old), sn = sceneOf(v), W = root.clientWidth;
  if (so) play(so, [{ transform: 'none' }, { transform: `translateX(${-dir * W}px)` }], { ms: MS, ease: 'glide', fill: 'forwards' }).then(end); else setTimeout(end, MS);
  if (sn) { play(sn, [{ transform: `translateX(${dir * W}px)` }, { transform: 'none' }], { ms: MS, ease: 'glide' }); const art = sn.querySelector('.scn'), t = sn.querySelector('.ttl'); if (art) play(art, [{ transform: `translateX(${dir * 46}px)` }, { transform: 'none' }], { ms: MS + 240 }); if (t) play(t, [{ transform: `translateX(${dir * 70}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { ms: MS + 120, delay: 60, fill: 'backwards' }); }
  const s0 = sheetOf(old), s1 = sheetOf(v); if (s0) play(s0, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(26px)', opacity: 0 }], { ms: 170, fill: 'forwards' });
  if (s1) { play(s1, [{ transform: 'translateY(54px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { ms: MS }); kids(s1, 14); }
}
// הגל הקטן מתחת ללשונית מחליק מהמקום הקודם
export function glide(root, x0) { const w = root.querySelector('.tabs .wv'); if (!w || x0 === null || calm()) return; const x = w.getBoundingClientRect().left; if (Math.abs(x - x0) < 2) return; play(w, [{ transform: `translateX(${x0 - x}px) scaleX(1)` }, { transform: `translateX(${(x0 - x) * .4}px) scaleX(1.7)`, offset: .4 }, { transform: 'none' }], { ms: 420 }); play(w.parentElement.querySelector('.ic'), [{ transform: 'translateY(0)' }, { transform: 'translateY(-4px)', offset: .4 }, { transform: 'none' }], { ms: 420 }); }
