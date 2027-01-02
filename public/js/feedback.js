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

  // Everything behind the dialog is taken out of the page while it is open, so a keyboard or a screen
  // reader cannot wander into the footer underneath it.
  function behind(on) {
    var kids = d.body ? d.body.children : [];
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i];
      if (el === box || /^(SCRIPT|STYLE|LINK)$/.test(el.tagName)) continue;
      if (on) el.setAttribute('inert', '');
      else el.removeAttribute('inert');
    }
  }
  function focusables() {
    return [].slice.call(box.querySelectorAll('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])'))
      .filter(function (el) { return !el.disabled && !el.hidden && el.offsetWidth > 0; });
  }
  function open(e) {
    last = e && e.currentTarget ? e.currentTarget : d.activeElement;
    box.hidden = false;
    d.documentElement.classList.add('fb-open');
    behind(true);
    var first = box.querySelector('textarea, input, button');
    if (first) first.focus();
  }
  function close() {
    box.hidden = true;
    d.documentElement.classList.remove('fb-open');
    behind(false);
    if (last && last.focus) last.focus();
  }
  d.querySelectorAll('[data-fb-open]').forEach(function (b) { b.addEventListener('click', open); });
  box.addEventListener('click', function (e) {
    if (e.target.closest('[data-fb-close]') || e.target === box) close();
  });
  d.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return;
    // Tab and Shift+Tab cycle inside the dialog instead of walking out into the page behind it.
    var list = focusables();
    if (!list.length) return;
    var first = list[0], lastEl = list[list.length - 1], at = d.activeElement;
    if (e.shiftKey && (at === first || !box.contains(at))) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && (at === lastEl || !box.contains(at))) { e.preventDefault(); first.focus(); }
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
