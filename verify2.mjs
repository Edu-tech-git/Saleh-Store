import { launch, newPage, kill } from '/home/sandbox/work/cdp.mjs';
const base = 'http://127.0.0.1:8099/Saleh-Store';
await launch();
const p = await newPage();
await p.init(390, 844, 2);
const vinfo = async () => JSON.stringify(await p.eval(`(()=>[].slice.call(document.querySelectorAll('.vsel .vopt')).map(function(b){var r=b.getBoundingClientRect(),t=b.querySelector('.vopt-txt b'),s=b.querySelector('.vopt-txt small');return {w:Math.round(r.width),h:Math.round(r.height),pressed:b.getAttribute('aria-pressed'),text:b.textContent.trim().replace(/\\s+/g,' '),overflow:t.scrollWidth>t.clientWidth+1||s.scrollWidth>s.clientWidth+1};}))()`));
for (const [lang, url] of [['ar','/product/hp-probook-650-g2/'],['en','/en/product/hp-probook-650-g2/']]) {
  await p.goto(base + url);
  console.log(lang, 'vsel', await vinfo());
  console.log(lang, 'condBadge', await p.eval("document.querySelector('.g-badges') && document.querySelector('.g-badges').textContent.trim()"));
  console.log(lang, 'bodyHasNew', await p.eval("document.body.innerText.match(/جديد|\\bNew\\b/gi)"));
  await p.eval("document.querySelector('.fg-h').scrollIntoView({block:'start'}); window.scrollBy(0,-90)");
  await p.shot('/downloads/p1-' + lang + '-vsel.png');
  await p.tap('.vsel .vopt[data-ver="8"]');
  console.log(lang, 'after tap', await vinfo());
  await p.shot('/downloads/p1-' + lang + '-vsel-selected.png');
}
p.close(); kill();
