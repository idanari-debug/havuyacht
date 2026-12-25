// הצלילים של הסירה. הכל נוצר בקוד, בלי קבצים: עץ, מים, חבל, מפרש, פעמון ומטבע. לכל אחד מהחבורה צליל משלו באותו סולם, ולכן כל צירוף נשמע יחד.
// באייפון אין צליל לפני הנגיעה הראשונה, ומתג ההשתקה של הטלפון משתיק גם אותם.
let C = null, bus = null, room = null, on = true, hush = () => false, keep = () => {};
const SCALE = [293.66, 369.99, 440, 493.88, 587.33, 659.26, 739.99, 880, 987.77, 1174.66, 1318.5, 1479.98];
export function setup(o) { on = o.on; hush = o.hush; keep = o.keep; }
export const isOn = () => on;
export function set(v) { on = v; keep(v); if (v) { wake(); S.bell(); } }
export function use(ctx) {
  C = ctx; bus = C.createGain(); bus.gain.value = 2.1; const k = C.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; k.release.value = .18; bus.connect(k).connect(C.destination);
  const n = C.sampleRate * 1.3 | 0, b = C.createBuffer(2, n, C.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * .32; d[i] = y * Math.pow(1 - i / n, 3.4); } }
  room = C.createConvolver(); room.buffer = b; const g = C.createGain(); g.gain.value = .55; room.connect(g).connect(bus);
}
// אייפון: אחרי יציאה מהאפליקציה, נעילה או שיחה, מנוע הצליל הישן עלול להישאר תקוע ולהיראות תקין. לכן אחרי כל חזרה פותחים חדש בנגיעה הראשונה, ואם השעון שלו לא זז, גם בנגיעה הבאה
let stale = false, watch = 0;
function wake() { try { if (C && stale) { const o = C; C = null; o.close().catch(() => {}); } stale = false; if (!C) use(new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' })); if (C.state !== 'running') C.resume().catch(() => {}); if (!watch) { const c = C, t = c.currentTime; watch = setTimeout(() => { watch = 0; if (c === C && c.currentTime === t && !document.hidden) stale = true; }, 1200); } } catch (e) {} }
for (const e of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(e, () => { if (on) wake(); }, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (C && document.hidden) { stale = true; C.suspend().catch(() => {}); } });
export const ready = () => on && C && C.state === 'running';
// הנגיעה שמעירה את הצליל נשמעת גם היא: מחכים לו רגע קצר, ורק בתוך נגיעה
const soon = go => { const run = () => { if (ready() && !hush()) try { go(); } catch (e) {} }; if (ready()) return run(); const u = navigator.userActivation; if (!on || !C || document.hidden || u && !u.isActive) return; const t = Date.now(); C.resume().then(() => { if (Date.now() - t < 350) run(); }).catch(() => {}); };
const to = (g, wet) => { g.connect(bus); if (wet) { const s = C.createGain(); s.gain.value = wet; g.connect(s).connect(room); } };
// צליל אחד: תדר, אורך, עוצמה, מתי, לאן מחליק
function p(f, d, v, t = 0, f2 = 0, wet = .2, sweep = d) { const n = C.currentTime + t + .004, o = C.createOscillator(), g = C.createGain(); o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + sweep); g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(v, n + .004); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g); to(g, wet); o.start(n); o.stop(n + d + .02); }
// רחש: אורך, עוצמה, מתי, מתדר לתדר, רוחב, איפה השיא
function h(d, v, t, a, b = a, q = 1, peak = .3, wet = .15) { const n = C.currentTime + t + .004, l = Math.ceil(C.sampleRate * d), u = C.createBuffer(1, l, C.sampleRate), x = u.getChannelData(0); for (let i = 0; i < l; i++) x[i] = Math.random() * 2 - 1; const s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = u; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(a, n); f.frequency.exponentialRampToValueAtTime(b, n + d); g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(v, n + d * peak); g.gain.exponentialRampToValueAtTime(.0001, n + d); s.connect(f).connect(g); to(g, wet); s.start(n); }
const raw = {
  knock(k = 1, v = 1, t = 0) { p(205 * k, .1, .2 * v, t, 165 * k, .16); p(548 * k, .055, .07 * v, t, 0, .1); p(1190 * k, .025, .03 * v, t, 0, 0); h(.014, .12 * v, t, 2300, 2300, .8, .1, 0); },
  tap() { raw.knock(1.35, .42); },
  plop(v = 1) { p(300, .17, .16 * v, 0, 1020, .4, .1); p(560, .11, .06 * v, .085, 1500, .4, .07); h(.05, .03 * v, 0, 1500, 900, 1, .1); },
  splash(t = 0) { h(.5, .1, t, 2600, 600, .7, .06, .4); p(240, .2, .12, t, 760, .3, .12); },
  note(i = 0, t = 0, v = 1) { const f = SCALE[i % SCALE.length]; p(f, .85, .13 * v, t, 0, .4); p(f * 3.93, .13, .035 * v, t, 0, .2); p(f * 2, .3, .02 * v, t, 0, .2); h(.01, .05 * v, t, 1800, 1800, 1, .1, 0); },
  bell(v = 1, t = 0) { [[1, 1.7, .06], [2.01, 1.1, .035], [2.42, .8, .028], [3.02, .55, .022], [4.55, .28, .016]].forEach(([r, d, a]) => p(1046.5 * r, d, a * v, t, 0, .5)); },
  coin(t = 0) { p(2093, .16, .05, t, 0, .3); p(3322, .09, .03, t, 0, .2); p(2794, .42, .05, t + .075, 0, .4); p(4435, .2, .026, t + .075, 0, .3); p(6644, .1, .012, t + .075, 0, .2); },
  sail(up = 1, v = 1, t = 0) { up ? h(.36, .13 * v, t, 420, 1700, .9, .55, .3) : h(.28, .1 * v, t, 1500, 380, .9, .25, .3); },
  winch(n = 4, t = 0) { for (let i = 0; i < n; i++) { h(.012, .16, t + i * .042, 2900 + i * 160, 2900, 2.4, .1, .08); p(620 + i * 46, .028, .05, t + i * .042, 0, .05); } },
  needle() { h(.045, .1, 0, 900, 500, .8, .1, .1); for (let i = 0; i < 6; i++) h(.006, .03 + i % 3 * .014, .07 + i * .037 + (i * 7 % 5) * .006, 3400, 3400, 1, .1, .1); raw.note(2, .13, .55); },
  shutter() { h(.022, .16, 0, 3600, 2400, 1.1, .08, .05); p(330, .03, .06, 0, 210, .05); h(.03, .12, .072, 2300, 1500, 1.1, .08, .08); },
  wash(d = 1.8, t = 0) { h(d, .09, t, 700, 320, .5, .4, .5); h(d * .8, .035, t + .1, 2600, 1300, .6, .35, .5); },
  no() { raw.knock(.74, .8); raw.knock(.66, .8, .1); }
};
export const S = Object.fromEntries(Object.keys(raw).map(k => [k, (...a) => soon(() => raw[k](...a))]));
export const bench = (ctx, k, a) => { use(ctx); raw[k](...a); };
// לכל מקום באפליקציה הצליל של החומר שלו
const PLACE = { home: () => { raw.bell(.6); raw.wash(.7); }, money: () => raw.coin(), lists: () => raw.winch(4), music: () => raw.needle(), feed: () => raw.shutter(), album: () => raw.shutter(), polls: () => { raw.knock(1); raw.knock(1.25, 1, .09); } };
export const place = k => soon(PLACE[k] || (() => raw.sail(1, .8)));
// צליל לפי הפעולה. מה שלא מופיע כאן מקבל נקישה קלה בעץ
const DO = { tab: 0, goto: 0, person: 0, spin: 0, tap: 0, full: () => S.shutter(), grid: () => S.sail(0), claim: () => { S.winch(3); S.note(4, .15); }, offerYes: () => { S.winch(3); S.note(4, .15); }, offerNo: () => S.sail(0), react: () => S.plop(.8), vote: () => S.knock(1), pick: () => S.knock(1.6, .5), filt: () => S.knock(1.6, .5), done: b => check(b), bought: b => check(b), shot: () => S.shutter() };
const check = b => b && b.getAttribute('aria-pressed') === 'true' ? S.sail(0, .7) : (S.note(2), S.note(4, .08), S.note(6, .16));
export const act = (a, b) => { const f = DO[a]; if (f === 0) return; f ? f(b) : S.tap(); };
export const saved = t => { if (t === 'exp' || t === 'pay') S.coin(.12); else if (t === 'song') S.needle(); else if (t === 'say') S.plop(.7); else if (['gear', 'task', 'shop', 'poll', 'reel'].includes(t)) { S.note(1, .1); S.note(4, .18); } };
