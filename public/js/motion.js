/* ==========================================================================
   Micro-interactions (preview build only)
   Ten movements, one file, no libraries. Every one of them is additive: the
   page keeps working with this file missing, the favourites still save with
   motion off, and nothing here sends, stores on a server, or claims a result.
   ========================================================================== */
(function () {
  'use strict';
  var d = document, w = window;
  var mq = w.matchMedia ? w.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function calm() { return !!(mq && mq.matches); }
  var hover = w.matchMedia ? w.matchMedia('(hover: hover) and (pointer: fine)').matches : false;
  function each(sel, fn, root) { [].slice.call((root || d).querySelectorAll(sel)).forEach(fn); }
  function on(el, type, fn, opts) { if (el) el.addEventListener(type, fn, opts || false); }
  function near(el, sel) { return el && el.closest ? el.closest(sel) : null; }

  /* ---------- 10. Liquid Heart, and the favourites it fills ---------- */
  // Saved on this device only. No account, no server, no cart, no order.
  var KEY = 'al-favs';
  var favs = (function () {
    try {
      var v = JSON.parse(w.localStorage.getItem(KEY) || '[]');
      return Object.prototype.toString.call(v) === '[object Array]' ? v : [];
    } catch (e) { return []; }
  })();
  function persist() { try { w.localStorage.setItem(KEY, JSON.stringify(favs)); } catch (e) {} }
  function sync() {
    each('[data-fav]', function (b) {
      var on_ = favs.indexOf(b.getAttribute('data-fav')) > -1;
      b.setAttribute('aria-pressed', on_ ? 'true' : 'false');
      var lab = b.getAttribute(on_ ? 'data-l-remove' : 'data-l-add');
      if (lab) { b.setAttribute('aria-label', lab); b.setAttribute('title', lab); }
    });
    var bar = d.querySelector('[data-fav-bar]');
    if (bar) {
      var n = favs.length;
      bar.hidden = n === 0;
      var num = bar.querySelector('[data-fav-n]'), word = bar.querySelector('[data-fav-word]');
      if (num) num.textContent = n;
      if (word) word.textContent = n === 1 ? (word.getAttribute('data-w1') || '') : (word.getAttribute('data-wn') || '');
    }
  }
  on(d, 'click', function (e) {
    var b = near(e.target, '[data-fav]');
    if (!b) return;
    e.preventDefault();
    var id = b.getAttribute('data-fav'), i = favs.indexOf(id);
    if (i > -1) favs.splice(i, 1); else favs.push(id);
    persist(); sync();
    if (!calm() && b.getAttribute('aria-pressed') === 'true') {
      b.classList.remove('mq-beat');
      void b.offsetWidth;
      b.classList.add('mq-beat');
      setTimeout(function () { b.classList.remove('mq-beat'); }, 480);
    }
  });
  sync();

  /* ---------- 2. Hold to Confirm: clearing the saved favourites ---------- */
  // Only this action. It is the one thing here that cannot be undone, and it is local to the device.
  (function () {
    var btn = d.querySelector('[data-fav-clear]');
    if (!btn) return;
    var HOLD = 900, raf = 0, t0 = 0, holding = false, finished = false;
    var done = d.querySelector('[data-fav-done]');
    function paint(p) { btn.style.setProperty('--p', p); }
    function stop() {
      if (raf) { w.cancelAnimationFrame(raf); raf = 0; }
      holding = false; t0 = 0;
      btn.classList.remove('holding');
      paint(0);
    }
    function clearAll() {
      finished = true;
      favs = []; persist(); sync();
      if (done) { done.hidden = false; }
      stop();
    }
    function tick(now) {
      if (!holding) return;
      if (!t0) t0 = now;
      var p = Math.min(100, ((now - t0) / HOLD) * 100);
      paint(p);
      if (p >= 100) { clearAll(); return; }
      raf = w.requestAnimationFrame(tick);
    }
    function start() {
      if (finished && favs.length === 0) finished = false;
      if (holding) return;
      holding = true; t0 = 0;
      btn.classList.add('holding');
      raf = w.requestAnimationFrame(tick);
    }
    on(btn, 'pointerdown', function (e) { if (e.button && e.button !== 0) return; e.preventDefault(); start(); });
    ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(function (t) { on(btn, t, stop); });
    // keyboard: press and hold Space or Enter for the same ring, released early it cancels
    on(btn, 'keydown', function (e) {
      if (e.key !== ' ' && e.key !== 'Enter' && e.key !== 'Spacebar') return;
      e.preventDefault(); start();
    });
    on(btn, 'keyup', function (e) {
      if (e.key !== ' ' && e.key !== 'Enter' && e.key !== 'Spacebar') return;
      e.preventDefault(); stop();
    });
    // a plain click must never clear anything
    on(btn, 'click', function (e) { e.preventDefault(); });
    // adding a favourite again brings the action back
    on(d, 'click', function (e) { if (near(e.target, '[data-fav]') && favs.length) { finished = false; if (done) done.hidden = true; } });
  })();

  /* ---------- 1. Toggle Squash ---------- */
  on(d, 'click', function (e) {
    if (calm()) return;
    var t = near(e.target, '.f-pill, .acc-chip, .tb, .vopt, .chip');
    if (!t) return;
    t.classList.remove('mq-squash');
    void t.offsetWidth;
    t.classList.add('mq-squash');
    setTimeout(function () { t.classList.remove('mq-squash'); }, 260);
  });

  /* ---------- 3. Magnetic Button ---------- */
  // Visual only, and only on the primary CTAs that lead into the catalogue, never on a WhatsApp link.
  (function () {
    if (calm()) return;
    each('.show-actions .btn-red, .show-all', function (el) {
      el.classList.add('mq-mag');
      var raf = 0, tx = 0, ty = 0;
      function apply() { raf = 0; el.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,0)'; }
      on(el, 'pointermove', function (e) {
        if (calm() || (e.pointerType && e.pointerType !== 'mouse')) return;
        var r = el.getBoundingClientRect();
        tx = Math.max(-6, Math.min(6, (e.clientX - (r.left + r.width / 2)) * 0.16));
        ty = Math.max(-6, Math.min(6, (e.clientY - (r.top + r.height / 2)) * 0.16));
        el.classList.add('mq-mag-on');
        if (!raf) raf = w.requestAnimationFrame(apply);
      });
      // A pointerleave can land in the same frame as the last move. Cancel the queued frame and
      // clear the transform, otherwise the button stays nudged after the pointer has gone.
      function rest() {
        if (raf) { w.cancelAnimationFrame(raf); raf = 0; }
        tx = 0; ty = 0;
        el.classList.remove('mq-mag-on');
        el.style.transform = '';
      }
      ['pointerleave', 'pointercancel', 'blur'].forEach(function (t) { on(el, t, rest); });
    });
  })();

  /* ---------- 4. Tab Pill Glide ---------- */
  (function () {
    ['.show-picks', '.acc-filters'].forEach(function (sel) {
      var g = d.querySelector(sel);
      if (!g) return;
      var pill = d.createElement('span');
      pill.className = 'mq-glide mq-glide-idle';
      pill.setAttribute('aria-hidden', 'true');
      g.appendChild(pill);
      function active() { return g.querySelector('[aria-selected="true"], [aria-pressed="true"]'); }
      function place(animate) {
        var a = active();
        if (!a) { pill.classList.add('mq-glide-idle'); return; }
        var gr = g.getBoundingClientRect(), r = a.getBoundingClientRect();
        if (!r.width) { pill.classList.add('mq-glide-idle'); return; }
        pill.classList.remove('mq-glide-idle');
        var jump = !animate || calm();
        if (jump) pill.style.transition = 'none';
        pill.style.left = (r.left - gr.left + g.scrollLeft) + 'px';
        pill.style.top = (r.top - gr.top) + 'px';
        pill.style.width = r.width + 'px';
        pill.style.height = r.height + 'px';
        if (jump) { void pill.offsetWidth; pill.style.transition = ''; }
      }
      on(g, 'click', function () { setTimeout(function () { place(true); }, 30); });
      on(g, 'change', function () { setTimeout(function () { place(true); }, 30); });
      on(w, 'resize', function () { place(false); });
      on(w, 'load', function () { place(false); });
      place(false);
      setTimeout(function () { place(false); }, 350);
    });
  })();

  /* ---------- 5. Skeleton Handoff ---------- */
  // The placeholder is exactly the size of the box the image already reserves, so nothing moves.
  (function () {
    each('.p-stage', function (st) {
      var img = st.querySelector('img');
      if (!img) return;
      function done() {
        st.classList.remove('mq-wait');
        st.classList.add('mq-in');
        setTimeout(function () { st.classList.remove('mq-in'); }, 420);
      }
      if (img.complete && img.naturalWidth) return;
      st.classList.add('mq-wait');
      // the listener goes on before the state is read, so an image that finishes in between is not missed
      on(img, 'load', done);
      on(img, 'error', done);
      if (img.complete) done();
    });
  })();

  /* ---------- 6. Button to Progress ---------- */
  // The only real wait on the site: Google's map frame. Taken in the capture phase so the button
  // shows the wait instead of vanishing; the map appears only when the frame has actually loaded.
  (function () {
    if (!d.querySelector('[data-map-open]')) return;
    on(d, 'click', function (e) {
      var b = near(e.target, '[data-map-open]');
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      var wrap = b.parentNode;
      if (!wrap || !wrap.getAttribute) return;
      var src = wrap.getAttribute('data-map-src');
      if (!src) return;
      if (b.getAttribute('aria-busy') === 'true') return;
      var label = (b.textContent || '').trim();
      b.classList.add('mq-loading');
      b.setAttribute('aria-busy', 'true');
      var bar = d.createElement('span');
      bar.className = 'mq-bar';
      bar.setAttribute('aria-hidden', 'true');
      b.appendChild(bar);
      var f = d.createElement('iframe');
      f.className = 'map';
      f.src = src;
      f.width = 600; f.height = 450;
      f.title = wrap.getAttribute('data-map-title') || '';
      f.setAttribute('loading', 'eager');
      f.setAttribute('allowfullscreen', '');
      f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      f.style.opacity = '0';
      var settled = false;
      function show() {
        if (settled) return;
        settled = true;
        wrap.textContent = '';
        if (!calm()) f.style.transition = 'opacity .3s';
        f.style.opacity = '1';
        wrap.appendChild(f);
        // A frame can fire load and still paint nothing when the request was blocked. Keep a real
        // route to the place beside the map, so a blank frame is never a dead end and never reads as
        // a map that worked.
        var direct = d.querySelector('a.c-card[href*="maps"]');
        var link = d.createElement('a');
        link.className = 'map-fallback';
        link.href = direct ? direct.getAttribute('href') : '';
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = label;
        if (link.href) wrap.appendChild(link);
      }
      // A map that never loads is a failure, not a wait that ended. Put the button back, drop the
      // progress bar, and leave the address card below as the route that always works.
      function fail() {
        if (settled) return;
        settled = true;
        if (f.parentNode) f.parentNode.removeChild(f);
        if (bar.parentNode) bar.parentNode.removeChild(bar);
        b.classList.remove('mq-loading');
        b.removeAttribute('aria-busy');
        b.classList.add('mq-map-failed');
      }
      on(f, 'load', show);
      on(f, 'error', fail);
      setTimeout(function () { if (!settled) fail(); }, 12000);
      wrap.insertBefore(f, b.nextSibling);
    }, true);
  })();

  /* ---------- 7. Origin-aware Menu ---------- */
  // Every popup grows from the control that opened it, in either direction.
  (function () {
    var OPENERS = '.menu-btn, [data-open], [data-qv], [data-wa-choose], [data-acc-open]';
    var PANELS = ['#drawer', '#filters', '#qv', '#wa-choose', '#acc-filters'];
    on(d, 'click', function (e) {
      var op = near(e.target, OPENERS);
      if (!op) return;
      setTimeout(function () {
        // One click opens one panel. aria-controls names it; anything else on screen is unrelated and
        // must not inherit the origin, or the sheet animates out of the wrong element.
        var target = null;
        var id = op.getAttribute && op.getAttribute('aria-controls');
        if (id) target = d.getElementById(id);
        if (!target) {
          target = PANELS.map(function (sel) { return d.querySelector(sel); }).filter(function (p) {
            return p && !p.hidden;
          })[0] || null;
        }
        PANELS.forEach(function (sel) {
          var p = d.querySelector(sel);
          if (!p) return;
          if (p !== target) { p.classList.remove('mq-origin'); return; }
          var pr = p.getBoundingClientRect();
          if (!pr.width) return;
          var br = op.getBoundingClientRect();
          var ox = ((br.left + br.width / 2) - pr.left) / pr.width * 100;
          var oy = ((br.top + br.height / 2) - pr.top) / pr.height * 100;
          p.style.setProperty('--mq-ox', Math.max(0, Math.min(100, ox)).toFixed(1) + '%');
          p.style.setProperty('--mq-oy', Math.max(0, Math.min(100, oy)).toFixed(1) + '%');
          p.classList.remove('mq-origin');
          void p.offsetWidth;
          if (!calm()) p.classList.add('mq-origin');
        });
      }, 0);
    }, true);
  })();

  /* ---------- 8. Search Expand ---------- */
  (function () {
    var form = d.querySelector('form.search') || d.getElementById('search-form');
    if (!form) return;
    var input = form.querySelector('input');
    if (!input) return;
    on(input, 'focus', function () { form.classList.add('mq-expand'); });
    on(input, 'blur', function () { if (!input.value) form.classList.remove('mq-expand'); });
    on(input, 'keydown', function (e) { if (e.key === 'Escape') { form.classList.remove('mq-expand'); input.blur(); } });
  })();

  /* ---------- 9. Velocity Tilt ---------- */
  // Two degrees at most, no scale, so the photo and the price stay readable.
  (function () {
    if (calm()) return;
    each('.p-card', function (card) {
      card.classList.add('mq-tilt');
      var raf = 0, rx = 0, ry = 0;
      function apply() { raf = 0; card.style.transform = 'perspective(760px) rotateX(' + ry.toFixed(2) + 'deg) rotateY(' + rx.toFixed(2) + 'deg)'; }
      function move(x, y) {
        if (calm()) return;
        var r = card.getBoundingClientRect();
        if (!r.width || !r.height) return;
        rx = Math.max(-2, Math.min(2, ((x - r.left) / r.width - .5) * 3.4));
        ry = Math.max(-2, Math.min(2, -((y - r.top) / r.height - .5) * 3.4));
        card.classList.add('mq-tilt-on');
        if (!raf) raf = w.requestAnimationFrame(apply);
      }
      function reset() {
        if (raf) { w.cancelAnimationFrame(raf); raf = 0; }
        rx = 0; ry = 0;
        card.classList.remove('mq-tilt-on');
        card.style.transform = '';
      }
      on(card, 'pointermove', function (e) { if (!e.pointerType || e.pointerType === 'mouse') move(e.clientX, e.clientY); });
      on(card, 'pointerleave', reset);
      on(card, 'pointercancel', reset);
      on(w, 'blur', reset);
      on(card, 'touchmove', function (e) { var t = e.touches[0]; if (t) move(t.clientX, t.clientY); }, { passive: true });
      on(card, 'touchend', reset);
      on(card, 'touchcancel', reset);
    });
  })();
})();
