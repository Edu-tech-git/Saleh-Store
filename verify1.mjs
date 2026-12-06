import { launch, newPage, kill } from '/home/sandbox/work/cdp.mjs';
const base = 'http://127.0.0.1:8099/Saleh-Store';
await launch();
const p = await newPage();
await p.init(390, 844, 2);
const dump = async (label) => {
  const s = await p.eval("(()=>{var m=document.querySelector('[data-main]');var c=document.querySelector('.g-count');return {currentSrc:m&&m.currentSrc.split('/').pop(), count:c&&c.textContent, cur:[].slice.call(document.querySelectorAll('.thumb')).map(t=>t.getAttribute('aria-current')), msgprev:!!document.querySelector('.msgprev')};})()");
  console.log(label, JSON.stringify(s));
};
await p.goto(base + '/product/hp-probook-650-g2/');
await dump('INITIAL');
await p.shot('/downloads/p1-prod-1.png');
for (const sel of ['[data-thumb="1"]', '.g-arrow.next', '.g-arrow.prev']) {
  await p.tap(sel);
  await dump('AFTER TAP ' + sel);
  await p.shot('/downloads/p1-prod-' + sel.replace(/[^a-z0-9]/gi,'') + '.png');
}
// version block geometry
console.log('vsel', JSON.stringify(await p.eval(`(()=>{
  var vs=[].slice.call(document.querySelectorAll('.vsel .vopt'));
  return vs.map(function(b){var r=b.getBoundingClientRect();var t=b.querySelector('.vopt-txt b'),s=b.querySelector('.vopt-txt small');
    return {w:Math.round(r.width),h:Math.round(r.height),pressed:b.getAttribute('aria-pressed'),label:t.textContent,labelOverflow:t.scrollWidth>t.clientWidth+1,sub:s.textContent,subOverflow:s.scrollWidth>s.clientWidth+1};});
})()`)));
console.log('priceRowTop', await p.eval("Math.round(document.querySelector('.price-row').getBoundingClientRect().top)"));
await p.tap('.vsel .vopt[data-ver="8"]');
console.log('after version tap', JSON.stringify(await p.eval("({pressed:[].slice.call(document.querySelectorAll('.vsel .vopt')).map(b=>b.getAttribute('aria-pressed')), chips:[].slice.call(document.querySelectorAll('[data-specs] .spec')).map(s=>s.textContent), href:document.querySelector('[data-wa-link]').href.slice(0,140)})")));
await p.shot('/downloads/p1-prod-version8.png');
await p.eval("document.querySelector('.price-row').scrollIntoView({block:'center'})");
await p.shot('/downloads/p1-prod-version-block.png');
// contact page
await p.goto(base + '/contact/');
console.log('map', JSON.stringify(await p.eval(`(()=>{var f=document.querySelector('iframe.map');if(!f)return {found:false};var r=f.getBoundingClientRect();return {found:true,title:f.title,loading:f.loading,w:Math.round(r.width),h:Math.round(r.height),src:f.src.slice(0,60)};})()`)));
console.log('overflow', JSON.stringify(await p.eval("({docW:document.documentElement.scrollWidth,winW:innerWidth})")));
await p.eval("window.scrollTo(0, 420)");
await new Promise(r=>setTimeout(r,2500));
await p.shot('/downloads/p1-contact-map.png');
p.close(); kill();
