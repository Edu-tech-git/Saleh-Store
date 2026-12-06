import { launch, newPage, kill } from '/home/sandbox/work/cdp.mjs';
const base = 'http://127.0.0.1:4173';
await launch();

// --- 1. normal tab: no intro ---
let p = await newPage();
await p.init(390, 844, 2);
await p.goto(base + '/', 700);
console.log('normal tab', JSON.stringify(await p.eval("({cls:document.documentElement.className,intro:(document.getElementById('intro')||{}).id?getComputedStyle(document.getElementById('intro')).display:'none',sw:document.documentElement.scrollWidth})")));
await p.shot('/downloads/p3c-normal-tab-390.png');
p.close();

// --- 2. installed app (display-mode standalone) ---
p = await newPage();
await p.init(390, 844, 2);
await p.send('Emulation.setEmulatedMedia', { features: [{ name: 'display-mode', value: 'standalone' }] });
await p.send('Page.navigate', { url: base + '/' });
await new Promise(r => setTimeout(r, 900));
console.log('app mode class', await p.eval("document.documentElement.className"));
await p.shot('/downloads/p3c-intro-mid.png');
const t0 = Date.now();
let gone = null;
for (let i = 0; i < 60; i++) {
  const st = await p.eval("(function(){var e=document.getElementById('intro');return e?getComputedStyle(e).opacity:'gone'})()");
  if (st === 'gone') { gone = Date.now() - t0; break; }
  await new Promise(r => setTimeout(r, 100));
}
console.log('reveal after ~', gone, 'ms past first check; video?', await p.eval("!!document.querySelector('#intro video')"));
await p.shot('/downloads/p3c-intro-revealed.png');
console.log('post-reveal', JSON.stringify(await p.eval("({cls:document.documentElement.className,intro:!!document.getElementById('intro'),overflow:getComputedStyle(document.body).overflow})")));
// second page in same session: no intro
await p.goto(base + '/products/', 500);
console.log('second page', JSON.stringify(await p.eval("({intro:!!document.getElementById('intro'),cls:document.documentElement.className})")));
p.close();
kill();
