'use strict';
// Deterministic checks for the three motion defects U.C found plus the hold-to-confirm and reduced
// motion paths. No browser and no network: the script runs motion.js against a minimal DOM stub, so
// a race that needs a real pointer to reproduce still fails here every time.
const vm = require('vm'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'motion.js'), 'utf8');
class El {
  constructor(name) {
    this.name = name; this.attrs = {}; this.classes = new Set(); this.child = []; this.events = {};
    this.style = { setProperty: (k, v) => (this.style[k] = String(v)), transform: '' };
    this.classList = { add: x => this.classes.add(x), remove: x => this.classes.delete(x), contains: x => this.classes.has(x) };
    this.hidden = false; this.offsetWidth = 100;
  }
  addEventListener(k, f) { (this.events[k] ??= []).push(f); }
  emit(k, ev = {}) { for (const f of this.events[k] || []) f({ target: this, preventDefault() {}, stopPropagation() {}, ...ev }); }
  querySelector(s) { return this.child.find(x => x.name === s) || null; }
  querySelectorAll(s) { const v = this.querySelector(s); return v ? [v] : []; }
  closest(s) { return s.split(/, */).includes(this.name) ? this : null; }
  getAttribute(s) { return this.attrs[s] ?? null; }
  setAttribute(s, v) { this.attrs[s] = String(v); }
  removeAttribute(s) { delete this.attrs[s]; }
  hasAttribute(s) { return s in this.attrs; }
  appendChild(x) { this.child.push(x); x.parentNode = this; }
  removeChild(x) { this.child = this.child.filter(c => c !== x); x.parentNode = null; }
  insertBefore(x) { this.child.push(x); x.parentNode = this; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; }
}
function setup(reduce = false) {
  const card = new El('.p-card'), mag = new El('.show-all'), stage = new El('.p-stage'), img = new El('img');
  const fav = new El('[data-fav]'), bar = new El('[data-fav-bar]'), clear = new El('[data-fav-clear]');
  const done = new El('[data-fav-done]'), num = new El('[data-fav-n]'), word = new El('[data-fav-word]'), toggle = new El('.acc-chip');
  img.complete = false; img.naturalWidth = 0; stage.appendChild(img);
  fav.setAttribute('data-fav', 'test'); bar.appendChild(num); bar.appendChild(word); done.hidden = true;
  const d = new El('document'), w = new El('window'), raf = new Map(), timers = [];
  let id = 0;
  const map = { '.p-card': [card], '.show-actions .btn-red, .show-all': [mag], '.p-stage': [stage], '[data-fav]': [fav], '[data-fav-bar]': [bar], '[data-fav-clear]': [clear], '[data-fav-done]': [done] };
  d.querySelectorAll = s => map[s] || [];
  d.querySelector = s => d.querySelectorAll(s)[0] || null;
  d.getElementById = () => null; d.createElement = s => new El(s);
  w.matchMedia = s => ({ matches: s.includes('reduce') ? reduce : true });
  w.localStorage = { getItem: () => null, setItem() {} };
  w.requestAnimationFrame = f => { raf.set(++id, f); return id; };
  w.cancelAnimationFrame = i => raf.delete(i);
  vm.runInNewContext(source, { document: d, window: w, setTimeout: f => timers.push(f) });
  const frame = t => { const p = [...raf.values()]; raf.clear(); for (const f of p) f(t); };
  return { d, card, mag, stage, img, fav, bar, clear, done, num, toggle, frame, raf, timers };
}
let n = 0;
const ok = (name, cond, detail = '') => { n++; assert.ok(cond, name + (detail ? ' — ' + detail : '')); console.log('PASS | ' + name + (detail ? ' | ' + detail : '')); };

let a = setup();
ok('skeleton enters wait', a.stage.classes.has('mq-wait'));
a.img.emit('load');
ok('skeleton releases on load', !a.stage.classes.has('mq-wait'));
a = setup(); a.img.emit('error');
ok('skeleton releases on error', !a.stage.classes.has('mq-wait'));

// The race: pointermove queues a frame, pointerleave lands before it runs.
a = setup();
a.card.emit('pointermove', { clientX: 10, clientY: 20, pointerType: 'mouse' });
a.card.emit('pointerleave'); a.frame(10);
ok('tilt leaves no transform after pointerleave', a.card.style.transform === '', JSON.stringify(a.card.style.transform));
a = setup();
a.mag.emit('pointermove', { clientX: 10, clientY: 20, pointerType: 'mouse' });
a.mag.emit('pointerleave'); a.frame(10);
ok('magnetic leaves no transform after pointerleave', a.mag.style.transform === '', JSON.stringify(a.mag.style.transform));
a = setup();
a.card.emit('pointermove', { clientX: 10, clientY: 20, pointerType: 'mouse' });
a.frame(10);
ok('tilt still applies while the pointer is on the card', /rotateX/.test(a.card.style.transform), a.card.style.transform);
a = setup();
a.card.emit('pointermove', { clientX: 10, clientY: 20, pointerType: 'mouse' });
a.card.emit('pointercancel'); a.frame(10);
ok('tilt clears on pointercancel', a.card.style.transform === '');

a = setup(true);
a.d.emit('click', { target: a.toggle }); a.d.emit('click', { target: a.fav });
ok('reduced motion registers no pointer listeners', !(a.card.events.pointermove || []).length && !(a.mag.events.pointermove || []).length);
ok('reduced motion keeps favourites working', a.fav.getAttribute('aria-pressed') === 'true');

a = setup();
a.d.emit('click', { target: a.fav });
a.clear.emit('keydown', { key: ' ' }); a.frame(10); a.frame(500); a.clear.emit('keyup', { key: ' ' }); a.frame(1100);
ok('short keyboard hold keeps the favourites', String(a.num.textContent) === '1', String(a.num.textContent));
a.clear.emit('keydown', { key: ' ' }); a.frame(1500); a.frame(2500);
ok('long keyboard hold clears them', String(a.num.textContent) === '0' && a.done.hidden === false);

console.log('MOTION CHECKS PASS: ' + n);
