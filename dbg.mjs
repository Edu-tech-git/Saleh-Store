import { launch, newPage, kill } from '/home/sandbox/work/cdp.mjs';
await launch();
const p = await newPage();
await p.init(390, 844, 2);
await p.goto('http://127.0.0.1:4175/', 600);
console.log(await p.eval("(function(){var e=document.getElementById('intro');return JSON.stringify({disp:getComputedStyle(e).display,cls:document.documentElement.className,sheets:document.styleSheets.length,styles:[].map.call(document.querySelectorAll('style'),function(s){return s.textContent.slice(0,30)})})})()"));
console.log(await p.eval("(function(){var out=[];for(var i=0;i<document.styleSheets.length;i++){try{var r=document.styleSheets[i].cssRules;for(var j=0;j<r.length;j++){if(r[j].selectorText&&r[j].selectorText.indexOf('intro')>-1)out.push(r[j].cssText.slice(0,70))}}catch(e){out.push('ERR '+e.message)}}return JSON.stringify(out)})()"));
p.close(); kill();
