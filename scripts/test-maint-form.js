'use strict';
// Dependency-free behavior regression test. No external app opens and no message is sent.
// Run: node scripts/test-maint-form.js
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { webcrypto } = require('node:crypto');
const path = require('node:path');
const script = fs.readFileSync(path.join(__dirname, '../public/js/maint-form.js'), 'utf8');
let passed = 0;
function test(name, fn) { fn(); passed++; console.log('PASS ' + name); }

class El {
  constructor(value = '') { this.value = value; this.hidden = true; this.disabled = false; this.textContent = ''; this.attrs = {}; this.listeners = {}; this.options = []; this.selectedIndex = -1; }
  addEventListener(name, fn) { (this.listeners[name] ??= []).push(fn); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  focus() { this.focused = true; }
  emit(name) {
    const event = { prevented: false, preventDefault() { this.prevented = true; } };
    for (const listener of this.listeners[name] || []) listener(event);
    return event;
  }
  change(value) {
    this.value = value;
    this.selectedIndex = this.options.findIndex(x => x.value === value);
    this.emit('input');
    this.emit('change');
  }
}
function setup(lang) {
  const refSlot = new El();
  const f = new El(), customer = new El(), type = new El(), brand = new El(), model = new El(), fault = new El(), channel = new El(), contact = new El(), wa = new El(), mail = new El(), sent = new El(), done = new El();
  type.options = [{ value: '', text: 'Choose' }, { value: 'laptop', text: 'Laptop' }];
  channel.options = [{ value: '', text: 'Choose' }, { value: 'wa', text: 'WhatsApp' }, { value: 'phone', text: 'Phone' }, { value: 'email', text: 'Email' }];
  const nodes = { '[name="mf-customer"]': customer, '[name="mf-type"]': type, '[name="mf-brand"]': brand, '[name="mf-model"]': model, '[name="mf-fault"]': fault, '[name="mf-channel"]': channel, '[name="mf-contact"]': contact, '[data-mf-wa]': wa, '[data-mf-mail]': mail, '[data-mf-sent]': sent, '[data-mf-done]': done };
  f.querySelector = s => nodes[s];
  const errors = Object.fromEntries(['customer', 'type', 'fault', 'channel', 'contact'].map(x => ['mf-' + x + '-e', new El()]));
  for (const [k, v] of Object.entries({ first: 'Maintenance request', 'ref-placeholder': 'Enter your name', 'l-customer': 'Customer', 'l-internal': 'Internal ID', 'err-name': 'Invalid name', 'l-type': 'Type', 'l-device': 'Device', 'l-fault': 'Fault', 'l-contact': 'Contact', none: '-', attach: 'I will attach photos manually.', subject: 'Maintenance', 'err-req': 'Required', 'err-short': 'Too short', 'err-mail': 'Invalid email', 'err-phone': 'Invalid phone', wa: 'https://wa.me/201229982512', mail: 'mailto:salehlapstore@gmail.com' })) f.setAttribute('data-' + k, v);
  const context = { crypto: webcrypto, document: { documentElement: { lang }, querySelector: sel => sel === '[data-mf]' ? f : sel === '[data-mf-ref]' ? refSlot : null, getElementById: id => errors[id] } };
  // No fetch, storage, navigation, or network globals are provided to the script.
  vm.runInNewContext(script, context);
  function valid(method = 'wa', value = '01234567890') {
    customer.change(lang === 'ar' ? 'عمر تجريبي' : 'Sample Omar'); type.change('laptop'); brand.change('HP'); model.change('Test model'); fault.change('A fictional test fault only'); channel.change(method); contact.change(value);
  }
  return { f, refSlot, customer, type, brand, model, fault, channel, contact, wa, mail, sent, done, errors, valid };
}
for (const lang of ['ar', 'en']) {
  const label = lang.toUpperCase() + ' ';
  test(label + 'cannot mark an empty form as sent', () => {
    const a = setup(lang); assert.equal(a.sent.disabled, true); a.sent.emit('click'); assert.equal(a.done.hidden, true);
  });
  test(label + 'empty WhatsApp draft blocked; focus + aria-invalid', () => {
    const a = setup(lang); assert.equal(a.wa.emit('click').prevented, true);
    assert.equal(a.customer.focused, true); assert.equal(a.customer.getAttribute('aria-invalid'), 'true');
    assert.equal(a.f.getAttribute('data-mf-last-wa'), null);
  });
  test(label + 'Enter never submits form', () => { const a = setup(lang); assert.equal(a.f.emit('submit').prevented, true); });
  test(label + 'customer name is required', () => {
    const a = setup(lang); a.valid(); a.customer.change('  ');
    assert.equal(a.wa.emit('click').prevented, true); assert.equal(a.customer.getAttribute('aria-invalid'), 'true');
    a.customer.change('123'); assert.equal(a.wa.emit('click').prevented, true);
  });
  test(label + 'visible reference matches draft and confirmation; name edits reset it', () => {
    const a = setup(lang);
    assert.equal(a.refSlot.textContent, 'Enter your name');
    a.valid();
    const preview = a.refSlot.textContent;
    assert.match(preview, /(?:عمر تجريبي|Sample Omar)-\d{2}-\d{2}-\d{4}/);
    a.wa.emit('click');
    const current = a.refSlot.textContent;
    assert.ok(new URL(a.wa.getAttribute('href')).searchParams.get('text').includes(current));
    a.sent.emit('click');
    assert.ok(a.done.textContent.includes(current));
    a.customer.change('Updated name');
    assert.match(a.refSlot.textContent, /^Updated name-/);
    assert.equal(a.sent.disabled, true);
    a.customer.change('123');
    assert.equal(a.refSlot.textContent, 'Enter your name');
  });
  test(label + 'date/name is the customer reference; internal ID disambiguates', () => {
    const a = setup(lang), b = setup(lang); a.valid(); b.valid(); a.wa.emit('click'); b.wa.emit('click');
    const date = new Intl.DateTimeFormat('en-GB', {timeZone:'Africa/Cairo',day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date()).replaceAll('/', '-');
    const expected = (lang === 'ar' ? 'عمر تجريبي' : 'Sample Omar') + '-' + date;
    assert.ok(a.done.textContent.includes(expected)); assert.ok(b.done.textContent.includes(expected));
    assert.ok(!a.done.textContent.includes('TK-'));
    const t1 = new URL(a.wa.getAttribute('href')).searchParams.get('text'), t2 = new URL(b.wa.getAttribute('href')).searchParams.get('text');
    assert.ok(t1.includes(expected)); assert.ok(t2.includes(expected));
    assert.notEqual(t1.match(/TK-[A-F0-9]{16}/)[0], t2.match(/TK-[A-F0-9]{16}/)[0]);
  });
  test(label + 'invalid short fault rejected', () => {
    const a = setup(lang); a.valid(); a.fault.change('short');
    assert.equal(a.wa.emit('click').prevented, true); assert.equal(a.fault.getAttribute('aria-invalid'), 'true');
  });
  for (const value of ['01234567890', '٠١٢٣٤٥٦٧٨٩٠', '۰۱۲۳۴۵۶۷۸۹۰', '+20 123 456 7890', '0020-123-456-7890']) {
    test(label + 'valid Egyptian mobile ' + value, () => {
      const a = setup(lang); a.valid('wa', value); assert.equal(a.contact.getAttribute('inputmode'), 'tel');
      assert.equal(a.wa.emit('click').prevented, false);
      const url = new URL(a.wa.getAttribute('href'));
      assert.equal(url.origin + url.pathname, 'https://wa.me/201229982512');
      assert.match(url.searchParams.get('text'), /01234567890/);
      assert.match(url.searchParams.get('text'), /TK-[A-F0-9]{16}/);
      assert.equal(a.sent.disabled, false); assert.equal(a.done.hidden, false);
    });
  }
  test(label + 'invalid phone and letters rejected', () => {
    const a = setup(lang); a.valid('wa', '0123456789x0'); assert.equal(a.wa.emit('click').prevented, true);
    a.contact.change('123'); assert.equal(a.wa.emit('click').prevented, true);
  });
  test(label + 'invalid email rejected; email keyboard enabled', () => {
    const a = setup(lang); a.valid('email', 'bad@'); assert.equal(a.contact.getAttribute('inputmode'), 'email'); assert.equal(a.mail.emit('click').prevented, true);
  });
  test(label + 'valid email draft addressed to shop; message encoded', () => {
    const a = setup(lang); a.valid('email', 'test@example.invalid'); a.fault.change('Test & question? #1');
    assert.equal(a.mail.emit('click').prevented, false);
    const url = new URL(a.mail.getAttribute('href'));
    assert.equal(url.pathname, 'salehlapstore@gmail.com');
    assert.match(url.searchParams.get('subject'), /(?:عمر تجريبي|Sample Omar)-\d{2}-\d{2}-\d{4}/);
    assert.match(url.searchParams.get('body'), /TK-[A-F0-9]{16}/);
    assert.match(url.searchParams.get('body'), /Test & question\? #1/);
    assert.match(url.searchParams.get('body'), /test@example.invalid/);
  });
  test(label + 'retry through both channels preserves reference', () => {
    const a = setup(lang); a.valid(); a.wa.emit('click'); a.mail.emit('click');
    const r1 = new URL(a.wa.getAttribute('href')).searchParams.get('text').match(/TK-[A-F0-9]{16}/)[0];
    const r2 = new URL(a.mail.getAttribute('href')).searchParams.get('body').match(/TK-[A-F0-9]{16}/)[0];
    assert.equal(r1, r2);
  });
  test(label + 'edit invalidates draft and disables sent status', () => {
    const a = setup(lang); a.valid(); a.wa.emit('click'); a.model.change('Updated model');
    assert.equal(a.sent.disabled, true); assert.equal(a.done.hidden, true);
    assert.equal(a.f.getAttribute('data-mf-last-wa'), null);
    assert.equal(a.wa.getAttribute('href'), 'https://wa.me/201229982512');
  });
  test(label + 'explicit sent marker cannot claim verified delivery', () => {
    const a = setup(lang); a.valid(); a.wa.emit('click'); a.sent.emit('click');
    assert.match(a.done.textContent, lang === 'en' ? /cannot verify delivery/ : /لا يتحقق من وصولها/);
    assert.equal(a.sent.disabled, true);
  });
}
console.log(passed + ' behavior checks passed; no external messages sent.');
