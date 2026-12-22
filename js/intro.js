import gsap from '../lib/gsap.js';
import { calm, hold } from './motion.js';
// הכניסה לאפליקציה: המפרשים נכנסים ומרימים איתם את השם, היאכטה נכנסת למפרץ, והחבורה נוחתת עליה.
// לא בונים כלום מחדש: אותה סירה, אותם אנשים ואותו לוגו של מסך הבית, רק זזים אל המקום שלהם. נגיעה מקצרת.
export async function intro(root, hero, sea) {
  const q = s => hero.querySelector(s), view = hero.parentElement, sheet = view.querySelector('.sheetish'), tabs = root.querySelector('.tabs'), box = q('#boat'), cnt = q('.cnt'), lg = q('.logo'), days = q('.days'), gear = q('#gear');
  if (calm() || !lg || !box) return;
  const base = hero.clientHeight, H = innerHeight, trash = []; hold(1); root.classList.add('intro'); if (sea) sea.frame(base);
  // הלוגו מתחיל גדול באמצע, ומסיים בפינה שלו
  const a = lg.getBoundingClientRect(), k = Math.min(innerWidth * .66, 300) / a.width, c = { x: innerWidth / 2 - a.left - a.width / 2, y: H * .4 - a.top - a.height / 2 };
  const letters = [...lg.querySelectorAll(':scope>g>g')], sails = letters.filter(g => g.querySelectorAll('.f').length === 2), rest = letters.filter(g => !sails.includes(g)).map(g => g.firstElementChild);
  const people = [...box.querySelectorAll('.crew .prs')], order = [...people.slice(1).sort(() => Math.random() - .5), people[0]].filter(Boolean), floats = [...box.querySelectorAll('.float>svg')].filter(s => s.querySelector('.prs'));
  const ring = g => { const o = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); for (const [n, v] of Object.entries({ r: 26, cy: 12, fill: 'none', stroke: '#fff', 'stroke-width': 5, opacity: 0 })) o.setAttribute(n, v); g.prepend(o); trash.push(o); return o; };
  const tl = gsap.timeline({ paused: true }), dip = (t, s) => tl.to(box, { scale: s, duration: .07, ease: 'power2.out' }, t).to(box, { scale: 1, duration: .16, ease: 'power2.out' }, t + .07);
  gsap.set(cnt, { x: c.x, y: c.y, scale: k, transformOrigin: `${a.width / 2}px ${a.height / 2}px` }); gsap.set([days, gear], { opacity: 0 }); gsap.set(box, { y: H }); gsap.set([sheet, tabs], { y: H * .6 }); if (sea) sea.rise(H);
  // 1. מפרש מכל צד, והאותיות עולות מהמים אחריהם
  sails.forEach((g, i) => tl.from(g.children, { x: i ? 620 : -620, duration: .62, ease: 'power3.out', stagger: .05 }, i * .07));
  tl.from(rest, { y: 80, opacity: 0, duration: .42, ease: 'back.out(1.8)', stagger: .032 }, .2).fromTo(lg, { skewX: -9 }, { skewX: 0, duration: .8, ease: 'elastic.out(1,.45)', transformOrigin: '50% 100%' }, .42);
  // 2. היאכטה נכנסת, והלוגו מפנה לה מקום
  tl.to(cnt, { x: 0, y: 0, scale: 1, duration: .62, ease: 'power3.inOut' }, .92).to(box, { y: 0, duration: .95, ease: 'power3.out', onUpdate: () => sea && sea.rise(gsap.getProperty(box, 'y')) }, .95).to([days, gear], { opacity: 1, duration: .25 }, 1.45);
  // 3. נופלים מלמעלה: מתחילים קרוב לעין וקטנים עד הסיפון
  const parts = [...people, ...people.flatMap(g => [g.querySelector('.fg'), g.querySelector('.fs')])], was = parts.map(e => [e, e.getAttribute('transform'), e.getAttribute('style')]);
  gsap.set(people.flatMap(g => [g.querySelector('.fg'), g.querySelector('.fs')]), { transformOrigin: '50% 45%' }); gsap.set([...people, ...floats], { opacity: 0 });
  order.forEach((g, i) => { const t = 1.5 + i * .085, f = g.querySelector('.fg'), s = g.querySelector('.fs'), me = i === order.length - 1, o = ring(g);
    tl.set(g, { opacity: 1 }, t).fromTo(f, { scale: 5.5, rotation: (i % 2 ? 1 : -1) * 150, opacity: 0 }, { scale: 1, rotation: 0, duration: .36, ease: 'power2.in' }, t).to(f, { opacity: 1, duration: .1 }, t).fromTo(s, { opacity: 0, scale: 2.2 }, { opacity: .2, scale: 1, duration: .36, ease: 'power2.in' }, t)
      .to(f, { scaleX: 1.22, scaleY: .8, duration: .07, ease: 'power2.out' }, t + .36).to(f, { scaleX: 1, scaleY: 1, duration: .5, ease: 'elastic.out(1.1,.4)' }, t + .43)
      .fromTo(o, { attr: { r: 20 }, opacity: .85 }, { attr: { r: 74 }, opacity: 0, duration: .42, ease: 'power2.out', immediateRender: false }, t + .36); dip(t + .36, me ? .972 : .99); });
  floats.forEach((s, i) => { const t = 1.72 + i * .2, p = s.querySelector('.prs').getBoundingClientRect(), h = hero.getBoundingClientRect(), x = p.left + p.width / 2 - h.left, y = p.top + p.height / 2 - h.top - H, w = document.createElement('div'); w.className = 'splash'; Object.assign(w.style, { left: x + 'px', top: y + 'px' }); w.innerHTML = '<i></i><i></i>' + '<b></b>'.repeat(9); q('canvas').after(w); trash.push(w); s.style.transformOrigin = getComputedStyle(s.parentElement).transformOrigin;
    tl.set(s, { opacity: 1 }, t).fromTo(s, { scale: 4.5, rotation: 60 }, { scale: 1, rotation: 0, duration: .4, ease: 'power2.in' }, t).to(s, { scale: .86, duration: .09 }, t + .4).to(s, { scale: 1, duration: .6, ease: 'elastic.out(1.1,.4)' }, t + .49)
      .fromTo(w.querySelectorAll('i'), { scale: .5, opacity: .9 }, { scale: 2.6, opacity: 0, duration: .8, ease: 'power2.out', stagger: .12, immediateRender: false }, t + .4)
      .fromTo(w.querySelectorAll('b'), { x: 0, y: 0, scale: 1, opacity: 1 }, { x: n => Math.cos(n * .7) * (52 + n % 3 * 16), y: n => Math.sin(n * .7) * (52 + n % 3 * 16), scale: .2, opacity: 0, duration: .55, ease: 'power2.out', immediateRender: false }, t + .4); });
  // 4. הלוח והתפריט עולים
  const end = 1.5 + order.length * .085; tl.add(() => root.classList.add('up'), end).to(tabs, { y: 0, duration: .42, ease: 'power3.out' }, end).to(sheet, { y: 0, duration: .5, ease: 'power3.out' }, end + .02);
  const skip = () => tl.timeScale(6); addEventListener('pointerdown', skip, { once: true });
  try { await new Promise(ok => { tl.eventCallback('onComplete', ok); setTimeout(ok, 6000); tl.play(); }); }
  finally {
    removeEventListener('pointerdown', skip); tl.progress(1).kill(); trash.forEach(e => e.remove()); for (const [e, t, y] of was) for (const [n, v] of [['transform', t], ['style', y]]) v === null ? e.removeAttribute(n) : e.setAttribute(n, v); gsap.set([cnt, box, sheet, tabs, days, gear, lg, ...floats], { clearProps: 'all' });
    root.classList.remove('intro', 'up'); if (sea) { sea.rise(0); sea.frame(0); } hold(-1);
  }
}

