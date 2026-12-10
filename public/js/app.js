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
  var cn = navigator.connection || {};
  var save = !!cn.saveData, slow = /(^|-)2g$/.test(cn.effectiveType || '');
  // The video element is the largest paint on the page, so on a slow or metered connection it is what
  // makes the hero arrive late. Default to the video and skip it only when the browser positively
  // reports a weak link (2g/3g, data saver, or a downlink clearly under 1.5Mbps); an unknown
  // connection, which is every iPhone, keeps the video. The poster still paints first either way.
  var weakNet = save || /(^|-)(2g|3g)$/.test(cn.effectiveType || '') || (typeof cn.downlink === 'number' && cn.downlink > 0 && cn.downlink < 1.5);
  var videoOk = !reduce && !weakNet;
  // Reduced-motion: no video is attached (saveData and slow links still play, with the small file), the poster <img class="bgvid"> stays visible (never blank).
  var vids = [];
  function kick(v) {
    if (!v || !v.__on) return;
    if (v.ended) { try { v.currentTime = 0; } catch (_) {} }
    if (v.paused || v.ended) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  }
  function kickAll() { vids.forEach(kick); }
  function attach(el) {
    if (el.__v || !videoOk) return; el.__v = 1;
    var kind = el.getAttribute('data-vid'), big = window.innerWidth > 900 && !save && !slow;
    var base = BASE + '/video/' + (kind === 'hero' ? 'hero' : 'flame') + '-' + (big ? 'lg' : 'sm') + '.mp4';
    var v = d.createElement('video');
    v.className = 'bgvid'; v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.autoplay = true;
    v.controls = false; v.disablePictureInPicture = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
    v.setAttribute('aria-hidden', 'true'); v.setAttribute('tabindex', '-1'); v.preload = 'auto';
    v.src = base;
    var img = el.querySelector('img.bgvid');
    if (img) v.poster = img.currentSrc || img.src;
    if (img) img.after(v); else el.prepend(v);
    v.__on = 1; vids.push(v);
    v.addEventListener('ended', function () { try { v.currentTime = 0; } catch (_) {} kick(v); });
    v.addEventListener('pause', function () { if (!d.hidden && !v.ended) setTimeout(function () { if (!d.hidden) kick(v); }, 50); });
    v.addEventListener('stalled', function () { kick(v); });
    v.addEventListener('suspend', function () { if (v.paused) kick(v); });
    v.addEventListener('canplay', function () { kick(v); });
    kick(v);
  }
  d.addEventListener('visibilitychange', function () { if (!d.hidden) kickAll(); });
  window.addEventListener('focus', kickAll);
  window.addEventListener('pageshow', kickAll);
  window.addEventListener('online', kickAll);
  ['touchstart', 'click', 'scroll'].forEach(function (t) { d.addEventListener(t, kickAll, { passive: true, once: true }); });
  // The poster <img> is the element that paints first on every page, so the video is only attached
  // once the page has fully loaded (images and fonts done). It never competes with the LCP image.
  var started = false;
  function startVids() {
    if (started || !('IntersectionObserver' in window)) return;
    started = true;
    var els = d.querySelectorAll('[data-vid]');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { attach(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '300px' });
    els.forEach(function (e) { io.observe(e); });
  }
  if (d.readyState === 'complete') setTimeout(startVids, 250);
  else d.addEventListener('load', function () { setTimeout(startVids, 250); });
  // safety net: if the load event stalls on a slow resource, the hero still gets its video
  setTimeout(startVids, 6000);
  // version selector (card + product page)
  d.addEventListener('click', function (e) {
    var b = e.target.closest('.vsel button'); if (!b) return;
    var root = b.closest('[data-card],[data-product]'); if (!root) return;
    root.querySelectorAll('.vsel button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    var msg = b.getAttribute('data-msg'), chips = [];
    try { chips = JSON.parse(b.getAttribute('data-chips')); } catch (_) {}
    var pic = b.getAttribute('data-img'), st = root.querySelector('.p-stage img');
    if (pic && st) { st.src = pic; st.srcset = b.getAttribute('data-imgset') || ''; }
    var sp = root.querySelector('[data-specs]');
    if (sp && chips.length) { sp.textContent = ''; chips.forEach(function (c) { var s = d.createElement('span'); s.className = 'spec'; s.textContent = c; sp.appendChild(s); }); }
    d.querySelectorAll('[data-wa-link]').forEach(function (a) {
      if (!(root.contains(a) || (root.hasAttribute('data-product') && a.closest('.stickybar')))) return;
      var u = new URL(a.href); u.searchParams.set('text', msg); a.href = u.toString(); a.setAttribute('data-ver', b.getAttribute('data-ver'));
    });
  });
  // WhatsApp chooser: the hero button opens a small sheet with sales and repairs
  var ws = d.getElementById('wa-choose'), wb = d.querySelector('[data-wa-choose]');
  if (ws && wb) {
    var back = null;
    var wclose = function () {
      ws.hidden = true; d.body.classList.remove('wa-open');
      wb.setAttribute('aria-expanded', 'false');
      if (back && back.focus) back.focus();
    };
    wb.addEventListener('click', function () {
      back = d.activeElement; ws.hidden = false; d.body.classList.add('wa-open');
      wb.setAttribute('aria-expanded', 'true');
      var first = ws.querySelector('a,button'); if (first) first.focus();
    });
    ws.addEventListener('click', function (e) { if (e.target.closest('[data-wa-close]')) wclose(); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !ws.hidden) wclose(); });
    ws.querySelectorAll('a[href^="https://wa.me/"]').forEach(function (l) {
      l.addEventListener('click', function () { setTimeout(wclose, 250); });
    });
  }
  // WhatsApp click counter (only when the Node server is running)
  var api = d.querySelector('meta[name="al-api"]');
  d.addEventListener('click', function (e) {
    var a = e.target.closest('.js-wa'); if (!a || !api || api.content !== '1' || !navigator.sendBeacon) return;
    var body = JSON.stringify({ product: a.getAttribute('data-track') || '', version: a.getAttribute('data-ver') || '', lang: d.documentElement.lang, page: location.pathname });
    navigator.sendBeacon(BASE + '/api/track', new Blob([body], { type: 'application/json' }));
  });
})();

