(function () {
  'use strict';
  // The maintenance form writes a ready message and hands it to the visitor's own WhatsApp or mail
  // app. Nothing is uploaded, stored or sent by the site, and the page never claims otherwise.
  var form = document.querySelector('[data-mf]');
  if (!form) return;

  var d = document;
  var ref = 'TK-' + (1000 + Math.floor(Math.random() * 9000));
  // The customer has to be able to read the reference before sending, because the email fallback
  // tells them to quote it. Same value as the message and the confirmation line.
  [].forEach.call(document.querySelectorAll('[data-mf-ref]'), function (slot) { slot.textContent = ref; });
  var typeEl = form.querySelector('[name="mf-type"]');
  var brandEl = form.querySelector('[name="mf-brand"]');
  var modelEl = form.querySelector('[name="mf-model"]');
  var faultEl = form.querySelector('[name="mf-fault"]');
  var chanEl = form.querySelector('[name="mf-channel"]');
  var contactEl = form.querySelector('[name="mf-contact"]');
  var waLink = form.querySelector('[data-mf-wa]');
  var mailLink = form.querySelector('[data-mf-mail]');
  var sentBtn = form.querySelector('[data-mf-sent]');
  var doneEl = form.querySelector('[data-mf-done]');
  var errs = {
    type: d.getElementById('mf-type-e'),
    fault: d.getElementById('mf-fault-e'),
    chan: d.getElementById('mf-channel-e'),
    contact: d.getElementById('mf-contact-e')
  };
  var at = function (k) { return form.getAttribute('data-' + k) || ''; };

  function setErr(node, text) {
    if (!node) return;
    node.textContent = text || '';
    node.hidden = !text;
  }
  function clear() {
    Object.keys(errs).forEach(function (k) { setErr(errs[k], ''); });
  }
  function validate() {
    var first = null;
    var req = at('err-req');
    if (!typeEl.value) { setErr(errs.type, req); first = first || typeEl; } else setErr(errs.type, '');
    var fault = (faultEl.value || '').trim();
    if (!fault) { setErr(errs.fault, req); first = first || faultEl; }
    else if (fault.length < 10) { setErr(errs.fault, at('err-short')); first = first || faultEl; }
    else setErr(errs.fault, '');
    if (!chanEl.value) { setErr(errs.chan, req); first = first || chanEl; } else setErr(errs.chan, '');
    var contact = (contactEl.value || '').trim();
    if (!contact) { setErr(errs.contact, req); first = first || contactEl; }
    else if (chanEl.value === 'email') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact)) { setErr(errs.contact, at('err-mail')); first = first || contactEl; }
      else setErr(errs.contact, '');
    } else {
      if (!/^01\d{9}$/.test(contact)) { setErr(errs.contact, at('err-phone')); first = first || contactEl; }
      else setErr(errs.contact, '');
    }
    if (first && first.focus) first.focus();
    return !first;
  }
  function pick(el) {
    return el && el.selectedIndex > -1 ? el.options[el.selectedIndex].text : '';
  }
  function message() {
    var device = ((brandEl.value || '').trim() + ' ' + (modelEl.value || '').trim()).trim() || at('none');
    return [
      at('first') + ' — ' + ref,
      at('l-type') + ': ' + pick(typeEl),
      at('l-device') + ': ' + device,
      at('l-fault') + ': ' + (faultEl.value || '').trim(),
      at('l-contact') + ': ' + pick(chanEl) + ' — ' + (contactEl.value || '').trim(),
      at('attach')
    ].join('\n');
  }
  // The prepared addresses are kept on the form so the message can be checked before it opens.
  function prepare(kind) {
    if (!validate()) return null;
    var url = kind === 'wa'
      ? at('wa') + '?text=' + encodeURIComponent(message())
      : at('mail') + '?subject=' + encodeURIComponent(at('subject') + ' ' + ref) + '&body=' + encodeURIComponent(message());
    form.setAttribute('data-mf-last-' + kind, url);
    return url;
  }
  waLink.addEventListener('click', function (e) {
    var url = prepare('wa');
    if (!url) { e.preventDefault(); return; }
    waLink.setAttribute('href', url);
  });
  mailLink.addEventListener('click', function (e) {
    var url = prepare('mail');
    if (!url) { e.preventDefault(); return; }
    mailLink.setAttribute('href', url);
  });
  // Enter inside a text field must not reload the page with the values in the address bar.
  form.addEventListener('submit', function (e) { e.preventDefault(); validate(); });
  [typeEl, chanEl].forEach(function (el) {
    el.addEventListener('change', function () {
      if (el === typeEl) setErr(errs.type, '');
      if (el === chanEl) setErr(errs.chan, '');
    });
  });
  [faultEl, contactEl].forEach(function (el) {
    el.addEventListener('input', function () { setErr(el === faultEl ? errs.fault : errs.contact, ''); });
  });
  sentBtn.addEventListener('click', function () {
    doneEl.textContent = at('done').replace('{ref}', ref);
    doneEl.hidden = false;
    clear();
  });
})();