// מישהו הצטרף כשהאפליקציה פתוחה: נופל לסיפון כמו בפתיחה, והסירה מגיבה
export function land(hero, ids) {
  if (!ids.length || calm()) return; const box = hero.querySelector('#boat'); hold(1); const tl = gsap.timeline(), was = [];
  ids.forEach((id, i) => { const g = [...box.querySelectorAll('.prs')].find(e => e.dataset.k === id), f = g && g.querySelector('.fg'); if (!f) return; was.push([f, f.getAttribute('transform'), f.getAttribute('style')]); const t = .15 + i * .2;
    tl.fromTo(f, { scale: 5.5, rotation: 150, opacity: 0, transformOrigin: '50% 45%' }, { scale: 1, rotation: 0, opacity: 1, duration: .42, ease: 'power2.in' }, t).to(f, { scaleX: 1.22, scaleY: .8, duration: .07 }, t + .42).to(f, { scaleX: 1, scaleY: 1, duration: .5, ease: 'elastic.out(1.1,.4)' }, t + .49).to(box, { scale: .985, duration: .07 }, t + .42).to(box, { scale: 1, duration: .18 }, t + .49); });
  const done = () => { if (!was) return; tl.kill(); for (const [e, a, y] of was.splice(0)) for (const [n, v] of [['transform', a], ['style', y]]) v === null ? e.removeAttribute(n) : e.setAttribute(n, v); gsap.set(box, { clearProps: 'transform' }); hold(-1); };
  tl.eventCallback('onComplete', done);
}
