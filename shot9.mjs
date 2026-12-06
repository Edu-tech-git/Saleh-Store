import { launch, newPage, kill } from '/home/sandbox/work/cdp.mjs';
const base = 'http://127.0.0.1:4173';
await launch();
const p = await newPage();
await p.init(390, 844, 2);
for (const u of ['/product/hp-probook-650-g2/','/en/product/hp-probook-650-g2/','/products/','/articles/used-laptop-checklist/']) {
  await p.goto(base + u, 800);
  console.log(u, JSON.stringify(await p.eval("({sw:document.documentElement.scrollWidth,win:innerWidth})")));
}
await p.goto(base + '/product/hp-probook-650-g2/', 800);
await p.shot('/downloads/p3b-local-top-ar.png');
await p.eval("(()=>{var d=document.querySelector('.fold');if(d)d.open=true;var e=document.querySelector('.fold');scrollTo(0,e.getBoundingClientRect().top+scrollY-60);})()");
await new Promise(r=>setTimeout(r,500));
await p.shot('/downloads/p3b-local-long-ar.png');
await p.goto(base + '/en/product/hp-probook-650-g2/', 800);
await p.shot('/downloads/p3b-local-top-en.png');
await p.eval("(()=>{var d=document.querySelector('.fold');if(d)d.open=true;scrollTo(0,d.getBoundingClientRect().top+scrollY-60);})()");
await new Promise(r=>setTimeout(r,500));
await p.shot('/downloads/p3b-local-long-en.png');
console.log('done');
p.close(); kill();
