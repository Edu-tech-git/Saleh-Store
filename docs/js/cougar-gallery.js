(function () {
  'use strict';
  var root = document.querySelector('[data-product="cougar-2082"]');
  if (!root) return;
  var thumbs = Array.from(root.querySelectorAll('[data-gallery] [data-thumb]'));
  root.querySelectorAll('.vsel button[data-img]').forEach(function (button) {
    var small = button.getAttribute('data-img');
    var chosen = thumbs.find(function (thumb) {
      var pic = thumb.querySelector('img');
      return pic && pic.getAttribute('src') === small;
    });
    if (chosen) button.addEventListener('click', function () { chosen.click(); });
  });
})();
