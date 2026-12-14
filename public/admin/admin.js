/* لوحة التحكم: صفحة ساكنة بتتكلم مع جيت هاب مباشرة.
   كلمة السر سدّ للطريق. اللي بيمنع أي تعديل فعلاً هو التوكن اللي في المتصفح. */
(function () {
  'use strict';
  var OWNER = 'Edu-tech-git', REPO = 'Saleh-Store', BRANCH = 'main';
  // __GH_API__ is only set by the local test harness; in production this is the real API.
  var API = window.__GH_API__ || ('https://api.github.com/repos/' + OWNER + '/' + REPO);
  var F_PRODUCTS = 'data/products.json', F_SITE = 'data/site.json', F_ARTICLES = 'data/articles.json';
  // sha256 of the shop password. The page only ever holds the hash, never the password.
  var PW_HASH = '977606c0b46d3c3df50e5d5c9f2c2f13731a499521b32539008f88f9ec7007fb';

  var $ = function (id) { return document.getElementById(id); };
  var state = { products: null, sha: null, site: null, siteSha: null, editing: null, token: null, exp: null };

  // ---------- helpers ----------
  function b64enc(str) { return btoa(unescape(encodeURIComponent(str))); }
  function b64dec(str) { return decodeURIComponent(escape(atob(String(str).replace(/\s/g, '')))); }
  function b64bin(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s); }
  async function sha256hex(s) {
    var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return [].map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  function money(n) { return n == null || n === '' ? 'من غير سعر' : Number(n).toLocaleString('en-US') + ' ج.م'; }

  // ---------- github ----------
  function hdrs() { return { Authorization: 'Bearer ' + state.token, Accept: 'application/vnd.github+json' }; }
  async function gh(method, path, body) {
    var r = await fetch(API + path, { method: method, headers: hdrs(), body: body ? JSON.stringify(body) : undefined });
    if (r.status === 401) { var e = new Error('token'); e.code = 401; throw e; }
    var j = await r.json().catch(function () { return {}; });
    if (!r.ok) { var err = new Error(j.message || ('HTTP ' + r.status)); err.code = r.status; throw err; }
    return j;
  }
  async function readFile(path) {
    var j = await gh('GET', '/contents/' + path + '?ref=' + BRANCH);
    return { text: b64dec(j.content), sha: j.sha };
  }
  async function writeFile(path, text, message, sha) {
    return gh('PUT', '/contents/' + path, { message: message, content: b64enc(text), sha: sha, branch: BRANCH });
  }
  async function writeBinary(path, bytes, message, sha) {
    var body = { message: message, content: b64bin(bytes), branch: BRANCH };
    if (sha) body.sha = sha;
    return gh('PUT', '/contents/' + path, body);
  }

  // ---------- gate ----------
  $('gateForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var h = await sha256hex($('pw').value.trim());
    if (h === PW_HASH) { sessionStorage.setItem('unlocked', '1'); show(); }
    else { $('gateMsg').textContent = 'كلمة السر غلط.'; }
  });

  // التوكن في التاب ده بس، إلا لو هو علّم على "خلي التوكن على الجهاز".
  function readToken() {
    var t = sessionStorage.getItem('gh_token');
    if (t) return { tok: t, exp: sessionStorage.getItem('gh_token_exp') || '', where: 'tab' };
    if (localStorage.getItem('gh_remember') === '1') {
      t = localStorage.getItem('gh_token');
      if (t) return { tok: t, exp: localStorage.getItem('gh_token_exp') || '', where: 'device' };
    }
    return null;
  }
  function clearToken() {
    ['gh_token', 'gh_token_exp'].forEach(function (k) { sessionStorage.removeItem(k); localStorage.removeItem(k); });
    localStorage.removeItem('gh_remember');
  }

  function show() {
    $('gate').hidden = true;
    var t = readToken();
    if (!t) { $('setup').hidden = false; return; }
    state.token = t.tok;
    state.exp = t.exp;
    state.where = t.where;
    $('setup').hidden = true;
    $('app').hidden = false;
    expiryCheck();
    loadProducts();
    loadSite();
    loadArticles();
  }

  $('tokForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var t = $('tok').value.trim();
    if (!t) return;
    state.token = t;
    try {
      await gh('GET', '');                      // نداء بسيط: لو التوكن غلط، منحفظهوش
    } catch (err) {
      $('tokMsg').textContent = err.code === 401 ? 'التوكن مرفوض من جيت هاب. اتأكد إنه متسجل صح وإن عنده صلاحية Contents.' : ('مشكلة: ' + err.message);
      return;
    }
    var remember = !!$('remember').checked;
    clearToken();
    sessionStorage.setItem('gh_token', t);
    state.exp = $('tokExp').value || '';
    if (state.exp) sessionStorage.setItem('gh_token_exp', state.exp);
    if (remember) {                       // الخانة الوحيدة اللي بتكتب على الجهاز
      localStorage.setItem('gh_token', t);
      localStorage.setItem('gh_remember', '1');
      if (state.exp) localStorage.setItem('gh_token_exp', state.exp);
    }
    state.where = remember ? 'device' : 'tab';
    $('tok').value = '';
    show();
  });

  function expiryCheck() {
    var w = $('warn'), days = null;
    if (state.exp) days = Math.ceil((new Date(state.exp + 'T23:59:59').getTime() - Date.now()) / 86400000);
    if (days != null && days <= 0) { w.hidden = false; w.textContent = 'التوكن انتهى. اعمل واحد جديد من جيت هاب والصقه في الإعدادات، وإلا مش هتقدر تحفظ أي تعديل.'; }
    else if (days != null && days <= 14) { w.hidden = false; w.textContent = 'التوكن هينتهي بعد ' + days + ' يوم. لما ينتهي مش هتقدر تحفظ أي تعديل، فالأفضل تعمل واحد جديد قبلها.'; }
    else { w.hidden = true; }
  }

  // ---------- products ----------
  async function loadProducts() {
    var f = await readFile(F_PRODUCTS);
    state.products = JSON.parse(f.text);
    state.sha = f.sha;
    drawList();
  }

  async function loadSite() {
    var f = await readFile(F_SITE);
    state.site = JSON.parse(f.text);
    state.siteSha = f.sha;
    // defaults.json is written by the build: the labels and page copy the site shows today.
    if (!state.defaults) {
      try { state.defaults = await (await fetch('defaults.json', { cache: 'no-store' })).json(); } catch (e) { state.defaults = { cats: {}, maint: { ar: {}, en: {} } }; }
    }
    drawCats();
    drawPages();
  }

  function drawList() {
    var q = ($('q').value || '').trim().toLowerCase();
    var box = $('list'); box.textContent = '';
    state.products.forEach(function (p, idx) {
      if (q && (p.name + ' ' + p.id).toLowerCase().indexOf(q) < 0) return;
      var row = el('div', null, 'item');
      var im = (p.images && p.images[0]) || {};
      if (im.thumb || im.src) { var img = el('img', null, 'thumb'); img.src = '../' + String(im.thumb || im.src).replace(/^\//, ''); img.alt = ''; row.appendChild(img); }
      var info = el('div', null, 'info');
      info.appendChild(el('b', p.name));
      info.appendChild(el('span', money(p.price) + ' • ' + catName(p.category) + (p.subcat ? ' / ' + subName(p.subcat) : '') + (p.published === false ? ' • مخفي' : ''), 'sub'));
      row.appendChild(info);
      var ed = el('button', 'تعديل', 'ghost'); ed.onclick = function () { openEditor(idx); };
      var tg = el('button', p.published === false ? 'نشر' : 'إخفاء', 'ghost'); tg.onclick = function () { togglePub(idx); };
      row.appendChild(ed); row.appendChild(tg);
      box.appendChild(row);
    });
    if (!box.children.length) box.appendChild(el('p', 'مفيش منتجات مطابقة.', 'note'));
  }
  $('q').addEventListener('input', drawList);

  // ---------- editor ----------
  // الاسم بالعربي في اللوحة، والقيمة المخزنة تفضل زي ما هي
  var CAT_AR = { laptops: 'لابتوبات', desktops: 'كمبيوتر مكتبي', accessories: 'اكسسوارات', monitors: 'شاشات' };
  var SUB_AR = { '': '—', gamepads: 'دراعات', mice: 'ماوسات', keyboards: 'كيبوردز', headphones: 'هيدفونز', mousepads: 'ماوس باد', cables: 'كابلات' };
  function catName(c) { return CAT_AR[c] || c; }
  function subName(s) { return SUB_AR[s || ''] || s; }

  function fillCats() {
    var sel = $('form').category;
    sel.textContent = '';
    Object.keys(CAT_AR).forEach(function (c) { var o = el('option', catName(c)); o.value = c; sel.appendChild(o); });
    var ss = $('form').subcat;
    ss.textContent = '';
    Object.keys(SUB_AR).forEach(function (c) { var o = el('option', SUB_AR[c]); o.value = c; ss.appendChild(o); });
  }

  function openEditor(idx) {
    var p = state.products[idx];
    state.editing = idx;
    var f = $('form');
    $('etitle').textContent = p.name || 'منتج جديد';
    f.name.value = p.name || '';
    f.brand.value = p.brand || '';
    f.category.value = p.category || 'accessories';
    f.subcat.value = p.subcat || '';
    f.price.value = p.price == null ? '' : p.price;
    f.condition.value = p.condition || 'used';
    f.published.value = p.published === false ? 'false' : 'true';
    f.short_ar.value = (p.short && p.short.ar) || '';
    f.short_en.value = (p.short && p.short.en) || '';
    $('json').value = JSON.stringify(p, null, 2);
    $('fmsg').textContent = '';
    $('editor').hidden = false;
    $('editor').scrollIntoView({ behavior: 'smooth' });
  }
  $('close').onclick = function () { $('editor').hidden = true; };

  $('add').onclick = function () {
    var base = state.products[0] ? JSON.parse(JSON.stringify(state.products[0])) : {};
    var id = 'new-' + Date.now().toString(36);
    var p = Object.assign(base, { id: id, slug: id, name: 'منتج جديد', published: false, price: null, images: [], versions: [] });
    state.products.push(p);
    openEditor(state.products.length - 1);
  };

  // الفرق بين القديم والجديد، بكلام مفهوم مش بمصطلحات
  function changes(oldP, newP) {
    var out = [];
    function cmp(label, a, b, fmt) {
      var A = a == null ? '' : a, B = b == null ? '' : b;
      if (String(A) === String(B)) return;
      out.push(label + ': ' + (fmt ? fmt(A) : (A || 'فاضي')) + ' ← ' + (fmt ? fmt(B) : (B || 'فاضي')));
    }
    cmp('الاسم', oldP.name, newP.name);
    cmp('الماركة', oldP.brand, newP.brand);
    cmp('القسم', oldP.category, newP.category, catName);
    cmp('القسم الفرعي', oldP.subcat, newP.subcat, subName);
    cmp('السعر', oldP.price, newP.price, money);
    cmp('الحالة', oldP.condition, newP.condition);
    cmp('ظهور المنتج', oldP.published === false ? 'مخفي' : 'ظاهر', newP.published === false ? 'مخفي' : 'ظاهر');
    cmp('الوصف العربي', (oldP.short || {}).ar, (newP.short || {}).ar);
    cmp('الوصف الإنجليزي', (oldP.short || {}).en, (newP.short || {}).en);
    cmp('عدد الصور', (oldP.images || []).length, (newP.images || []).length);
    cmp('عدد النسخ', (oldP.versions || []).length, (newP.versions || []).length);
    if (!out.length) out.push('مفيش تغيير في الحقول الأساسية (ممكن تكون عدّلت في JSON).');
    return out;
  }

  $('form').addEventListener('submit', async function (e) {
    e.preventDefault();
    var f = $('form'), idx = state.editing, oldP = JSON.parse(JSON.stringify(state.products[idx]));
    var p;
    try { p = JSON.parse($('json').value); } catch (err) { $('fmsg').textContent = 'الـ JSON فيه غلط، صلحه الأول.'; return; }
    p.name = f.name.value.trim() || p.name;
    p.brand = f.brand.value.trim();
    p.category = f.category.value;
    p.subcat = f.subcat.value || undefined;
    p.price = f.price.value === '' ? null : Number(f.price.value);
    p.condition = f.condition.value;
    p.published = f.published.value === 'true';
    p.short = Object.assign({}, p.short, { ar: f.short_ar.value.trim(), en: f.short_en.value.trim() });
    var diff = changes(oldP, p);
    var msg = 'لوحة التحكم: ' + (p.name || p.id) + ' — ' + diff.slice(0, 3).join(' / ');
    $('fmsg').textContent = 'بيتحفظ...';
    try {
      state.products[idx] = p;
      var res = await writeFile(F_PRODUCTS, JSON.stringify(state.products, null, 1), msg, state.sha);
      state.sha = res.content.sha;
      $('fmsg').textContent = '';
      var ul = el('div', 'اتحفظ. اللي اتغير:');
      var list = el('ul');
      diff.forEach(function (d) { list.appendChild(el('li', d)); });
      ul.appendChild(list);
      $('fmsg').textContent = '';
      $('fmsg').className = 'msg ok';
      $('fmsg').appendChild(ul);
      $('fmsg').scrollIntoView({ block: 'center', behavior: 'smooth' });   // على الموبايل الرسالة تحت، فلازم تتشاف
      drawList();
    } catch (err) { $('fmsg').textContent = err.code === 401 ? 'التوكن مرفوض أو انتهى. اعمل واحد جديد.' : ('محصلش حفظ: ' + err.message); }
  });

  async function togglePub(idx) {
    var p = state.products[idx];
    var next = p.published === false;
    var copy = JSON.parse(JSON.stringify(p));
    copy.published = next;
    try {
      var res = await writeFile(F_PRODUCTS, JSON.stringify(state.products.map(function (x, i) { return i === idx ? copy : x; }), null, 1),
        'لوحة التحكم: ' + (next ? 'نشر ' : 'إخفاء ') + (p.name || p.id), state.sha);
      state.products[idx] = copy; state.sha = res.content.sha; drawList();
    } catch (err) { alert(err.code === 401 ? 'التوكن مرفوض أو انتهى.' : ('محصلش حفظ: ' + err.message)); }
  }

  // حذف: خطوة تأكيد واحدة زيادة
  $('del').onclick = function () {
    var p = state.products[state.editing];
    $('mTitle').textContent = '';
    $('mTitle').appendChild(document.createTextNode('حذف '));
    var nm = document.createElement('bdi'); nm.textContent = p.name || p.id; $('mTitle').appendChild(nm);
    $('mTitle').appendChild(document.createTextNode('؟'));
    $('mBody').textContent = 'المنتج هيتشال من الموقع. السجل يقدر يسترجع ملف المنتجات كله، مش المنتج ده لوحده.';
    $('modal').hidden = false;
  };
  $('mNo').onclick = function () { $('modal').hidden = true; };
  $('mYes').onclick = async function () {
    var idx = state.editing, p = state.products[idx];
    $('modal').hidden = true;
    try {
      var rest = state.products.filter(function (x, i) { return i !== idx; });
      var res = await writeFile(F_PRODUCTS, JSON.stringify(rest, null, 1), 'لوحة التحكم: حذف ' + (p.name || p.id), state.sha);
      state.products = rest; state.sha = res.content.sha;
      $('editor').hidden = true; drawList();
    } catch (err) { alert(err.code === 401 ? 'التوكن مرفوض أو انتهى.' : ('محصلش حذف: ' + err.message)); }
  };

  // ---------- photo ----------
  // A phone camera roll can hand us anything (HEIC, huge PNG). Whatever the browser can show,
  // we redraw it to a JPEG at 1600px before it leaves the device, so the rebuild always gets a
  // file it can cut and resize.
  function toJpeg(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var max = 1600, w = img.naturalWidth, h = img.naturalHeight;
        var sc = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas');
        c.width = Math.round(w * sc); c.height = Math.round(h * sc);
        var g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? resolve(b) : reject(new Error('conversion failed')); }, 'image/jpeg', 0.9);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('the browser cannot open this file')); };
      img.src = url;
    });
  }

  $('photo').onchange = async function () {
    var f = this.files[0]; if (!f) return;
    var p = state.products[state.editing];
    if (!p || p.slug === 'point-p202') { $('pmsg').textContent = 'الصورة الرئيسية للمنتج ده مش متاحة للتغيير من هنا.'; return; }
    if (!/^[a-z0-9][a-z0-9-]{1,80}$/.test(p.slug)) { $('pmsg').textContent = 'رابط المنتج مش صالح.'; return; }
    var path = 'assets/products/' + p.slug + '/' + p.slug + '-upload.jpg';
    $('pmsg').textContent = 'بيجهّز الصورة...';
    try {
      var blob = await toJpeg(f);
      var bytes = new Uint8Array(await blob.arrayBuffer());
      $('pmsg').textContent = 'بيرفع... (' + Math.round(bytes.length / 1024) + ' كيلو)';
      var current;
      try { current = await gh('GET', '/contents/' + path + '?ref=' + BRANCH); }
      catch (e) { if (e.code !== 404) throw e; }
      await writeBinary(path, bytes, 'لوحة التحكم: صورة جديدة لـ ' + (p.name || p.id), current && current.sha);
      $('pmsg').textContent = 'الصورة اترفعت على GitHub. اتأكد من نتيجة النشر قبل ما تعتمد إنها ظهرت على الموقع.';
    } catch (err) { $('pmsg').textContent = err.code === 401 ? 'التوكن مرفوض أو انتهى.' : ('محصلش رفع: ' + err.message); }
  };

  // ---------- articles ----------
  async function loadArticles() {
    var f = await readFile(F_ARTICLES);
    state.articles = JSON.parse(f.text);
    state.artSha = f.sha;
    drawArticles();
  }

  function drawArticles() {
    var box = $('artList'); box.textContent = '';
    (state.articles || []).forEach(function (a, i) {
      var row = el('div', null, 'item');
      var info = el('div', null, 'info');
      info.appendChild(el('b', (a.title && a.title.ar) || a.slug));
      info.appendChild(el('span', a.date + ' • ' + catName(a.cat) + (a.published === false ? ' • مسودة' : ''), 'sub'));
      row.appendChild(info);
      var ed = el('button', 'تعديل', 'ghost'); ed.onclick = function () { openArticle(i); };
      row.appendChild(ed);
      box.appendChild(row);
    });
    if (!box.children.length) box.appendChild(el('p', 'مفيش مقالات.', 'note'));
  }

  function bodyToText(blocks) {
    return (blocks || []).map(function (b) { return (b.h ? '## ' + b.h + '\n' : '') + (b.p || ''); }).join('\n\n');
  }
  function textToBody(text) {
    return String(text || '').split(/\n\s*\n/).map(function (chunk) {
      chunk = chunk.trim();
      if (!chunk) return null;
      if (chunk.indexOf('## ') === 0) {
        var parts = chunk.slice(3).split('\n');
        return { h: parts.shift().trim(), p: parts.join('\n').trim() };
      }
      return { h: '', p: chunk };
    }).filter(Boolean);
  }

  function openArticle(i) {
    var a = (state.articles || [])[i];
    state.artEditing = i;
    var f = $('artForm');
    $('artTitle').textContent = (a.title && a.title.ar) || a.slug;
    f.slug.value = a.slug || '';
    f.date.value = a.date || new Date().toISOString().slice(0, 10);
    f.cat.value = a.cat || 'laptops';
    f.published.value = a.published === false ? 'false' : 'true';
    f.title_ar.value = (a.title && a.title.ar) || '';
    f.title_en.value = (a.title && a.title.en) || '';
    f.excerpt_ar.value = (a.excerpt && a.excerpt.ar) || '';
    f.excerpt_en.value = (a.excerpt && a.excerpt.en) || '';
    f.body_ar.value = bodyToText((a.body && a.body.ar) || []);
    f.body_en.value = bodyToText((a.body && a.body.en) || []);
    $('artMsg').textContent = '';
    $('artEditor').hidden = false;
    $('artEditor').scrollIntoView({ behavior: 'smooth' });
  }
  $('artClose').onclick = function () { $('artEditor').hidden = true; };

  $('addArt').onclick = function () {
    state.articles = state.articles || [];
    state.articles.push({ slug: '', published: false, date: new Date().toISOString().slice(0, 10), cat: 'laptops', title: {}, h1: {}, desc: {}, excerpt: {}, body: { ar: [], en: [] } });
    openArticle(state.articles.length - 1);
  };

  $('artForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var f = $('artForm'), i = state.artEditing, a = state.articles[i];
    var slug = f.slug.value.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
    if (!slug) { $('artMsg').textContent = 'لازم رابط بالإنجليزي للمقال.'; return; }
    a.slug = slug;
    a.date = f.date.value || a.date;
    a.cat = f.cat.value;
    a.published = f.published.value === 'true';
    a.title = { ar: f.title_ar.value.trim(), en: f.title_en.value.trim() };
    a.h1 = { ar: a.title.ar, en: a.title.en };
    a.excerpt = { ar: f.excerpt_ar.value.trim(), en: f.excerpt_en.value.trim() };
    a.desc = a.excerpt;
    a.body = { ar: textToBody(f.body_ar.value), en: textToBody(f.body_en.value) };
    $('artMsg').textContent = 'بيتحفظ...';
    try {
      var res = await writeFile(F_ARTICLES, JSON.stringify(state.articles, null, 1), 'لوحة التحكم: ' + (a.published ? 'حفظ مقال ' : 'مسودة مقال ') + (a.title.ar || slug), state.artSha);
      state.artSha = res.content.sha;
      $('artMsg').textContent = 'اتحفظ.';
      drawArticles();
    } catch (err) { $('artMsg').textContent = err.code === 401 ? 'التوكن مرفوض أو انتهى.' : ('محصلش حفظ: ' + err.message); }
  });

  $('artDel').onclick = function () {
    var a = state.articles[state.artEditing];
    $('mTitle').textContent = '';
    $('mTitle').appendChild(document.createTextNode('حذف '));
    var nm = document.createElement('bdi'); nm.textContent = (a.title && a.title.ar) || a.slug; $('mTitle').appendChild(nm);
    $('mTitle').appendChild(document.createTextNode('؟'));
    $('mBody').textContent = 'المقال هيتشال بعد نجاح النشر. استرجاعه بيكون من سجل GitHub.';
    $('modal').hidden = false;
    $('mYes').onclick = async function () {
      $('modal').hidden = true;
      try {
        var rest = state.articles.filter(function (x, i) { return i !== state.artEditing; });
        var res = await writeFile(F_ARTICLES, JSON.stringify(rest, null, 1), 'لوحة التحكم: حذف مقال ' + ((a.title && a.title.ar) || a.slug), state.artSha);
        state.articles = rest; state.artSha = res.content.sha;
        $('artEditor').hidden = true; drawArticles();
      } catch (err) { alert(err.code === 401 ? 'التوكن مرفوض أو انتهى.' : ('محصلش حذف: ' + err.message)); }
    };
  };

  // ---------- categories ----------
  var MKEYS = [['title', 'عنوان التبويب'], ['desc', 'وصف جوجل'], ['h1a', 'العنوان - السطر الأول'], ['h1b', 'العنوان - السطر الثاني'], ['p', 'المقدمة'], ['fixH', 'عنوان قسم الإصلاح'], ['startH', 'عنوان خطوات الشغل'], ['faqH', 'عنوان الأسئلة'], ['ctaH', 'عنوان الزرار'], ['ctaP', 'كلام الزرار']];

  function labelRow(id, ar, en, onDel, onUp, onDown) {
    var row = el('div', null, 'item');
    var box = el('div', null, 'info');
    box.appendChild(el('b', id, 'sub'));
    var a = el('input'); a.value = ar || ''; a.placeholder = 'الاسم بالعربي'; a.dataset.k = 'ar';
    var b = el('input'); b.value = en || ''; b.placeholder = 'الاسم بالإنجليزي'; b.dataset.k = 'en'; b.dir = 'ltr';
    box.appendChild(a); box.appendChild(b);
    row.appendChild(box);
    if (onUp) { var u = el('button', '↑', 'ghost'); u.onclick = onUp; row.appendChild(u); }
    if (onDown) { var d = el('button', '↓', 'ghost'); d.onclick = onDown; row.appendChild(d); }
    if (onDel) { var x = el('button', 'حذف', 'ghost'); x.onclick = onDel; row.appendChild(x); }
    return row;
  }

  function drawCats() {
    var cats = state.site.categories || [];
    var box = $('catList'); box.textContent = '';
    var labels = state.site.categoryLabels || {};
    var D = (state.defaults && state.defaults.cats) || {};
    cats.forEach(function (c, i) {
      var L = labels[c] || {};
      var base = D[c] || {};
      L = { ar: L.ar != null ? L.ar : (base.ar || ''), en: L.en != null ? L.en : (base.en || '') };
      var row = labelRow(c, L.ar, L.en,
        function () {
          var n = state.products.filter(function (p) { return p.category === c; }).length;
          if (n && !confirm('القسم ده فيه ' + n + ' منتج. لو شلته، المنتجات دي مش هتظهر في الموقع. أكمل؟')) return;
          state.site.categories.splice(i, 1); drawCats();
        },
        i > 0 ? function () { swap(cats, i, i - 1); drawCats(); } : null,
        i < cats.length - 1 ? function () { swap(cats, i, i + 1); drawCats(); } : null);
      row.querySelectorAll('input').forEach(function (inp) {
        inp.oninput = function () {
          state.site.categoryLabels = state.site.categoryLabels || {};
          state.site.categoryLabels[c] = state.site.categoryLabels[c] || {};
          state.site.categoryLabels[c][inp.dataset.k] = inp.value;
        };
      });
      box.appendChild(row);
    });
    var subs = state.site.accessoryTypes || [];
    var sb = $('subList'); sb.textContent = '';
    subs.forEach(function (x, i) {
      var row = labelRow(x.id, (x.name || {}).ar, (x.name || {}).en,
        function () {
          var n = state.products.filter(function (p) { return p.subcat === x.id; }).length;
          if (n && !confirm('القسم ده فيه ' + n + ' منتج. أكمل؟')) return;
          subs.splice(i, 1); drawCats();
        },
        i > 0 ? function () { swap(subs, i, i - 1); drawCats(); } : null,
        i < subs.length - 1 ? function () { swap(subs, i, i + 1); drawCats(); } : null);
      row.querySelectorAll('input').forEach(function (inp) {
        inp.oninput = function () { x.name = x.name || {}; x.name[inp.dataset.k] = inp.value; };
      });
      sb.appendChild(row);
    });
  }
  function swap(arr, i, j) { var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }

  $('addSub').onclick = function () {
    var name = prompt('اسم القسم الجديد بالعربي');
    if (!name) return;
    var id = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || ('sub-' + Date.now().toString(36));
    state.site.accessoryTypes = state.site.accessoryTypes || [];
    state.site.accessoryTypes.push({ id: id, name: { ar: name.trim(), en: name.trim() } });
    drawCats();
  };

  $('saveCats').onclick = async function () {
    $('catsMsg').textContent = 'بيتحفظ...';
    try {
      var res = await writeFile(F_SITE, JSON.stringify(state.site, null, 1), 'لوحة التحكم: تعديل الأقسام', state.siteSha);
      state.siteSha = res.content.sha;
      $('catsMsg').textContent = 'اتحفظ. الأقسام اتظبطت.';
    } catch (err) { $('catsMsg').textContent = err.code === 401 ? 'التوكن مرفوض أو انتهى.' : ('محصلش حفظ: ' + err.message); }
  };

  // ---------- maintenance page copy ----------
  function drawPages() {
    ['ar', 'en'].forEach(function (lang) {
      var host = $(lang === 'ar' ? 'mAr' : 'mEn');
      host.textContent = '';
      var cur = (state.site.maintenance && state.site.maintenance[lang]) || {};
      var def = ((state.defaults && state.defaults.maint) || {})[lang] || {};
      MKEYS.forEach(function (k) {
        var l = el('label', k[1] + (lang === 'en' ? ' (EN)' : ''));
        var inp = el('input');
        inp.value = (typeof cur[k[0]] === 'string' && cur[k[0]]) || def[k[0]] || '';
        inp.dir = lang === 'en' ? 'ltr' : 'rtl';
        inp.oninput = function () {
          state.site.maintenance = state.site.maintenance || {};
          state.site.maintenance[lang] = state.site.maintenance[lang] || {};
          state.site.maintenance[lang][k[0]] = inp.value.trim();
        };
        l.appendChild(inp); host.appendChild(l);
      });
    });
  }

  $('savePages').onclick = async function () {
    $('pagesMsg').textContent = 'بيتحفظ...';
    try {
      var res = await writeFile(F_SITE, JSON.stringify(state.site, null, 1), 'لوحة التحكم: تعديل كلام صفحة الصيانة', state.siteSha);
      state.siteSha = res.content.sha;
      $('pagesMsg').textContent = 'اتحفظ.';
    } catch (err) { $('pagesMsg').textContent = err.code === 401 ? 'التوكن مرفوض أو انتهى.' : ('محصلش حفظ: ' + err.message); }
  };

  // ---------- history ----------
  async function loadHistory() {
    var box = $('history'); box.textContent = 'بيحمّل...';
    try {
      var list = await gh('GET', '/commits?path=' + encodeURIComponent(F_PRODUCTS) + '&per_page=15');
      box.textContent = '';
      list.forEach(function (c) {
        var row = el('div', null, 'item');
        var info = el('div', null, 'info');
        info.appendChild(el('b', c.commit.message.split('\n')[0]));
        info.appendChild(el('span', new Date(c.commit.author.date).toLocaleString('ar-EG'), 'sub'));
        row.appendChild(info);
        var parent = c.parents && c.parents[0] ? c.parents[0].sha : null;
        if (parent) {
          var u = el('button', 'استرجع نسخة ملف المنتجات', 'ghost');
          u.onclick = async function () {
            u.disabled = true;
            try {
              var current = await readFile(F_PRODUCTS);
              var old = await gh('GET', '/contents/' + F_PRODUCTS + '?ref=' + parent);
              var historical = b64dec(old.content);
              if (!Array.isArray(JSON.parse(historical))) throw new Error('نسخة ملف المنتجات مش صالحة.');
              if (current.text === historical) { alert('النسخة دي هي نفس الملف الحالي.'); return; }
              if (!confirm('هترجّع ملف المنتجات كله لحالته قبل التعديل ده، مش تعديل واحد بس. أي تغييرات بعده في نفس الملف هتتمسح من النسخة الحالية. الصور المرفوعة والأقسام والصفحات مش هتتغير. تكمل؟')) return;
              await writeFile(F_PRODUCTS, historical, 'لوحة التحكم: استرجاع نسخة ملف المنتجات قبل ' + c.sha.slice(0, 7), current.sha);
              await loadProducts();
              await loadHistory();
              alert('نسخة الملف اتحفظت على GitHub. اتأكد من نتيجة النشر قبل ما تعتمد ظهورها على الموقع.');
            } catch (err) { alert(err.code === 401 ? 'التوكن مرفوض أو انتهى.' : ('محصلش استرجاع: ' + err.message)); }
            finally { u.disabled = false; }
          };
          row.appendChild(u);
        }
        box.appendChild(row);
      });
    } catch (err) { box.textContent = 'مش قادر أقرا السجل: ' + err.message; }
  }

  // ---------- tabs / settings ----------
  document.querySelectorAll('[data-tab]').forEach(function (b) {
    b.onclick = function () {
      document.querySelectorAll('[data-tab]').forEach(function (x) { x.classList.toggle('on', x === b); });
      ['products', 'articles', 'cats', 'pages', 'history', 'settings'].forEach(function (t) { $('tab-' + t).hidden = t !== b.dataset.tab; });
      if (b.dataset.tab === 'history') loadHistory();
      if (b.dataset.tab === 'settings') {
        var whereTxt = state.where === 'device'
          ? 'التوكن محفوظ على الجهاز ده، فأي حد يفتح الصفحة دي من الموبايل ده يقدر يغيّر الموقع لحد ما تمسحه.'
          : 'التوكن في التاب ده بس، ويتمسح أول ما تقفل الصفحة.';
        $('tokState').textContent = whereTxt + ' ' + (state.exp ? ('بينتهي في ' + state.exp + '.') : 'من غير تاريخ انتهاء مسجل.');
      }
    };
  });
  $('forget').onclick = function () {
    if (!confirm('تمسح التوكن من المتصفح؟ هتحتاج تلصقه تاني قبل أي حفظ.')) return;
    clearToken();
    state.token = null; state.exp = ''; state.where = null;
    $('app').hidden = true; $('setup').hidden = false;
  };

  // اللي اتحفظ في المتصفح من النسخة القديمة يتمسح، إلا لو صاحبه علّم على "خلي التوكن على الجهاز".
  if (localStorage.getItem('gh_remember') !== '1') {
    localStorage.removeItem('gh_token');
    localStorage.removeItem('gh_token_exp');
  }

  fillCats();
  (function () { var sel = $('artForm').cat; Object.keys(CAT_AR).forEach(function (c) { var o = el('option', catName(c)); o.value = c; sel.appendChild(o); }); })();
  if (sessionStorage.getItem('unlocked') === '1') show();
})();
