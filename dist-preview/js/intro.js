/* Installed-app intro.
   Runs only when the site is opened as an installed app (display-mode standalone or minimal-ui, or
   navigator.standalone on iOS). A normal browser tab, phone or desktop, never sees anything.
   Timing: reveal at max(1.8s, page ready), hard cap 3s so a slow connection can never trap anyone.
   Once per app launch, never on internal navigation. */
(function () {
  var d = document.documentElement;
  var app = (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: minimal-ui)').matches)) || navigator.standalone === true;
  if (!app) return;
  try {
    if (sessionStorage.getItem('alIntro')) return;
    sessionStorage.setItem('alIntro', '1');
  } catch (e) {}
  d.className += ' app-intro';
  var t0 = performance.now();
  var mb = document.querySelector('meta[name="al-base"]');
  var BASE = mb ? mb.getAttribute('content') || '' : '';

  function start() {
    var s = document.getElementById('intro');
    if (!s) return;
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var MIN = reduce ? 650 : 1800;
    var CAP = 3000;
    var done = false;

    if (!reduce) {
      var v = document.createElement('video');
      v.muted = true; v.defaultMuted = true; v.playsInline = true;
      v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.setAttribute('aria-hidden', 'true');
      v.preload = 'auto';
      v.src = BASE + '/video/flame-sm.mp4';
      s.insertBefore(v, s.firstChild);
      var pr = v.play();
      if (pr && pr.catch) pr.catch(function () {});
    }

    function reveal() {
      if (done) return;
      done = true;
      s.className = 'out';
      setTimeout(function () {
        if (s.parentNode) s.parentNode.removeChild(s);
        d.className = d.className.replace(' app-intro', '');
      }, 460);
    }

    function tick() {
      var el = performance.now() - t0;
      if (el >= CAP || (document.readyState === 'complete' && el >= MIN)) return reveal();
      setTimeout(tick, 90);
    }
    tick();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
