(function () {
  'use strict';
  var d = document;
  var baseEl = d.querySelector('meta[name="al-base"]');
  var BASE = baseEl ? (baseEl.getAttribute('content') || '') : '';
  // mobile drawer
  var mb = d.querySelector('.menu-btn'), dr = d.getElementById('drawer');
  if (mb && dr) mb.addEventListener('click', function () {
    var o = dr.classList.toggle('open'); mb.setAttribute('aria-expanded', o);
  });
  // decorative background videos (never shown with controls)
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var save = navigator.connection && navigator.connection.saveData;
  function attach(el) {
    if (el.__v || reduce || save) return; el.__v = 1;
    var kind = el.getAttribute('data-vid'), big = window.innerWidth > 700;
    var base = BASE + '/video/' + (kind === 'hero' ? 'hero' : 'flame') + '-' + (big ? 'lg' : 'sm') + '.mp4';
    var v = d.createElement('video');
    v.className = 'bgvid'; v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true;
    v.setAttribute('aria-hidden', 'true'); v.setAttribute('tabindex', '-1'); v.preload = 'auto';
    v.src = base;
    var img = el.querySelector('img.bgvid');
    if (img) v.poster = img.currentSrc || img.src;
    if (img) img.after(v); else el.prepend(v);
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  }
  var els = d.querySelectorAll('[data-vid]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { attach(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '300px' });
    els.forEach(function (e) { io.observe(e); });
  }
  // version selector (card + product page)
  d.addEventListener('click', function (e) {
    var b = e.target.closest('.vsel button'); if (!b) return;
    var root = b.closest('[data-card],[data-product]'); if (!root) return;
    root.querySelectorAll('.vsel button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    var msg = b.getAttribute('data-msg'), chips = [];
    try { chips = JSON.parse(b.getAttribute('data-chips')); } catch (_) {}
    var sp = root.querySelector('[data-specs]');
    if (sp && chips.length) { sp.textContent = ''; chips.forEach(function (c) { var s = d.createElement('span'); s.className = 'spec'; s.textContent = c; sp.appendChild(s); }); }
    var m = root.querySelector('[data-msg]'); if (m) m.textContent = '"' + msg + '"';
    d.querySelectorAll('[data-wa-link]').forEach(function (a) {
      if (!(root.contains(a) || (root.hasAttribute('data-product') && a.closest('.stickybar')))) return;
      var u = new URL(a.href); u.searchParams.set('text', msg); a.href = u.toString(); a.setAttribute('data-ver', b.getAttribute('data-ver'));
    });
  });
  // WhatsApp click counter (only when the Node server is running)
  var api = d.querySelector('meta[name="al-api"]');
  d.addEventListener('click', function (e) {
    var a = e.target.closest('.js-wa'); if (!a || !api || api.content !== '1' || !navigator.sendBeacon) return;
    var body = JSON.stringify({ product: a.getAttribute('data-track') || '', version: a.getAttribute('data-ver') || '', lang: d.documentElement.lang, page: location.pathname });
    navigator.sendBeacon(BASE + '/api/track', new Blob([body], { type: 'application/json' }));
  });
})();
