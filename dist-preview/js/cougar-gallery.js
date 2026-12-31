(function () {
  'use strict';
  // Pages where every version button owns a photo in the gallery: choosing a version
  // shows that photo, so the picture always matches the model and colour in the picker.
  document.querySelectorAll('[data-gallery-sync]').forEach(function (root) {
    var thumbs = Array.from(root.querySelectorAll('[data-gallery] [data-thumb]'));
    root.querySelectorAll('.vsel button[data-img]').forEach(function (button) {
      var small = button.getAttribute('data-img');
      var chosen = thumbs.find(function (thumb) {
        var pic = thumb.querySelector('img');
        return pic && pic.getAttribute('src') === small;
      });
      if (chosen) button.addEventListener('click', function () { chosen.click(); });
    });
  });
})();
