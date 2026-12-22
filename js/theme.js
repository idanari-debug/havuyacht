// רץ לפני שהמסך מצויר: מצב יום או לילה בלי הבהוב, וחסימת הטמעה באתר זר.
(function () {
  if (window.top !== window.self) { document.documentElement.innerHTML = ''; throw new Error('framed'); }
  var K = 'havuyacht.look', FROM = 19 * 60, TO = 6 * 60 + 30;
  function pref() { try { return localStorage.getItem(K) || 'auto'; } catch (e) { return 'auto'; } }
  function night(p) { if (p !== 'auto') return p === 'night'; var d = new Date(), m = d.getHours() * 60 + d.getMinutes(); return m >= FROM || m < TO; }
  function apply() { var n = night(pref()), h = document.documentElement; h.dataset.theme = n ? 'night' : 'day'; var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = m.dataset[n ? 'night' : 'day']; }
  window.Look = { pref: pref, set: function (p) { try { localStorage.setItem(K, p); } catch (e) {} apply(); } };
  // רקע הטעינה בצבע של הים באותה שעה (אותם זמני זריחה ושקיעה של js/sea.js), כדי שהפתיחה תתחיל בלי קפיצת צבע
  var d = new Date(), c = Math.cos(((d - new Date(d.getFullYear(), 0, 1)) / 864e5 - 172) / 365 * 6.283), h = d.getHours() + d.getMinutes() / 60, am = h - (6.1 - .5 * c), pm = 18.2 + 1.6 * c - h, t = Math.min(am, pm);
  var w = t > 1.5 ? ['#5dced1', '#28a9c1'] : t > 0 ? am < pm ? ['#71aeb4', '#3887a0'] : ['#70948f', '#1c6785'] : t > -1 ? am < pm ? ['#1e4a62', '#12334d'] : ['#5f6574', '#224364'] : ['#0e3853', '#0c2640'];
  document.documentElement.style.setProperty('--b1', w[0]); document.documentElement.style.setProperty('--b2', w[1]);
  apply(); setInterval(function () { if (pref() === 'auto') apply(); }, 60000);
})();
