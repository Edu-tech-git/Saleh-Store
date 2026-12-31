(function () {
  'use strict';
  var d = document, raw = d.getElementById('catalog'); if (!raw) return;
  var C = JSON.parse(raw.textContent), S = C.s, items = C.items;
  var form = d.getElementById('filter-form'), q = d.getElementById('q'), sortEl = d.getElementById('sort');
  var grid = d.querySelector('[data-grid]'), cards = {}, chipsEl = d.querySelector('[data-chips]');
  var countEl = d.querySelector('[data-count]'), emptyEl = d.querySelector('[data-empty]'), fcount = d.querySelector('[data-fcount]');
  var sheet = d.getElementById('filters'), dim = d.querySelector('[data-dim]');
  grid.querySelectorAll('[data-card]').forEach(function (c) { cards[c.getAttribute('data-card')] = c; });
  var keys = ['cat', 'brand', 'cpu', 'ram', 'storage', 'gpu'];
  var labels = {};
  form.querySelectorAll('.opt').forEach(function (o) { var i = o.querySelector('input'); labels[i.name + ':' + i.value] = o.childNodes[2] ? o.textContent.replace(/\d+\s*$/, '').trim() : i.value; });

  function escSel(s) { return String(s).replace(/["\\]/g, '\\$&'); }
  function inputFor(k, v) { return form.querySelector('input[name="' + escSel(k) + '"][value="' + escSel(v) + '"]'); }
  // A facet value can arrive from a link or a redirect even when the sidebar has no box for it
  // (a category with no products, a stale link). Add the box so the filter still applies.
  function ensureInput(k, v) {
    if (inputFor(k, v)) return;
    var peer = form.querySelector('input[name="' + escSel(k) + '"]');
    var host = peer && peer.closest ? peer.closest('.fg') : null;
    var text = (C.cats && C.cats[v]) || v;
    var lab = d.createElement('label'); lab.className = 'opt';
    var inp = d.createElement('input'); inp.type = 'checkbox'; inp.name = k; inp.value = v;
    var em = d.createElement('em'); em.textContent = '0';
    lab.appendChild(inp); lab.appendChild(d.createTextNode(' ' + text + ' ')); lab.appendChild(em);
    (host || form).appendChild(lab);
    labels[k + ':' + v] = text;
  }
  // Filters normally come from the query string; also read them from the hash so a #cat=... link works.
  function params() {
    var p = new URLSearchParams(location.search);
    var h = (location.hash || '').replace(/^#/, '');
    if (h.indexOf('=') > -1) new URLSearchParams(h.replace(/^\?/, '')).forEach(function (v, k) { if (!p.has(k)) p.append(k, v); });
    return p;
  }
  function readURL() {
    var p = params();
    q.value = p.get('q') || '';
    var so = p.get('sort'); sortEl.value = so === 'name' ? 'name' : (so === 'type' ? 'type' : 'recent');
    form.querySelectorAll('input').forEach(function (i) { i.checked = false; });
    keys.forEach(function (k) {
      p.getAll(k).forEach(function (v) {
        if (!v) return;
        ensureInput(k, v);
        var i = inputFor(k, v); if (!i) return;
        i.checked = true;
        if (i.parentNode && i.parentNode.className.indexOf('off') > -1) i.parentNode.className = 'opt';
      });
    });
  }
  function state() {
    var s = { q: q.value.trim().toLowerCase(), sort: sortEl.value };
    keys.forEach(function (k) { s[k] = [].slice.call(form.querySelectorAll('input[name="' + k + '"]:checked')).map(function (i) { return i.value; }); });
    return s;
  }
  function writeURL(s) {
    var p = new URLSearchParams();
    if (q.value.trim()) p.set('q', q.value.trim());
    if (s.sort !== 'recent') p.set('sort', s.sort);
    keys.forEach(function (k) { s[k].forEach(function (v) { p.append(k, v); }); });
    var qs = p.toString(); history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
  }
  function match(it, s) {
    if (s.q && it.text.indexOf(s.q) < 0) return false;
    if (s.cat.length && s.cat.indexOf(it.cat) < 0) return false;
    if (s.brand.length && !(it.brands || [it.brand]).some(function (b) { return s.brand.indexOf(b) > -1; })) return false;
    if (s.cpu.length && s.cpu.indexOf(it.cpu) < 0) return false;
    if (s.storage.length && s.storage.indexOf(it.storage) < 0) return false;
    // RAM and graphics describe a version, not the whole product, so both have to be true of the
    // same version: 16GB with a 2GB card only matches a machine that really ships that way.
    if (s.ram.length || s.gpu.length) {
      var okVariant = it.versions.some(function (v) {
        return (!s.ram.length || s.ram.indexOf(String(v.ram)) > -1) && (!s.gpu.length || s.gpu.indexOf(v.gpu) > -1);
      });
      if (!okVariant) return false;
    }
    return true;
  }
  function apply() {
    var s = state(), shown = [];
    items.forEach(function (it) {
      var ok = match(it, s), el = cards[it.id]; if (!el) return;
      el.hidden = !ok;
      if (ok) {
        shown.push(it);
        // preselect the version the filters actually describe: the same brand, RAM and graphics.
        // A brand filter is a version filter too, so COUGAR lands on the white pad it sells, not on
        // the blue one the other brand sells.
        if (s.ram.length || s.gpu.length || s.brand.length) {
          var v = it.versions.filter(function (v) {
            return (!s.brand.length || s.brand.indexOf(v.brand) > -1) &&
                   (!s.ram.length || s.ram.indexOf(String(v.ram)) > -1) &&
                   (!s.gpu.length || s.gpu.indexOf(v.gpu) > -1);
          })[0];
          if (v) { var b = el.querySelector('.vsel button[data-ver="' + v.id + '"]'); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); }
          // The details link carries the version the filter picked, so opening the page does not
          // throw the choice away and land the customer back on the default one.
          if (v) {
            var links = el.querySelectorAll('a.p-stage, a.btn-more, h2 a, h3 a, h4 a');
            [].forEach.call(links, function (a) {
              var u = new URL(a.href, location.href); u.searchParams.set('variant', v.id); a.href = u.toString();
            });
          }
        }
      }
    });
    if (s.sort === 'type') {
      var ord = (C.typeOrder || []), pord = (C.platOrder || []);
      var rank = function (t) { var i = ord.indexOf(t); return i < 0 ? ord.length : i; };
      var prank = function (t) { var i = pord.indexOf(t); return i < 0 ? pord.length : i; };
      shown.sort(function (a, b) { return (rank(a.ty) - rank(b.ty)) || (prank(a.plat) - prank(b.plat)) || a.name.localeCompare(b.name); });
    } else {
      shown.sort(function (a, b) { return s.sort === 'name' ? a.name.localeCompare(b.name) : a.order - b.order; });
    }
    shown.forEach(function (it) { grid.appendChild(cards[it.id]); });
    var n = shown.length;
    countEl.innerHTML = '<b>' + n + '</b> ' + (n === 1 ? S.count1 : S.countN);
    emptyEl.hidden = n > 0; grid.hidden = n === 0;
    var nSel = keys.reduce(function (a, k) { return a + s[k].length; }, 0);
    fcount.textContent = nSel; fcount.hidden = nSel === 0;
    d.querySelectorAll('[data-n]').forEach(function (e) { e.textContent = n; });
    chipsEl.textContent = '';
    function chip(text, fn, clear) {
      var el = d.createElement(clear ? 'button' : 'span'); el.className = 'chip' + (clear ? ' clear' : ''); el.textContent = text;
      if (!clear) { var x = d.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', text); x.addEventListener('click', fn); el.appendChild(x); } else { el.type = 'button'; el.addEventListener('click', fn); }
      chipsEl.appendChild(el);
    }
    keys.forEach(function (k) { s[k].forEach(function (v) { chip(labels[k + ':' + v] || v, function () { form.querySelector('input[name="' + k + '"][value="' + v + '"]').checked = false; apply(); }); }); });
    // The clear button only exists when there is something to clear.
    var clearBtn = d.querySelector('[data-clear]');
    if (clearBtn) clearBtn.hidden = (nSel + (s.q ? 1 : 0)) === 0;
    // The "clear filters" link follows the same rule even when the state arrived in the URL rather
    // than from a keystroke, so a filtered link never lands on a page with no way back.
    var freset = d.querySelector('[data-freset]');
    if (freset) freset.hidden = (nSel + (s.q ? 1 : 0)) === 0;
    if (s.q) chip('“' + q.value.trim() + '”', function () { q.value = ''; apply(); });
    if (nSel + (s.q ? 1 : 0) > 1) chip(S.clear, clearAll, true);
    writeURL(s);
  }
  function clearAll() { form.querySelectorAll('input').forEach(function (i) { i.checked = false; }); q.value = ''; apply(); }
  form.addEventListener('change', apply);
  q.addEventListener('input', apply);
  sortEl.addEventListener('change', apply);
  d.getElementById('search-form').addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  d.querySelector('[data-clear]').addEventListener('click', clearAll);
  var emptyClear = d.querySelector('[data-empty-clear]');
  if (emptyClear) emptyClear.addEventListener('click', clearAll);
  var closeTimer = null, desktopMQ = window.matchMedia ? window.matchMedia('(min-width:1024px)') : null;
  function open(o) {
    clearTimeout(closeTimer);
    sheet.classList.remove('dragging');
    sheet.style.transform = '';
    dim.style.opacity = '';
    sheet.classList.toggle('open', o); dim.classList.toggle('open', o);
    d.body.style.overflow = o ? 'hidden' : '';
  }
  d.querySelector('[data-open]').addEventListener('click', function () { open(true); });
  d.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { open(false); }); });
  dim.addEventListener('click', function () { open(false); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') open(false); });

  // Drag the sheet down to close: the grab bar and the sheet header move with the finger, a short
  // drag springs back, a long or fast one dismisses. Sheet layout only (below 1024px the sidebar
  // becomes a sticky column, where dragging is off).
  function sheetMode() {
    if (desktopMQ && desktopMQ.matches) return false;
    return !!sheet && window.getComputedStyle(sheet).position === 'fixed';
  }
  var drag = { on: false, id: null, el: null, y0: 0, x0: 0, dy: 0, t0: 0, moved: false };
  function dragStart(e) {
    if (drag.on || !sheetMode() || !sheet.classList.contains('open')) return;
    if (e.target.closest && e.target.closest('button,a,input,label,select,textarea')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag.on = true; drag.id = e.pointerId; drag.el = e.currentTarget;
    drag.y0 = e.clientY; drag.x0 = e.clientX; drag.dy = 0; drag.t0 = Date.now(); drag.moved = false;
    sheet.classList.add('dragging');
    try { drag.el.setPointerCapture(e.pointerId); } catch (_) {}
  }
  function dragMove(e) {
    if (!drag.on || e.pointerId !== drag.id) return;
    var dy = e.clientY - drag.y0, dx = e.clientX - drag.x0;
    if (!drag.moved) {
      if (Math.abs(dy) < 4 && Math.abs(dx) < 4) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.4) { dragEnd(e, true); return; }
      drag.moved = true;
    }
    drag.dy = Math.max(0, dy);
    if (e.cancelable) e.preventDefault();
    sheet.style.transform = 'translateY(' + drag.dy + 'px)';
    var h = sheet.offsetHeight || 420;
    dim.style.opacity = String(Math.max(0, 1 - drag.dy / h));
  }
  function dragEnd(e, cancel) {
    if (!drag.on || (e && e.pointerId !== drag.id)) return;
    drag.on = false;
    try { if (drag.el) drag.el.releasePointerCapture(drag.id); } catch (_) {}
    sheet.classList.remove('dragging');
    dim.style.opacity = '';
    var h = sheet.offsetHeight || 420, dy = drag.dy;
    var v = dy / Math.max(1, Date.now() - drag.t0);
    var dismiss = !cancel && drag.moved && (dy > Math.min(150, h * 0.3) || (v > 0.5 && dy > 40));
    drag.dy = 0; drag.moved = false; drag.el = null;
    if (!dismiss) { sheet.style.transform = ''; return; }
    sheet.style.transform = 'translateY(100%)';
    closeTimer = setTimeout(function () { open(false); }, 200);
  }
  [d.querySelector('.grab'), d.querySelector('.sh-head')].forEach(function (h) {
    if (!h) return;
    h.addEventListener('pointerdown', dragStart);
    h.addEventListener('pointermove', dragMove);
    h.addEventListener('pointerup', dragEnd);
    h.addEventListener('pointercancel', function (e) { dragEnd(e, true); });
  });
  var hash = location.hash;
  readURL(); apply();
  if (hash === '#q') q.focus();
  if (hash === '#filters') open(true);
})();
