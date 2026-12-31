(function () {
  'use strict';
  // Explore section: press a spec, see its value, and jump to the gallery photo that shows it.
  // A hotspot dot is placed on a photo only when the product data says that photo really shows the
  // part; nothing is drawn or repositioned to imply a view the shop does not have.
  var root = document.querySelector('[data-explore]');
  if (!root) return;
  var d = document;
  var specs = [].slice.call(root.querySelectorAll('[data-xp]'));
  var card = root.querySelector('[data-xp-card]');
  var gal = d.querySelector('[data-gallery]');
  var main = gal ? gal.querySelector('[data-main]') : null;
  var stage = gal ? gal.querySelector('.gal-main') : null;
  var thumbs = gal ? [].slice.call(gal.querySelectorAll('[data-thumb]')) : [];
  var i = 0;

  // Thumbs are grouped in the gallery, so a photo's number is its data-thumb, never its DOM position.
  function thumbFor(n) {
    for (var k = 0; k < thumbs.length; k++) if (thumbs[k].getAttribute('data-thumb') === String(n)) return thumbs[k];
    return null;
  }
  function currentIndex() {
    if (!main) return 0;
    var src = main.getAttribute('src') || '';
    for (var k = 0; k < thumbs.length; k++) {
      if ((thumbs[k].getAttribute('data-src') || '') === src) return Number(thumbs[k].getAttribute('data-thumb'));
    }
    return -1;
  }
  function goToImage(n) {
    var t = thumbFor(n);
    if (!t) return;
    t.click();
    if (stage) stage.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function clearHot() {
    var old = stage && stage.querySelector('.xp-hot');
    if (old) old.remove();
  }
  function placeHot(tpl) {
    // A <template>'s markup lives in .content, so the visible card is the source for labels.
    clearHot();
    if (!tpl || !tpl.hasAttribute('data-xp-hot') || !stage) return;
    var img = Number(tpl.getAttribute('data-xp-hot-img'));
    if (currentIndex() !== img) return;
    var b = d.createElement('button');
    b.type = 'button';
    b.className = 'xp-hot';
    b.style.left = (Number(tpl.getAttribute('data-xp-hot-x')) * 100) + '%';
    b.style.top = (Number(tpl.getAttribute('data-xp-hot-y')) * 100) + '%';
    var lbl = card && card.querySelector('h3');
    b.setAttribute('aria-label', lbl ? lbl.textContent : '');
    b.addEventListener('click', function () { select(i); });
    stage.appendChild(b);
  }
  function select(n) {
    i = n;
    specs.forEach(function (b, k) { b.setAttribute('aria-pressed', k === n ? 'true' : 'false'); });
    var tpl = d.querySelector('[data-xp-detail="' + n + '"]');
    if (!tpl || !card) return;
    card.innerHTML = '';
    card.appendChild(tpl.content.cloneNode(true));
    card.hidden = false;
    var photo = card.querySelector('[data-xp-img]');
    if (photo) photo.addEventListener('click', function () { goToImage(Number(photo.getAttribute('data-xp-img'))); });
    placeHot(tpl);
  }
  specs.forEach(function (b, n) { b.addEventListener('click', function () { select(n); }); });
  // The gallery can move on its own (arrows, thumbs, swipe); keep the hotspot on the right photo only.
  if (main) {
    var obs = new MutationObserver(function () { var open = card && !card.hidden ? d.querySelector('[data-xp-detail="' + i + '"]') : null; placeHot(open); });
    obs.observe(main, { attributes: true, attributeFilter: ['src', 'srcset'] });
  }
})();
