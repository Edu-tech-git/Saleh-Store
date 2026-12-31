(function () {
  'use strict';
  // Interactive Exploded View. The markup and the part list are rendered on the server; this script
  // only does the interactive part: load the drawing when the visitor asks for it (or when the
  // section reaches the viewport), zoom the viewBox onto the chosen part, and write the detail text.
  // No WebGL, no 3D, no invented part data: every number and label comes from data/products.json.
  var root = document.querySelector('[data-exploded]');
  if (!root) return;
  var svg = root.querySelector('[data-ex-svg]');
  var img = root.querySelector('[data-ex-img]');
  var hl = root.querySelector('[data-ex-hl]');
  var openBtn = root.querySelector('[data-ex-open]');
  var resetBtn = root.querySelector('[data-ex-reset]');
  var partsBox = root.querySelector('[data-ex-parts]');
  var detail = root.querySelector('[data-ex-detail]');
  if (!svg || !img || !openBtn) return;

  var full = (root.getAttribute('data-viewbox') || '0 0 772 1200').split(/\s+/).map(Number);
  var current = full.slice();
  var frame = 0;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var wide = window.matchMedia('(min-width: 768px)');
  var loaded = false;

  function apply(v) { current = v; svg.setAttribute('viewBox', v.join(' ')); }
  function move(v) {
    if (reduce.matches) { apply(v); return; }
    cancelAnimationFrame(frame);
    var from = current.slice(), t0 = performance.now();
    function step(t) {
      var p = Math.min((t - t0) / 420, 1), e = 1 - Math.pow(1 - p, 3);
      apply(from.map(function (a, k) { return a + (v[k] - a) * e; }));
      if (p < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  }

  function load() {
    if (loaded) return;
    loaded = true;
    var src = root.getAttribute('data-src');
    if (src) img.setAttribute('href', src);
    // `hidden` is an HTMLElement property; on an <svg> it would only set an expando and leave the
    // attribute in place, so the element would stay display:none.
    svg.removeAttribute('hidden');
    openBtn.hidden = true;
    partsBox.hidden = false;
    detail.hidden = false;
    if (resetBtn) resetBtn.hidden = false;
  }

  function pick(btn) {
    var x = Number(btn.getAttribute('data-x')), y = Number(btn.getAttribute('data-y'));
    var rx = Number(btn.getAttribute('data-rx')), ry = Number(btn.getAttribute('data-ry'));
    var buttons = partsBox.querySelectorAll('[data-ex-part]');
    for (var k = 0; k < buttons.length; k++) buttons[k].setAttribute('aria-pressed', String(buttons[k] === btn));
    hl.setAttribute('cx', x); hl.setAttribute('cy', y); hl.setAttribute('rx', rx); hl.setAttribute('ry', ry);
    hl.setAttribute('opacity', '1');
    var w = Math.max(420, rx * 2 + 110), h = Math.max(350, ry * 2 + 130);
    move([
      Math.max(0, Math.min(full[2] - w, x - w / 2)),
      Math.max(0, Math.min(full[3] - h, y - h / 2)), w, h
    ]);
    var tpl = root.querySelector('template[data-ex-detail="' + btn.getAttribute('data-ex-part') + '"]');
    if (tpl && detail) {
      detail.replaceChildren(tpl.content.cloneNode(true));
      detail.hidden = false;
    }
    if (!wide.matches && svg.scrollIntoView) svg.scrollIntoView({ block: 'start', behavior: reduce.matches ? 'auto' : 'smooth' });
  }

  function reset() {
    move(full.slice());
    hl.setAttribute('opacity', '0');
    var buttons = partsBox.querySelectorAll('[data-ex-part]');
    for (var k = 0; k < buttons.length; k++) buttons[k].setAttribute('aria-pressed', 'false');
    if (detail) {
      var tpl = root.querySelector('template[data-ex-reset-detail]');
      if (tpl) { detail.replaceChildren(tpl.content.cloneNode(true)); }
    }
  }

  // On a phone the detail panel sits directly under the drawing, so a tapped part explains itself
  // without scrolling past the whole part list.
  function placeDetail() {
    if (!detail) return;
    if (wide.matches) { if (detail.parentElement !== side) side.appendChild(detail); }
    else if (detail.parentElement !== visual) visual.appendChild(detail);
  }
  var side = detail && detail.parentElement, visual = root.querySelector('.ex-visual');
  if (wide.addEventListener) wide.addEventListener('change', placeDetail);
  placeDetail();

  openBtn.addEventListener('click', function () { load(); });
  if (resetBtn) resetBtn.addEventListener('click', reset);
  partsBox.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-ex-part]');
    if (btn) pick(btn);
  });

  // Load when the section is close to the viewport, so the drawing is ready by the time it is read.
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { load(); io.disconnect(); } });
    }, { rootMargin: '300px' });
    io.observe(root);
  }
})();
