import { launch, newPage, kill } from '/home/sandbox/work/cdp.mjs';
const B='http://127.0.0.1:4190';
await launch();
// normal tab
let p = await newPage();
await p.init(390,844,2);
await p.goto(B+'/',700);
console.log('normal', await p.eval("JSON.stringify({disp:getComputedStyle(document.getElementById('intro')).display,cls:document.documentElement.className,sw:document.documentElement.scrollWidth})"));
await p.shot('/downloads/p3c-normal-tab-390.png');
p.close();
// installed app: stub matchMedia display-mode before any script runs
p = await newPage();
await p.init(390,844,2);
await p.send('Page.addScriptToEvaluateOnNewDocument', { source: "(function(){var mm=window.matchMedia;window.matchMedia=function(q){if(q.indexOf('display-mode')>-1)return{matches:q.indexOf('standalone')>-1,media:q,addListener:function(){},removeListener:function(){},addEventListener:function(){},removeEventListener:function(){}};return mm.call(window,q)};})()" });
const t0=Date.now();
await p.send('Page.navigate',{url:B+'/'});
await new Promise(r=>setTimeout(r,900));
console.log('app', await p.eval("JSON.stringify({cls:document.documentElement.className,disp:getComputedStyle(document.getElementById('intro')).display,vid:!!document.querySelector('#intro video')})"));
await p.shot('/downloads/p3c-intro-mid.png');
let gone=null;
for(let i=0;i<80;i++){const st=await p.eval("!!document.getElementById('intro')");if(!st){gone=Date.now()-t0;break}await new Promise(r=>setTimeout(r,100))}
console.log('intro removed after', gone, 'ms from navigation');
await p.shot('/downloads/p3c-intro-revealed.png');
await p.goto(B+'/products/',600);
console.log('second page', await p.eval("JSON.stringify({intro:!!document.getElementById('intro'),cls:document.documentElement.className})"));
await p.goto(B+'/',600);
console.log('home again same session', await p.eval("JSON.stringify({intro:!!document.getElementById('intro'),cls:document.documentElement.className})"));
p.close(); kill();
