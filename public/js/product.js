(function () {
  'use strict';
  // Product photo viewer: stage (arrows, counter, thumbnails, swipe) plus a modal that opens the
  // full-size photo with pinch / wheel zoom, keyboard and a focus trap.
  // Works in both directions: in RTL the sequence runs right to left, so a rightward swipe is "next".
  var g = document.querySelector('[data-gallery]');
  if (!g) return;
  var main = g.querySelector('[data-main]');
  // The thumbnails are grouped by kind (real unit photos, then model illustrations), so their order
  // in the page is not the order of the photo list. Sort by the index each one carries, and every
  // other use of `thumbs[i]` stays in step with the product's image array.
  var thumbs = [].slice.call(g.querySelectorAll('[data-thumb]')).sort(function (a, b) {
    return Number(a.getAttribute('data-thumb')) - Number(b.getAttribute('data-thumb'));
  });
  var counter = g.querySelector('[data-count]');
  var rtl = document.documentElement.dir === 'rtl';
  var i = 0;
  if (!main || !thumbs.length) return;
  // Open on the photo that belongs to the version named in the address, so a shared or reloaded link
  // starts on the colour the customer picked instead of the default one.
  var wantVar = new URLSearchParams(location.search).get('variant');
  if (wantVar) {
    var startAt = -1;
    for (var k = 0; k < thumbs.length; k++) if (thumbs[k].getAttribute('data-var') === wantVar) { startAt = k; break; }
    if (startAt > -1) i = startAt;
  }

  // Which version (colour, model) the picker currently has, kept here so the gallery can never sit
  // on one colour's photo while the buttons and the WhatsApp message still say another.
  var vsel = document.querySelector('.pp .vsel') || document.querySelector('.vsel');
  function variantButton(id) {
    if (!vsel || !id) return null;
    return vsel.querySelector('button[data-ver="' + id + '"]');
  }
  function currentVariant() {
    var on = vsel && vsel.querySelector('button[aria-pressed="true"]');
    return on ? on.getAttribute('data-ver') : '';
  }
  function paint() {
    var t = thumbs[i];
    // Moving the gallery onto a photo that belongs to another version selects that version, so the
    // photo, the counter, the thumbnails, the chips and the order message stay one state.
    var owner = t.getAttribute('data-var');
    if (owner && owner !== currentVariant()) {
      var vb = variantButton(owner);
      if (vb) vb.click();
    }
    main.src = t.getAttribute('data-src');
    main.alt = t.getAttribute('data-alt');
    // A browser keeps painting the previous srcset candidate when only src changes, so swap both.
    var ss = t.getAttribute('data-srcset');
    if (ss) main.setAttribute('srcset', ss); else main.removeAttribute('srcset');
    for (var k = 0; k < thumbs.length; k++) thumbs[k].setAttribute('aria-current', k === i ? 'true' : 'false');
    if (counter) counter.textContent = (i + 1) + ' / ' + thumbs.length;
    if (lbCount) lbCount.textContent = (i + 1) + ' / ' + thumbs.length;
    // Only the viewer that is actually on screen needs the full-size file; while it is closed the
    // image element stays empty so opening a product page never fetches it.
    if (lbImg && !lb.hidden) { lbImg.src = t.getAttribute('data-src'); lbImg.alt = t.getAttribute('data-alt'); resetZoom(); }
  }
  function show(n) {
    if (!thumbs.length) return;
    i = ((n % thumbs.length) + thumbs.length) % thumbs.length;
    paint();
  }

  thumbs.forEach(function (t, k) { t.addEventListener('click', function () { show(k); }); });

  var L = g.querySelector('[data-dir="l"]'), R = g.querySelector('[data-dir="r"]');
  if (L) L.addEventListener('click', function () { show(i + (rtl ? 1 : -1)); });
  if (R) R.addEventListener('click', function () { show(i + (rtl ? -1 : 1)); });

  // Swipe on the stage. touch-action:pan-y in CSS keeps the page's vertical scroll working, and the
  // handler only acts when the gesture is clearly horizontal.
  var start = null, dragged = false;
  main.addEventListener('pointerdown', function (e) {
    dragged = false;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
  });
  main.addEventListener('pointermove', function (e) {
    if (!start || e.pointerId !== start.id) return;
    if (Math.abs(e.clientX - start.x) > 8) start.moved = true;
  });
  main.addEventListener('pointerup', function (e) {
    if (!start || e.pointerId !== start.id) return;
    var dx = e.clientX - start.x, dy = e.clientY - start.y;
    start = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    // RTL: the next photo sits to the left of the current one, so a rightward drag brings it in.
    var forward = rtl ? dx > 0 : dx < 0;
    show(i + (forward ? 1 : -1));
    dragged = true;
  });
  main.addEventListener('pointercancel', function () { start = null; });

  // ----- modal -----
  var lb = document.querySelector('[data-lb]');
  if (!lb) return;
  var lbImg = lb.querySelector('[data-lb-img]');
  var lbCount = lb.querySelector('[data-lb-count]');
  var lbStage = lb.querySelector('[data-lb-stage]');
  var opener = null, zoom = 1, tx = 0, ty = 0, pinch = null, drag = null;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  function applyZoom() {
    lbImg.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + zoom + ')';
    lbImg.style.cursor = zoom > 1 ? 'grab' : 'zoom-in';
  }
  function resetZoom() { zoom = 1; tx = 0; ty = 0; applyZoom(); }
  function zoomBy(f, cx, cy) {
    var next = Math.min(4, Math.max(1, zoom * f));
    if (next === zoom) return;
    // Keep the point under the finger / cursor in place while scaling.
    var r = lbStage.getBoundingClientRect();
    var px = (cx == null ? r.width / 2 : cx - r.left) - r.width / 2;
    var py = (cy == null ? r.height / 2 : cy - r.top) - r.height / 2;
    var k = next / zoom;
    tx = px - k * (px - tx);
    ty = py - k * (py - ty);
    zoom = next;
    if (zoom === 1) { tx = 0; ty = 0; }
    applyZoom();
  }

  function focusables() { return [].slice.call(lb.querySelectorAll('button:not([disabled])')); }

  function open() {
    // Return focus where it came from. A tap on the photo leaves focus on the body, so in that case
    // the zoom button is the honest place to go back to.
    opener = document.activeElement && document.activeElement !== document.body ? document.activeElement : zoomBtn;
    lb.hidden = false;
    lb.setAttribute('aria-hidden', 'false');
    if (lbImg) { var t = thumbs[i]; lbImg.src = t.getAttribute('data-src'); lbImg.alt = t.getAttribute('data-alt'); resetZoom(); }
    document.documentElement.classList.add('lb-open');
    paint();
    (lb.querySelector('[data-lb-close]') || lb).focus();
  }
  function close() {
    lb.hidden = true;
    lb.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('lb-open');
    lbImg.removeAttribute('src');
    resetZoom();
    if (opener && opener.focus) opener.focus();
  }

  lb.querySelector('[data-lb-close]').addEventListener('click', close);
  lb.querySelector('[data-lb-in]').addEventListener('click', function () { zoomBy(1.5); });
  lb.querySelector('[data-lb-out]').addEventListener('click', function () { zoomBy(1 / 1.5); });
  lb.querySelector('[data-lb-reset]').addEventListener('click', resetZoom);
  lb.querySelector('[data-lb-prev]').addEventListener('click', function () { show(i - 1); });
  lb.querySelector('[data-lb-next]').addEventListener('click', function () { show(i + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target === lbStage) close(); });

  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      var step = e.key === 'ArrowRight' ? 1 : -1;
      if (rtl) step = -step;
      show(i + step);
      return;
    }
    if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomBy(1.5); return; }
    if (e.key === '-') { e.preventDefault(); zoomBy(1 / 1.5); return; }
    if (e.key === '0') { e.preventDefault(); resetZoom(); return; }
    if (e.key === 'Tab') {
      // Keep Tab inside the dialog while it is open.
      var f = focusables();
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // Wheel zoom on desktop, only inside the modal.
  lbStage.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaY) < 2) return;
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY);
  }, { passive: false });

  // Pointer gestures: one finger pans when zoomed, two fingers pinch to zoom.
  lbStage.addEventListener('pointerdown', function (e) {
    lbStage.setPointerCapture(e.pointerId);
    if (pinch) { pinch.points[e.pointerId] = { x: e.clientX, y: e.clientY }; return; }
    if (zoom > 1) { drag = { x: e.clientX, y: e.clientY, tx: tx, ty: ty, id: e.pointerId }; }
    else { pinch = { points: {} }; pinch.points[e.pointerId] = { x: e.clientX, y: e.clientY }; }
  });
  lbStage.addEventListener('pointermove', function (e) {
    if (drag && drag.id === e.pointerId) {
      tx = drag.tx + (e.clientX - drag.x);
      ty = drag.ty + (e.clientY - drag.y);
      applyZoom();
      return;
    }
    if (!pinch) return;
    if (!pinch.points[e.pointerId]) { pinch.points[e.pointerId] = { x: e.clientX, y: e.clientY }; return; }
    var ids = Object.keys(pinch.points);
    var prev = pinch.points[e.pointerId];
    pinch.points[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (ids.length >= 2) {
      var other = pinch.points[ids[0] === e.pointerId ? ids[1] : ids[0]];
      var before = Math.hypot(prev.x - other.x, prev.y - other.y);
      var after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (before > 4 && after > 4) zoomBy(after / before, (e.clientX + other.x) / 2, (e.clientY + other.y) / 2);
    }
  });
  function endPointer(e) {
    if (drag && drag.id === e.pointerId) drag = null;
    if (pinch) {
      delete pinch.points[e.pointerId];
      if (!Object.keys(pinch.points).length) pinch = null;
    }
  }
  lbStage.addEventListener('pointerup', endPointer);
  lbStage.addEventListener('pointercancel', endPointer);

  var zoomBtn = g.querySelector('[data-zoom]');
  if (zoomBtn) zoomBtn.addEventListener('click', open);
  main.addEventListener('click', function () {
    // A drag that changed photo must not also open the modal.
    if (dragged) { dragged = false; return; }
    open();
  });
  lbImg.addEventListener('dblclick', function (e) { if (zoom > 1) resetZoom(); else zoomBy(2, e.clientX, e.clientY); });

  paint();
})();

// Section nav: keeps the pill for the block the reader is in lit while the page scrolls. A scroll
// handler rather than an observer: with blocks of very different heights the observer's ratios were
// jumping back to the first section, while "the last heading that has passed the top" is exact.
(function () {
  var nav = document.querySelector('.p-nav');
  if (!nav) return;
  var links = [].slice.call(nav.querySelectorAll('a'));
  var map = {}, secs = [];
  links.forEach(function (a) {
    var id = a.getAttribute('href').slice(1), el = document.getElementById(id);
    if (el) { map[id] = a; secs.push(el); }
  });
  if (!secs.length) return;
  function set(id) {
    links.forEach(function (a) {
      var on = a === map[id];
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  var tick = false;
  function update() {
    tick = false;
    var cur = secs[0];
    for (var i = 0; i < secs.length; i++) if (secs[i].getBoundingClientRect().top <= 150) cur = secs[i];
    set(cur.id);
  }
  function onScroll() { if (!tick) { tick = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  links.forEach(function (a) { a.addEventListener('click', function () { set(a.getAttribute('href').slice(1)); }); });
  update();
})();
