(function () {
  'use strict';
  // Prepare a draft; the visitor sends it in their own app. Never confirm delivery.
  var form = document.querySelector('[data-mf]');
  if (!form) return;

  var d = document;
  var ref = null;
  var internalId = null;
  var refDate = null;
  var refSlot = d.querySelector('[data-mf-ref]');
  var customerEl = form.querySelector('[name="mf-customer"]');
  var prepared = null;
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
  var newBtn = form.querySelector('[data-mf-new]');
  var errs = {
    customer: d.getElementById('mf-customer-e'),
    type: d.getElementById('mf-type-e'),
    fault: d.getElementById('mf-fault-e'),
    chan: d.getElementById('mf-channel-e'),
    contact: d.getElementById('mf-contact-e')
  };
  var fields = { customer: customerEl, type: typeEl, fault: faultEl, chan: chanEl, contact: contactEl };
  var at = function (k) { return form.getAttribute('data-' + k) || ''; };
  var en = d.documentElement.lang.toLowerCase().indexOf('en') === 0;

  function setErr(key, text) {
    var node = errs[key];
    if (!node) return;
    node.textContent = text || '';
    node.hidden = !text;
    if (text) fields[key].setAttribute('aria-invalid', 'true');
    else fields[key].removeAttribute('aria-invalid');
  }

  // Accept Arabic/Persian digits, ordinary Egyptian mobile formatting, and +20/0020.
  // Never silently strip letters or other invalid characters.
  function normalizedPhone(value) {
    var n = value.trim()
      .replace(/[\u0660-\u0669\u06F0-\u06F9]/g, function (c) {
        return String(c.charCodeAt(0) >= 0x06F0 ? c.charCodeAt(0) - 0x06F0 : c.charCodeAt(0) - 0x0660);
      })
      .replace(/[\s()\-]/g, '');
    if (/^(?:\+20|0020)1\d{9}$/.test(n)) n = '0' + n.replace(/^(?:\+20|0020)/, '');
    return /^01\d{9}$/.test(n) ? n : null;
  }

  function contactValue() {
    var value = (contactEl.value || '').trim();
    return chanEl.value === 'email' ? value : normalizedPhone(value);
  }

  function updateInputMode() {
    var email = chanEl.value === 'email';
    contactEl.setAttribute('inputmode', email ? 'email' : chanEl.value ? 'tel' : 'text');
    contactEl.setAttribute('autocomplete', email ? 'email' : chanEl.value ? 'tel' : 'off');
    contactEl.setAttribute('dir', 'ltr');
  }

  function customerName() {
    return (customerEl.value || '').trim().replace(/\s+/g, ' ');
  }

  function validate() {
    var first = null;
    var req = at('err-req');
    function check(key, error) {
      setErr(key, error);
      if (error && !first) first = fields[key];
    }
    var name = customerName();
    check('customer', !name ? req : (name.length > 80 || !/\p{L}/u.test(name)) ? at('err-name') : '');
    check('type', typeEl.value ? '' : req);
    var fault = (faultEl.value || '').trim();
    check('fault', !fault ? req : fault.length < 10 ? at('err-short') : '');
    check('chan', chanEl.value ? '' : req);
    var contact = (contactEl.value || '').trim();
    var value = contactValue();
    var error = '';
    if (!contact) error = req;
    else if (chanEl.value === 'email') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact)) error = at('err-mail');
    } else if (chanEl.value && !value) {
      error = en ? 'Enter a valid Egyptian mobile number (01… or +20 1…).'
        : 'اكتب رقم موبايل مصري صحيح (01 أو +20 1).';
    }
    check('contact', error);
    if (first && first.focus) first.focus();
    return !first;
  }

  function pick(el) {
    return el && el.selectedIndex > -1 ? el.options[el.selectedIndex].text : '';
  }

  // Cairo civil date at the time the first valid draft is prepared. The site cannot
  // observe actual delivery. Keep the date stable when retrying the same request.
  function cairoDate(now) {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Cairo', day: '2-digit', month: '2-digit', year: 'numeric'
    }).formatToParts(now).filter(function (part) { return part.type !== 'literal'; })
      .map(function (part) { return part.value; }).join('-');
  }

  // The human-readable reference can collide for people with the same name on the same
  // date; the separate staff identifier disambiguates without a database.
  function updateReference() {
    var name = customerName();
    ref = name && name.length <= 80 && /\p{L}/u.test(name) ? name + '-' + (refDate || cairoDate(new Date())) : null;
    if (refSlot) refSlot.textContent = ref || at('ref-placeholder');
  }

  function newInternalId() {
    var bytes = new Uint8Array(8);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes);
    else for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    return 'TK-' + Array.from(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('').toUpperCase();
  }

  function message() {
    var device = ((brandEl.value || '').trim() + ' ' + (modelEl.value || '').trim()).trim() || at('none');
    return [
      at('first') + ' — ' + ref,
      at('l-customer') + ': ' + customerName(),
      at('l-internal') + ': ' + internalId,
      at('l-type') + ': ' + pick(typeEl),
      at('l-device') + ': ' + device,
      at('l-fault') + ': ' + (faultEl.value || '').trim(),
      at('l-contact') + ': ' + pick(chanEl) + ' — ' + contactValue(),
      at('attach')
    ].join('\n');
  }

  function showStatus(text) {
    doneEl.textContent = text;
    doneEl.hidden = false;
  }

  function clearDraft() {
    prepared = null;
    sentBtn.disabled = true;
    doneEl.hidden = true;
    doneEl.textContent = '';
    waLink.setAttribute('href', at('wa'));
    mailLink.setAttribute('href', at('mail'));
    form.removeAttribute('data-mf-last-wa');
    form.removeAttribute('data-mf-last-mail');
    updateReference();
  }

  function prepare(kind) {
    if (!validate()) { clearDraft(); return null; }
    if (!internalId) { internalId = newInternalId(); refDate = cairoDate(new Date()); }
    updateReference();
    var text = message();
    var url = kind === 'wa'
      ? at('wa') + '?text=' + encodeURIComponent(text)
      : at('mail') + '?subject=' + encodeURIComponent(at('subject') + ' ' + ref) + '&body=' + encodeURIComponent(text);
    prepared = { kind: kind, text: text };
    form.setAttribute('data-mf-last-' + kind, url);
    sentBtn.disabled = false;
    if (newBtn) newBtn.hidden = false;
    showStatus((en ? 'Draft prepared. Send it in your app. Reference: ' : 'الرسالة جاهزة للإرسال من التطبيق. الرقم المرجعي: ') + ref);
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
  form.addEventListener('submit', function (e) { e.preventDefault(); validate(); });

  [customerEl, typeEl, brandEl, modelEl, faultEl, chanEl, contactEl].forEach(function (el) {
    var key = el === customerEl ? 'customer' : el === typeEl ? 'type' : el === faultEl ? 'fault' : el === chanEl ? 'chan' : el === contactEl ? 'contact' : null;
    function changed() {
      clearDraft();
      if (key) setErr(key, '');
      if (el === chanEl) { updateInputMode(); setErr('contact', ''); }
    }
    el.addEventListener('input', changed);
    el.addEventListener('change', changed);
  });

  // Starting a second request is a deliberate act, not a side effect of editing a field. The first
  // press arms it, the second one clears everything: fields, reference, Cairo date and the draft.
  var armed = 0;
  function disarm() {
    armed = 0;
    if (!newBtn) return;
    newBtn.textContent = newBtn.getAttribute('data-label');
    newBtn.classList.remove('is-armed');
  }
  if (newBtn) {
    newBtn.addEventListener('click', function () {
      if (!armed) {
        armed = setTimeout(disarm, 5000);
        newBtn.textContent = newBtn.getAttribute('data-confirm-label');
        newBtn.classList.add('is-armed');
        return;
      }
      clearTimeout(armed);
      disarm();
      [customerEl, brandEl, modelEl, faultEl, contactEl].forEach(function (el) { if (el) el.value = ''; });
      if (chanEl) chanEl.value = chanEl.options && chanEl.options.length ? chanEl.options[0].value : '';
      if (typeEl) typeEl.value = '';
      internalId = null; refDate = null; prepared = null;
      Object.keys(errs).forEach(function (k) { setErr(k, ''); });
      doneEl.hidden = true; doneEl.textContent = '';
      clearDraft();
      updateInputMode();
      newBtn.hidden = true;
      showStatus(en ? 'The form is clear. The new request gets its own staff reference inside the message.' : 'الفورم اتفضى. الطلب الجديد بياخد رقمه الداخلي الخاص في الرسالة.');
      if (customerEl) customerEl.focus();
    });
  }

  sentBtn.addEventListener('click', function () {
    if (!prepared || !validate() || prepared.text !== message()) {
      clearDraft();
      return;
    }
    // Explicitly the customer's own report that they sent the message, never delivery confirmation.
    showStatus((en ? 'You marked the message as sent. The site cannot verify delivery. Reference: '
      : 'سجّلت أنك أرسلت الرسالة. الموقع لا يتحقق من وصولها. الرقم المرجعي: ') + ref);
    sentBtn.disabled = true;
  });
  clearDraft();
  updateInputMode();
})();
