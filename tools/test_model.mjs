import * as M from '../js/model.js'; import assert from 'node:assert/strict';
let s = 20270612; const R = n => { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0; return (s >>> 0) % n; }, pick = a => a[R(a.length)];
const mk = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, nights: 1 + R(7) }));
const rnd = (ms, i) => { const eur = 1 + R(900000), who = pick(['all', 'all', 'some']), ids = ms.filter(() => R(2)).map(m => m.id); if (!ids.length) ids.push(ms[0].id); const mode = who === 'all' ? pick(['eq', 'nights']) : pick(['eq', 'nights', 'amt']);
  const e = { id: 'e' + i, eur, who, ids, not: who === 'all' && !R(4) ? [pick(ms).id] : [], mode, payer: R(5) ? pick(ms).id : M.KITTY }; if (mode === 'amt') e.amt = M.split(eur, ids.map(id => ({ id, w: 1 + R(9) })), 'x' + i); return e; };
const sum = o => Object.values(o).reduce((a, b) => a + b, 0); let checks = 0, maxT = 0; const ok = (c, m) => { assert.ok(c, m); checks++; };
for (let k = 0; k < 3000; k++) {
  const n = 2 + R(9), late = 1 + R(3), all = mk(n + late), first = all.slice(0, n), E = Array.from({ length: 1 + R(25) }, (_, i) => rnd(first, i));
  // כל הוצאה מתחלקת בדיוק, בלי מינוס
  E.forEach(e => { const h = M.shares(e, first); ok(sum(h) === e.eur, 'חלוקה'); ok(Object.values(h).every(x => x >= 0 && Number.isInteger(x)), 'שלם'); if (e.mode === 'eq') { const v = Object.values(h); ok(Math.max(...v) - Math.min(...v) <= 1, 'הוגן'); } });
  // לפני: מתחשבנים ומעבירים חלק מהסכומים
  const n0 = M.ledger(E, [], first); ok(sum(n0) === 0, 'אפס'); const pays = M.settle(n0).filter(() => R(3)), frozen = JSON.stringify(pays);
  // מצטרפים מאוחר, אחד אחרי השני
  let ms = [...first]; for (const j of all.slice(n)) { ms = [...ms, j]; const net = M.ledger(E, pays, ms); ok(sum(net) === 0, 'אפס אחרי הצטרפות'); }
  const net = M.ledger(E, pays, ms); ok(JSON.stringify(pays) === frozen, 'העברות לא השתנו');
  // הבדיקה החשובה: התוצאה זהה למצב שבו היו שם מהיום הראשון, ולא תלויה בסדר
  const shuffled = [...E].reverse(); assert.deepEqual(M.ledger(shuffled, [...pays].reverse(), all), net); checks++;
  E.filter(e => e.who !== 'all').forEach(e => { assert.deepEqual(M.shares(e, ms), M.shares(e, first)); checks++; });
  // ההעברות המוצעות סוגרות הכל, ואין אחת מיותרת
  const t = M.settle(net), after = M.ledger(E, [...pays, ...t], ms); ok(Object.values(after).every(x => x === 0), 'נסגר'); ok(t.length <= Math.max(0, Object.values(net).filter(x => x).length - 1), 'מעט העברות'); ok(t.every(x => x.eur > 0), 'חיובי'); maxT = Math.max(maxT, t.length);
  // ביטול הגעה מחזיר בדיוק את המצב הקודם
  const back = M.ledger(E, pays, ms.map(m => first.includes(m) ? m : { ...m, out: true })), was = M.ledger(E, pays, first); first.forEach(m => ok(back[m.id] === was[m.id], 'ביטול'));
  // מעבר דרך הקופה שומר על אפס ולא משאיר את המצטרף חייב
  const me = ms[ms.length - 1].id, ad = M.advice(net, me); if (ad.instead) { const z = M.ledger(E, [...pays, ...ad.pay], ms); ok(z[me] === 0 && sum(z) === 0, 'קופה'); }
}
// מקרים שחושבו ביד
const nine = Array.from({ length: 9 }, (_, i) => ({ id: 'p' + i })), Y = { id: 'y', eur: 900000, who: 'all', mode: 'eq', payer: 'p0' }, paid = nine.slice(1).map(m => ({ from: m.id, to: 'p0', eur: 100000 }));
assert.ok(Object.values(M.ledger([Y], paid, nine)).every(x => x === 0));
const ten = [...nine, { id: 'new' }], L = M.ledger([Y], paid, ten); assert.equal(L.new, -90000); nine.forEach(m => assert.equal(L[m.id], 10000));
assert.deepEqual(M.advice(L, 'new').pay, [{ from: 'new', to: 'kitty', eur: 90000 }]);
const el = M.ledger([Y], paid, [...ten, { id: 'new2' }]); assert.equal(Object.values(el).reduce((a, b) => a + b), 0); assert.ok(Math.abs(el.new + 81818) <= 1 && Math.abs(el.new2 + 81818) <= 1);
assert.deepEqual(Object.values(M.split(100, [{ id: 'a', w: 1 }, { id: 'b', w: 1 }, { id: 'c', w: 1 }])).sort(), [33, 33, 34]);
assert.equal(M.settle({ a: 500, b: -500, c: 300, d: -300 }).length, 2); assert.equal(M.settle({ a: 5, b: 5, c: -3, d: -7, e: 2, f: -2 }).length, 4);
assert.equal(M.toEur(39000, 'ILS', 39000), 10000); assert.equal(M.daysTo('2027-06-12', new Date('2026-12-22T08:00:00Z')), 172); assert.equal(M.daysTo('2027-06-12', new Date('2026-12-22T22:30:00Z')), 171);
assert.equal(M.link('תראו https://www.tiktok.com/@a.b/video/6718335390845095173?_r=1').id, '6718335390845095173'); assert.equal(M.link('https://www.instagram.com/reel/Cx1_-aB/?igsh=1').id, 'Cx1_-aB'); assert.equal(M.link('https://vm.tiktok.com/ZMabc/').src, 'tiktok'); assert.equal(M.link('https://evil.com/tiktok.com/video/1'), null);
console.log(`עבר: 3000 תרחישים, ${checks} בדיקות, עד ${maxT} העברות לסגירה`);
// בדיקה עצמאית של "כמה שפחות העברות": חיפוש מלא של כל דרך לחלק לקבוצות שמתאפסות, מול settle. ולידה הדרך הפשוטה של אפליקציות אחרות (הגדול משלם לגדול)
{
  const best = v => { v = v.filter(x => x); if (!v.length) return 0; let b = 99; const [h, ...r] = v; for (let m = 0; m < 1 << r.length; m++) { let s = h, n = 1; const rest = []; r.forEach((x, i) => { if (m >> i & 1) { s += x; n++; } else rest.push(x); }); if (s === 0) b = Math.min(b, n - 1 + best(rest)); } return b; };
  const greedy = v => { v = v.filter(x => x); let n = 0; while (v.length) { v.sort((a, b) => a - b); const x = Math.min(-v[0], v[v.length - 1]); v[0] += x; v[v.length - 1] -= x; v = v.filter(q => q); n++; } return n; };
  let same = 0, win = 0, G = 0, S = 0, T = 0; const N = 1500;
  for (let k = 0; k < N; k++) {
    const ms = mk(3 + R(5)).map(m => ({ id: m.id })), E = Array.from({ length: 2 + R(8) }, (_, i) => { const ids = ms.filter(() => R(3)).map(m => m.id); if (!ids.length) ids.push(ms[0].id); return { id: 'q' + i, eur: 5000 * ids.length * (1 + R(4)), who: 'some', ids, not: [], mode: 'eq', payer: pick(ms).id }; });
    const net = M.ledger(E, [], ms), s = M.settle(net).length, o = best(Object.values(net)); assert.equal(s, o, 'לא מינימום'); same++; const g = greedy(Object.values(net)); if (g > s) win++; G += g; S += s; T += M.tangle(E, [], ms); assert.ok(M.tangle(E, [], ms) >= s || s === 0);
    // הוצאה חדשה באמצע, אחרי שרק חלק הוחזר: עדיין מינימום, ועדיין הכל נסגר
    const pays = M.settle(net).slice(0, R(3)), E2 = [...E, { id: 'z', eur: 5000 * ms.length, who: 'all', not: [], mode: 'eq', payer: pick(ms).id }], n2 = M.ledger(E2, pays, ms), t2 = M.settle(n2); assert.equal(t2.length, best(Object.values(n2))); assert.ok(Object.values(M.ledger(E2, [...pays, ...t2], ms)).every(x => !x));
  }
  console.log(`מינימום העברות: ${same} מצבים זהים לחיפוש מלא. ב־${win} מהם הדרך הפשוטה דורשת יותר. סך הכל: בלי קיזוז ${T}, הדרך הפשוטה ${G}, אצלנו ${S}`);
}