// Product rails: the row scrolls natively (swipe on a phone) and the arrows move it one screen at a
// time on a wide screen, where there is no finger to swipe with. Arrows hide at the ends.
(function () {
  var d = document;
  function state() {
    var wraps = d.querySelectorAll('.rail-wrap');
    for (var i = 0; i < wraps.length; i++) {
      var w = wraps[i], r = w.querySelector('[data-rail]'), pv = w.querySelector('.rail-btn.prev'), nx = w.querySelector('.rail-btn.next');
      if (!r || !pv || !nx) continue;
      var max = r.scrollWidth - r.clientWidth, pos = Math.abs(r.scrollLeft);
      var atStart = pos < 4, atEnd = max <= 4 || pos > max - 4;
      if (pv.disabled !== atStart) pv.disabled = atStart;
      if (nx.disabled !== atEnd) nx.disabled = atEnd;
    }
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.rail-btn') : null;
    if (!b) return;
    var w = b.closest('.rail-wrap'), r = w && w.querySelector('[data-rail]');
    if (!r) return;
    var card = r.querySelector('.p-card');
    var step = card ? card.getBoundingClientRect().width + 18 : Math.round(r.clientWidth * 0.8);
    var pages = Math.max(1, Math.floor(r.clientWidth / step));
    var dir = b.classList.contains('next') ? 1 : -1;
    if (getComputedStyle(r).direction === 'rtl') dir = -dir;
    r.scrollBy({ left: dir * step * pages, behavior: 'smooth' });
    setTimeout(state, 420);
  });
  d.addEventListener('scroll', state, true);
  window.addEventListener('resize', state);
  window.addEventListener('load', function () { setTimeout(state, 400); });
  if (d.readyState !== 'loading') state(); else d.addEventListener('DOMContentLoaded', state);
})();
