(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); }, state = null, editing = null;
  function api(method, url, body, raw) {
    return fetch(url, { method: method, headers: Object.assign({ 'X-Requested-With': 'fetch' }, raw ? {} : { 'Content-Type': 'application/json' }), body: body === undefined ? undefined : (raw ? body : JSON.stringify(body)) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j; return j; }); });
  }
  function el(tag, text, cls) { var e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; }
  function load() {
    api('GET', '/api/admin/state').then(function (s) { state = s; draw(); });
  }
  function draw() {
    var l = $('list'); l.textContent = '';
    state.products.forEach(function (p) {
      var row = el('div', '', 'item'); row.appendChild(el('b', p.name + (p.published === false ? ' (مخفي)' : '')));
      var e = el('button', 'تعديل', 'ghost'); e.onclick = function () { edit(p); };
      var t = el('button', p.published === false ? 'نشر' : 'إخفاء', 'ghost'); t.onclick = function () { p.published = p.published === false; save(p); };
      var d = el('button', 'حذف', 'del'); d.onclick = function () { if (confirm('حذف ' + p.name + '؟')) api('DELETE', '/api/admin/products/' + p.id).then(load); };
      [e, t, d].forEach(function (b) { row.appendChild(b); }); l.appendChild(row);
    });
    var s = state.site; $('email').value = s.email; $('fb').value = s.facebook || '';
    $('p0d').value = s.phones[0].display; $('p0w').value = s.phones[0].wa; $('p1d').value = s.phones[1].display; $('p1w').value = s.phones[1].wa;
    var c = state.clicks, box = $('clicks'); box.textContent = '';
    box.appendChild(el('p', 'الإجمالي: ' + c.total));
    var tb = el('table'); Object.keys(c.byProduct).forEach(function (k) { var tr = el('tr'); tr.appendChild(el('td', k)); tr.appendChild(el('td', String(c.byProduct[k].total))); tr.appendChild(el('td', JSON.stringify(c.byProduct[k].byVersion))); tb.appendChild(tr); });
    box.appendChild(tb);
  }
  function edit(p, isNew) { editing = isNew ? null : p.id; $('editor').hidden = false; $('etitle').textContent = isNew ? 'إضافة منتج' : p.name; $('json').value = JSON.stringify(p, null, 2); $('msg').textContent = ''; $('editor').scrollIntoView(); }
  function save(p) {
    var req = editing || (p && state.products.some(function (x) { return x.id === p.id; })) ? api('PUT', '/api/admin/products/' + (editing || p.id), p) : api('POST', '/api/admin/products', p);
    return req.then(function () { $('msg').textContent = 'تم الحفظ'; $('editor').hidden = true; load(); }).catch(function (e) { $('msg').textContent = (e.errors || [e.error]).join(' | '); });
  }
  $('save').onclick = function () { var p; try { p = JSON.parse($('json').value); } catch (e) { $('msg').textContent = 'JSON غير صالح'; return; } save(p); };
  $('cancel').onclick = function () { $('editor').hidden = true; };
  $('new').onclick = function () { var p = JSON.parse(JSON.stringify(state.products[0])); p.id = p.slug = 'new-product-' + Date.now().toString(36); p.name = 'New product'; edit(p, true); };
  $('file').onchange = function () { var f = this.files[0]; if (!f) return; f.arrayBuffer().then(function (b) { return api('POST', '/api/admin/upload', b, true); }).then(function (r) { $('up').textContent = r.path; }).catch(function (e) { $('up').textContent = e.error || 'failed'; }); };
  $('saveSite').onclick = function () {
    api('PUT', '/api/admin/site', { email: $('email').value, facebook: $('fb').value, phones: [{ display: $('p0d').value, wa: $('p0w').value }, { display: $('p1d').value, wa: $('p1w').value }] })
      .then(function () { $('smsg').textContent = 'تم الحفظ'; load(); }).catch(function (e) { $('smsg').textContent = e.error || 'خطأ'; });
  };
  load();
})();
