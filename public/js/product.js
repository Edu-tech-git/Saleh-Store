(function () {
  'use strict';
  var g = document.querySelector('[data-gallery]'); if (!g) return;
  var main = g.querySelector('[data-main]'), th = [].slice.call(g.querySelectorAll('[data-thumb]')), cnt = g.querySelector('[data-count]'), i = 0;
  function show(n) {
    i = (n + th.length) % th.length;
    main.src = th[i].getAttribute('data-src'); main.alt = th[i].getAttribute('data-alt');
    // A browser keeps painting the previous srcset candidate when only src changes, so swap both.
    var ss = th[i].getAttribute('data-srcset');
    if (ss) main.setAttribute('srcset', ss); else main.removeAttribute('srcset');
    th.forEach(function (t, k) { t.setAttribute('aria-current', k === i ? 'true' : 'false'); });
    if (cnt) cnt.textContent = (i + 1) + ' / ' + th.length;
  }
  th.forEach(function (t, k) { t.addEventListener('click', function () { show(k); }); });
  var rtl = document.documentElement.dir === 'rtl';
  var L = g.querySelector('[data-dir="l"]'), R = g.querySelector('[data-dir="r"]');
  if (L) L.addEventListener('click', function () { show(i + (rtl ? 1 : -1)); });
  if (R) R.addEventListener('click', function () { show(i + (rtl ? -1 : 1)); });
  g.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
  var t0 = 0, mainBox = g.querySelector('.gal-main');
  mainBox.addEventListener('touchstart', function (e) { t0 = e.changedTouches[0].clientX; }, { passive: true });
  mainBox.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - t0; if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1)); }, { passive: true });
})();
