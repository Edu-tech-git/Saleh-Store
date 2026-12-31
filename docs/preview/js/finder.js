// Home hero device finder: three uses, one card each. The cards are all in the HTML and only one is
// shown at a time, so nothing depends on this script to exist for the content to be read. This only
// moves between them, with the arrow keys, Home and End working like a normal tab list.
(function () {
  var d = document;
  var tabs = [].slice.call(d.querySelectorAll('[data-fd-tab]'));
  if (!tabs.length) return;
  var rtl = (d.documentElement.getAttribute('dir') || '') === 'rtl';

  function show(i, focus) {
    tabs.forEach(function (t, j) {
      var on = i === j;
      var panel = d.getElementById(t.getAttribute('aria-controls'));
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      if (!panel) return;
      panel.hidden = !on;
      if (!on) return;
      panel.classList.remove('is-in');
      void panel.offsetWidth;
      panel.classList.add('is-in');
    });
    if (focus) tabs[i].focus();
  }

  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { show(i); });
    t.addEventListener('keydown', function (e) {
      var n = tabs.length, j = -1;
      if (e.key === 'ArrowRight') j = rtl ? (i - 1 + n) % n : (i + 1) % n;
      else if (e.key === 'ArrowLeft') j = rtl ? (i + 1) % n : (i - 1 + n) % n;
      else if (e.key === 'ArrowDown') j = (i + 1) % n;
      else if (e.key === 'ArrowUp') j = (i - 1 + n) % n;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = n - 1;
      if (j > -1) { e.preventDefault(); show(j, true); }
    });
  });
})();
