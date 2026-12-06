import { launch, newPage, kill } from '/home/sandbox/work/cdp.mjs';
const B='http://127.0.0.1:4191';
await launch();
const p = await newPage();
await p.init(390,844,2);
await p.send('Page.addScriptToEvaluateOnNewDocument', { source: "window.__stub=1;var mm=window.matchMedia;window.matchMedia=function(q){if(String(q).indexOf('display-mode')>-1)return{matches:String(q).indexOf('standalone')>-1,media:q,addListener:function(){},removeListener:function(){},addEventListener:function(){},removeEventListener:function(){}};return mm.call(window,q)};" });
await p.goto(B+'/',700);
console.log('stub?', await p.eval("JSON.stringify({stub:window.__stub,matches:matchMedia('(display-mode: standalone)').matches,cls:document.documentElement.className,disp:getComputedStyle(document.getElementById('intro')).display})"));
p.close();
// try CDP media feature emulation instead
const q = await newPage();
await q.init(390,844,2);
await q.send('Emulation.setEmulatedMedia', { media:'screen', features:[{name:'display-mode',value:'standalone'}] });
await q.goto(B+'/',700);
console.log('emul?', await q.eval("JSON.stringify({matches:matchMedia('(display-mode: standalone)').matches,cls:document.documentElement.className,disp:getComputedStyle(document.getElementById('intro')).display})"));
q.close(); kill();
