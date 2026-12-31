(function () {
  'use strict';
  // The feedback form writes a ready message and hands it to the visitor's own mail app. The site
  // never posts anything and never says "sent", because it cannot know that it was.
  var box = document.getElementById('fb');
  if (!box) return;
  var d = document;
  var form = box.querySelector('[data-fb-form]');
  var msg = box.querySelector('[data-fb-msg]');
  var t = d.documentElement.lang === 'en'
    ? { subj: 'Feedback from the website', rate: 'Rating', comment: 'Comment', name: 'Name', contact: 'Contact', kind: 'About', sale: 'Sales', service: 'Repair', need: 'Write your comment first, then send.', opened: 'The message is ready in your mail app. Press send there.', none: '-' }
    : { subj: 'رأي من الموقع', rate: 'التقييم', comment: 'التعليق', name: 'الاسم', contact: 'التواصل', kind: 'بخصوص', sale: 'بيع', service: 'صيانة', need: 'اكتب رأيك الأول، وبعدها ابعت.', opened: 'الرسالة اتجهزت في برنامج البريد عندك. دوس إرسال من هناك.', none: '-' };
  var last = null;

  function open(e) {
    last = e && e.currentTarget ? e.currentTarget : d.activeElement;
    box.hidden = false;
    d.documentElement.classList.add('fb-open');
    var first = box.querySelector('textarea, input, button');
    if (first) first.focus();
  }
  function close() {
    box.hidden = true;
    d.documentElement.classList.remove('fb-open');
    if (last && last.focus) last.focus();
  }
  d.querySelectorAll('[data-fb-open]').forEach(function (b) { b.addEventListener('click', open); });
  box.addEventListener('click', function (e) {
    if (e.target.closest('[data-fb-close]') || e.target === box) close();
  });
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || box.hidden) return;
    close();
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var comment = (form.querySelector('[name="fb-comment"]').value || '').trim();
    if (!comment) {
      msg.textContent = t.need; msg.hidden = false;
      form.querySelector('[name="fb-comment"]').focus();
      return;
    }
    var rating = (form.querySelector('[name="fb-rating"]:checked') || {}).value || '';
    var name = (form.querySelector('[name="fb-name"]').value || '').trim();
    var contact = (form.querySelector('[name="fb-contact"]').value || '').trim();
    var kind = (form.querySelector('[name="fb-kind"]:checked') || {}).value === 'service' ? t.service : t.sale;
    var lines = [t.rate + ': ' + rating + ' / 5', t.comment + ': ' + comment];
    if (name) lines.push(t.name + ': ' + name);
    if (contact) lines.push(t.contact + ': ' + contact);
    lines.push(t.kind + ': ' + kind);
    var href = 'mailto:' + box.getAttribute('data-fb-to') +
      '?subject=' + encodeURIComponent(t.subj + ' — ' + rating + '/5 — ' + kind) +
      '&body=' + encodeURIComponent(lines.join('\n'));
    msg.textContent = t.opened; msg.hidden = false;
    // Kept on the element so the prepared message can be inspected (and tested) before it opens.
    box.setAttribute('data-fb-last', href);
    window.location.href = href;
  });
})();
