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
  // The video element becomes the largest paint on the page about four seconds after it is created,
  // so it is the thing that decides whether the hero lands at 1.2s or at 7s. Three tiers:
  //   never   - reduced motion, data saver, 2g/3g, or a downlink clearly under 1.5Mbps: poster only
  //   eager   - unknown connection (every iPhone) or 3Mbps+: attach once the page has loaded
  //   onTouch - between 1.5 and 3Mbps: attach on the first touch or scroll, which is also when LCP
  //             stops being measured, so the poster stays the largest paint and the video still plays
  var dl = (typeof cn.downlink === 'number' && cn.downlink > 0) ? cn.downlink : null;
  var never = !!reduce || save || /(^|-)(2g|3g)$/.test(cn.effectiveType || '') || (dl !== null && dl < 1.5);
  // The hero and the footer videos load normally: they are attached as soon as the page has loaded.
  // Every other video keeps the lazy rule below and attaches on the first touch or scroll, which is
  // also when LCP stops being measured, so those posters stay the largest paint until then.
  // Reduced-motion: no video is attached (saveData and slow links still play, with the small file), the poster <img class="bgvid"> stays visible (never blank).
  var vids = [];
  function kick(v) {
    if (!v || !v.__on) return;
    if (v.ended) { try { v.currentTime = 0; } catch (_) {} }
    if (v.paused || v.ended) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  }
  function kickAll() { vids.forEach(kick); }
  function attach(el) {
    if (el.__v || never) return; el.__v = 1;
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
    // The poster image stays on top until the video can actually play, then fades out. That keeps the
    // largest-contentful-paint on the image that painted in the first second instead of on the video
    // element, which the browser otherwise reports about six seconds later on a fast connection.
    if (img) { img.style.zIndex = '-1'; img.after(v); } else el.prepend(v);
    v.__on = 1; vids.push(v);
    v.addEventListener('ended', function () { try { v.currentTime = 0; } catch (_) {} kick(v); });
    v.addEventListener('pause', function () { if (!d.hidden && !v.ended) setTimeout(function () { if (!d.hidden) kick(v); }, 50); });
    v.addEventListener('stalled', function () { kick(v); });
    v.addEventListener('suspend', function () { if (v.paused) kick(v); });
    v.addEventListener('canplay', function () { kick(v); if (img) img.style.opacity = '0'; });
    kick(v);
  }
  d.addEventListener('visibilitychange', function () { if (!d.hidden) kickAll(); });
  window.addEventListener('focus', kickAll);
  window.addEventListener('pageshow', kickAll);
  window.addEventListener('online', kickAll);
  ['touchstart', 'click', 'scroll'].forEach(function (t) { d.addEventListener(t, kickAll, { passive: true, once: true }); });
  // The poster <img> is the element that paints first on every page, so nothing is attached before the
  // page has fully loaded (images and fonts done).
  var started = false;
  function startVids() {
    if (started || !('IntersectionObserver' in window)) return;
    started = true;
    var els = d.querySelectorAll('[data-vid]');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { attach(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '300px' });
    els.forEach(function (e) {
      // Hero and footer: normal loading, attached now. Anything else stays lazy, below.
      if (e.getAttribute('data-vid') === 'hero') attach(e);
      else io.observe(e);
    });
  }
  function bootVids() { setTimeout(startVids, 250); }
  if (d.readyState !== 'loading') bootVids();
  else d.addEventListener('DOMContentLoaded', bootVids);
  d.addEventListener('load', bootVids);
  // safety net: if the load event stalls on a slow resource, the videos still get attached
  setTimeout(startVids, 6000);
  // Every other video waits for the customer's first touch or scroll instead of the load event.
  if (!never) {
    ['touchstart', 'click', 'scroll', 'keydown'].forEach(function (t) {
      d.addEventListener(t, function () { startVids(); }, { passive: true, once: true });
    });
  }
  // A visitor who has filtered or searched can always get back to the whole catalogue in one tap.
  var freset = d.querySelector('[data-freset]');
  if (freset) {
    // Keep the "clear filters" link in step while the visitor changes filters without a reload.
    var fform = d.getElementById('filter-form'), fq = d.getElementById('q');
    var syncReset = function () {
      // The inputs are the truth: the catalogue script restores them from the URL on load.
      var active = !!(fform && fform.querySelector('input:checked')) || !!(fq && fq.value.trim());
      freset.hidden = !active;
    };
    if (fform) fform.addEventListener('change', syncReset);
    if (fq) fq.addEventListener('input', syncReset);
    syncReset();
  }
  // version selector (card + product page)
  d.addEventListener('click', function (e) {
    var b = e.target.closest('.vsel button'); if (!b) return;
    var root = b.closest('[data-card],[data-product]'); if (!root) return;
    root.querySelectorAll('.vsel button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    var msg = b.getAttribute('data-msg'), chips = [];
    try { chips = JSON.parse(b.getAttribute('data-chips')); } catch (_) {}
    var pic = b.getAttribute('data-img'), set = b.getAttribute('data-imgset');
    // Only a listing card swaps a stage image directly. On a product page the gallery owns the
    // photo, and a plain root.querySelector('.p-stage img') would reach into the "other devices"
    // cards further down and rewrite one of them instead of the gallery.
    var card = b.closest('[data-card]');
    var st = card ? card.querySelector('.p-stage img') : null;
    if (pic && st) { st.src = pic; st.srcset = set || ''; var al = b.getAttribute('data-alt'); if (al) st.alt = al; }
    // Product pages keep one gallery state: the chosen version moves the gallery to its photo through
    // the thumbnail's own click, so main image, srcset, alt, counter, thumbnail and zoom all follow.
    else if (set) {
      var ths = [].slice.call(root.querySelectorAll('[data-gallery] [data-thumb]'));
      for (var ti = 0; ti < ths.length; ti++) {
        if (ths[ti].getAttribute('data-srcset') === set) { ths[ti].click(); break; }
      }
    }
    var sp = root.querySelector('[data-specs]');
    if (sp && chips.length) { sp.textContent = ''; chips.forEach(function (c) { var s = d.createElement('span'); s.className = 'spec'; s.textContent = c; sp.appendChild(s); }); }
    var chosen = b.getAttribute('data-ver');
    // A product whose versions are different models carries one spec table per version, plus its own
    // brand, so the table under the picker never describes the model that is not selected.
    // The spec table lives outside the .pp block, so it is found on the page, not inside the root.
    var tbls = d.querySelectorAll('[data-specs-ver]');
    for (var ti2 = 0; ti2 < tbls.length; ti2++) tbls[ti2].hidden = tbls[ti2].getAttribute('data-specs-ver') !== chosen;
    var ptss = d.querySelectorAll('[data-points-ver]');
    for (var pi = 0; pi < ptss.length; pi++) ptss[pi].hidden = ptss[pi].getAttribute('data-points-ver') !== chosen;
    var bslot = root.querySelector('[data-brand-slot]'), bname = b.getAttribute('data-brand');
    if (bslot && bname) bslot.textContent = bname;
    // The chosen version goes into the address, so a reload, a shared link or a language switch
    // keeps it instead of dropping back to the default one.
    if (chosen) {
      var cur = new URL(location.href);
      if (cur.searchParams.get('variant') !== chosen) {
        cur.searchParams.set('variant', chosen);
        history.replaceState(null, '', cur.toString());
      }
      // On a listing card the details link is the way into the product, so it carries the colour too.
      if (card) {
        card.querySelectorAll('a.p-stage, a.btn-more, h2 a, h3 a, h4 a').forEach(function (a) {
          var cu = new URL(a.href, location.href);
          cu.searchParams.set('variant', chosen);
          a.href = cu.toString();
        });
      }
      var langLink = d.querySelector('a.icon-btn.lang');
      if (langLink) {
        var lu = new URL(langLink.href, location.href);
        lu.searchParams.set('variant', chosen);
        langLink.href = lu.toString();
      }
    }
    d.querySelectorAll('[data-wa-link]').forEach(function (a) {
      if (!(root.contains(a) || (root.hasAttribute('data-product') && a.closest('.stickybar')))) return;
      var u = new URL(a.href); u.searchParams.set('text', msg); a.href = u.toString(); a.setAttribute('data-ver', b.getAttribute('data-ver'));
      // The buyer should see which version they are about to ask about, not just a generic button.
      var lb = a.getAttribute('data-label'), vt = b.querySelector('.vopt-txt b');
      if (lb && vt && a.querySelector('span')) a.querySelector('span').textContent = lb + ' · ' + vt.textContent.trim();
    });
  });
  // A ?variant= in the address is applied on load, before anything else touches the picker.
  (function () {
    var want = new URLSearchParams(location.search).get('variant');
    if (!want) return;
    d.querySelectorAll('.vsel').forEach(function (vs) {
      var b = vs.querySelector('button[data-ver="' + String(want).replace(/["\\]/g, '\\$&') + '"]');
      if (b && b.getAttribute('aria-pressed') !== 'true') b.click();
    });
    var ll = d.querySelector('a.icon-btn.lang');
    if (ll) { var lu2 = new URL(ll.href, location.href); lu2.searchParams.set('variant', want); ll.href = lu2.toString(); }
  })();
  // WhatsApp chooser: the hero button opens a small sheet with sales and repairs
  var ws = d.getElementById('wa-choose'), wbs = [].slice.call(d.querySelectorAll('[data-wa-choose]'));
  if (ws && wbs.length) {
    var back = null, opener = null;
    var wclose = function () {
      ws.hidden = true; d.body.classList.remove('wa-open');
      if (opener) opener.setAttribute('aria-expanded', 'false');
      if (back && back.focus) back.focus();
    };
    // Every hero panel has its own button, and each one carries the device it shows, so the sales
    // message names that device and the repairs card is never mistaken for it.
    wbs.forEach(function (wb) {
    wb.addEventListener('click', function () {
      opener = wb; back = d.activeElement; ws.hidden = false; d.body.classList.add('wa-open');
      wb.setAttribute('aria-expanded', 'true');
      var msg = wb.getAttribute('data-wa-msg'), sales = ws.querySelector('a.sales');
      if (msg && sales) sales.setAttribute('href', msg);
      var first = ws.querySelector('a,button'); if (first) first.focus();
    });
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

// Accessories sub-category chips: show the chosen section, hide the rest. No navigation, no library.
// Accessories: the chips pick one type, the drawer picks any number of them. Both drive the same
// panels, and the chip row stays the quick way through the page on a wide screen.
(function () {
  var d = document;
  function panels() { return d.querySelectorAll('[data-conn-sec]'); }
  function chips() { return d.querySelectorAll('.acc-chip'); }
  function boxes() { return d.querySelectorAll('#acc-filter-form input[name="acc"]'); }
  // The sections are the connection and the chips filter the platform, so the filter works on the
  // cards themselves: a section disappears only when every card in it is filtered out.
  function show(ids) {
    var all = ids.length === 0, n = 0, secs = panels();
    for (var j = 0; j < secs.length; j++) {
      var cards = secs[j].querySelectorAll('[data-card]'), shown = 0;
      for (var c = 0; c < cards.length; c++) {
        var on = all || ids.indexOf(cards[c].getAttribute('data-plat')) > -1;
        if (on) { cards[c].removeAttribute('hidden'); shown++; } else cards[c].setAttribute('hidden', '');
      }
      n += shown;
      if (shown) secs[j].removeAttribute('hidden'); else secs[j].setAttribute('hidden', '');
    }
    var badge = d.querySelector('[data-acc-count]'), num = d.querySelector('[data-acc-n]');
    if (badge) { badge.textContent = ids.length ? n : ''; badge.hidden = !ids.length; }
    if (num) num.textContent = n;
    var cs = chips();
    for (var k = 0; k < cs.length; k++) {
      var one = ids.length === 1 && cs[k].getAttribute('data-plat') === ids[0];
      cs[k].classList.toggle('on', one);
      cs[k].setAttribute('aria-pressed', one ? 'true' : 'false');
    }
  }
  function selected() {
    var out = [], b = boxes();
    for (var i = 0; i < b.length; i++) if (b[i].checked) out.push(b[i].value);
    return out;
  }
  function setBoxes(ids) {
    var b = boxes();
    for (var i = 0; i < b.length; i++) b[i].checked = ids.indexOf(b[i].value) > -1;
  }
  function drawer(open) {
    var s = d.getElementById('acc-filters'), dim = d.querySelector('[data-dim]'), btn = d.querySelector('[data-acc-open]');
    if (!s) return;
    s.classList.toggle('open', open);
    if (dim) dim.classList.toggle('open', open);
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    d.body.style.overflow = open ? 'hidden' : '';
    if (open) { var f = s.querySelector('input'); if (f) setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (_) {} }, 260); }
  }
  d.addEventListener('click', function (e) {
    var t = e.target;
    var chip = t.closest ? t.closest('.acc-chip') : null;
    if (chip) {
      // A second tap on the same chip clears it, so the whole shelf comes back without the drawer.
      var id = chip.getAttribute('data-plat');
      var again = chip.getAttribute('aria-pressed') === 'true';
      setBoxes(again ? [] : [id]);
      show(again ? [] : [id]);
      return;
    }
    if (t.closest && t.closest('[data-acc-open]')) { e.preventDefault(); drawer(true); return; }
    if (t.closest && t.closest('[data-acc-clear]')) { setBoxes([]); show([]); return; }
    // Apply first: its button carries the close attribute too, so close must not swallow it.
    if (t.closest && t.closest('[data-acc-apply]')) { show(selected()); drawer(false); return; }
    if (t.closest && t.closest('[data-acc-close]')) { drawer(false); return; }
    if (t.closest && t.closest('[data-dim]')) { drawer(false); return; }
  });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' || e.keyCode === 27) drawer(false); });
  d.addEventListener('change', function (e) {
    if (!e.target || e.target.name !== 'acc') return;
    var num = d.querySelector('[data-acc-n]'), ids = selected(), n = 0;
    for (var i = 0; i < ids.length; i++) { var sec = d.querySelector('[data-acc-sec="' + ids[i] + '"]'); if (sec) n += sec.querySelectorAll('[data-card]').length; }
    if (num) num.textContent = ids.length ? n : d.querySelectorAll('[data-card]').length;
  });
})();

// The contact map loads on tap, never with the page.
(function () {
  var d = document;
  d.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-map-open]') : null;
    if (!b) return;
    var w = b.parentNode;
    if (!w || !w.getAttribute) return;
    var f = d.createElement('iframe');
    f.className = 'map';
    f.src = w.getAttribute('data-map-src');
    f.width = 600; f.height = 450;
    f.title = w.getAttribute('data-map-title') || '';
    f.setAttribute('loading', 'lazy');
    f.setAttribute('allowfullscreen', '');
    f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    w.textContent = '';
    w.appendChild(f);
  });
})();

// Quick look sheet: filled from the card that was tapped, closed by the button, the backdrop or Escape.
(function () {
  var d = document, last = null;
  function q(root, sel) { return root.querySelector(sel); }
  function close() {
    var box = d.getElementById('qv');
    if (!box || box.hasAttribute('hidden')) return;
    box.classList.remove('on');
    setTimeout(function () { box.setAttribute('hidden', ''); d.body.classList.remove('qv-open'); }, 160);
    if (last && last.focus) last.focus();
  }
  function open(card, trigger) {
    var box = d.getElementById('qv');
    if (!box || !card) return;
    var img = q(card, '.p-stage img'), src = q(card, '.p-stage');
    var wa = q(card, '.js-wa'), more = q(card, '.btn-more'), price = q(card, '.p-priceline .p-price') || q(card, '.p-meta .p-price') || q(card, '.p-price');
    var box2 = q(box, '[data-qv-img]');
    if (img) { box2.src = img.currentSrc || img.src; box2.srcset = img.getAttribute('srcset') || ''; box2.alt = img.alt || ''; box2.style.display = ''; }
    else if (src) { box2.removeAttribute('src'); box2.removeAttribute('srcset'); box2.alt = ''; box2.style.display = 'none'; }
    q(box, '[data-qv-cat]').textContent = (q(card, '.p-cat') || {}).textContent || '';
    q(box, '[data-qv-name]').textContent = (q(card, '.p-body h3 a, .p-body h2 a, .p-body h4 a') || {}).textContent || '';
    q(box, '[data-qv-specs]').innerHTML = (q(card, '.specs') || {}).innerHTML || '';
    q(box, '[data-qv-price]').textContent = price ? price.textContent : '';
    q(box, '[data-qv-price]').style.display = price ? '' : 'none';
    var w = q(box, '[data-qv-wa]'), m = q(box, '[data-qv-more]');
    if (wa) { w.href = wa.href; w.innerHTML = wa.innerHTML; w.style.display = ''; } else w.style.display = 'none';
    if (more) { m.href = more.href; m.textContent = more.textContent; m.style.display = ''; } else m.style.display = 'none';
    last = trigger || null;
    box.removeAttribute('hidden');
    requestAnimationFrame(function () { box.classList.add('on'); });
    d.body.classList.add('qv-open');
    var x = q(box, '.qv-x'); if (x) x.focus();
  }
  d.addEventListener('click', function (e) {
    var t = e.target;
    var b = t.closest ? t.closest('[data-qv]') : null;
    if (b) { e.preventDefault(); open(b.closest('.p-card'), b); return; }
    if (t.closest && t.closest('[data-qv-close]')) { close(); return; }
    var box = d.getElementById('qv');
    if (box && t === box) close();
  });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' || e.keyCode === 27) close(); });
})();
