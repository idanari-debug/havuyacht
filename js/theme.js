// רץ לפני שהמסך מצויר: מצב יום או לילה בלי הבהוב, וחסימת הטמעה באתר זר.
(function () {
  if (window.top !== window.self) { document.documentElement.innerHTML = ''; throw new Error('framed'); }
  var K = 'havuyacht.look', FROM = 19 * 60, TO = 6 * 60 + 30;
  function pref() { try { return localStorage.getItem(K) || 'auto'; } catch (e) { return 'auto'; } }
  function night(p) { if (p !== 'auto') return p === 'night'; var d = new Date(), m = d.getHours() * 60 + d.getMinutes(); return m >= FROM || m < TO; }
  function apply() { var n = night(pref()), h = document.documentElement; h.dataset.theme = n ? 'night' : 'day'; var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = m.dataset[n ? 'night' : 'day']; }
  window.Look = { pref: pref, set: function (p) { try { localStorage.setItem(K, p); } catch (e) {} apply(); } };
  apply(); setInterval(function () { if (pref() === 'auto') apply(); }, 60000);
})();
