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
    sortEl.value = p.get('sort') === 'name' ? 'name' : 'new';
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
    if (s.sort !== 'new') p.set('sort', s.sort);
    keys.forEach(function (k) { s[k].forEach(function (v) { p.append(k, v); }); });
    var qs = p.toString(); history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
  }
  function match(it, s) {
    if (s.q && it.text.indexOf(s.q) < 0) return false;
    if (s.cat.length && s.cat.indexOf(it.cat) < 0) return false;
    if (s.brand.length && s.brand.indexOf(it.brand) < 0) return false;
    if (s.cpu.length && s.cpu.indexOf(it.cpu) < 0) return false;
    if (s.storage.length && s.storage.indexOf(it.storage) < 0) return false;
    if (s.ram.length && !it.ram.some(function (r) { return s.ram.indexOf(String(r)) > -1; })) return false;
    if (s.gpu.length && !it.gpu.some(function (g) { return s.gpu.indexOf(g) > -1; })) return false;
    return true;
  }
  function apply() {
    var s = state(), shown = [];
    items.forEach(function (it) {
      var ok = match(it, s), el = cards[it.id]; if (!el) return;
      el.hidden = !ok;
      if (ok) {
        shown.push(it);
        // preselect the version that matches the chosen RAM / graphics
        if (s.ram.length || s.gpu.length) {
          var v = it.versions.filter(function (v) { return (!s.ram.length || s.ram.indexOf(String(v.ram)) > -1) && (!s.gpu.length || s.gpu.indexOf(v.gpu) > -1); })[0];
          if (v) { var b = el.querySelector('.vsel button[data-ver="' + v.id + '"]'); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); }
        }
      }
    });
    shown.sort(function (a, b) { return s.sort === 'name' ? a.name.localeCompare(b.name) : a.order - b.order; });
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
  function open(o) { sheet.classList.toggle('open', o); dim.classList.toggle('open', o); d.body.style.overflow = o ? 'hidden' : ''; }
  d.querySelector('[data-open]').addEventListener('click', function () { open(true); });
  d.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { open(false); }); });
  dim.addEventListener('click', function () { open(false); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') open(false); });
  var hash = location.hash;
  readURL(); apply();
  if (hash === '#q') q.focus();
  if (hash === '#filters') open(true);
})();
