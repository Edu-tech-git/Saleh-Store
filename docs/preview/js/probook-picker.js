'use strict';
(function () {
  var picker = document.querySelector('[data-probook-picker]');
  if (!picker) return;
  var fallback = document.querySelector('[data-probook-fallback]');
  var controls = Array.from(picker.querySelectorAll('select'));
  var links = Array.from(document.querySelectorAll('[data-product] [data-wa-link], .stickybar [data-wa-link]'));
  var buttons = Array.from(fallback.querySelectorAll('button[data-ver]'));
  var apply = function (id) {
    var button = buttons.find(function (b) { return b.dataset.ver === id; });
    if (!button) return false;
    button.click();
    if (!links.length || !links.every(function (a) { return a.dataset.ver === id; })) return false;
    controls.forEach(function (s) { s.value = id; });
    return true;
  };
  // Open on the version named in the address when there is one (a card that picked 8GB hands it
  // over in the link), otherwise the first one.
  var want = new URLSearchParams(location.search).get('variant');
  var start = (want && buttons.some(function (b) { return b.dataset.ver === want; })) ? want : buttons[0].dataset.ver;
  if (!buttons.length || !apply(start)) return;
  controls.forEach(function (s) {
    s.addEventListener('change', function () {
      if (!apply(s.value)) { picker.hidden = true; fallback.hidden = false; }
    });
  });
  fallback.hidden = true;
  picker.hidden = false;
}());
