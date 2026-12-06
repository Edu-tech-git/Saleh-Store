import { launch, newPage, kill } from '/home/sandbox/work/cdp.mjs';
await launch();
const p = await newPage();
await p.init(390, 844, 2);
await p.goto('http://127.0.0.1:4180/', 600);
console.log(await p.eval("(function(){var e=document.getElementById('intro');return JSON.stringify({url:location.href,disp:e?getComputedStyle(e).display:'no-el',cls:document.documentElement.className,sheets:document.styleSheets.length})})()"));
console.log(await p.eval("(function(){var out=[];for(var i=0;i<document.styleSheets.length;i++){var r;try{r=document.styleSheets[i].cssRules}catch(e){out.push('ERR');continue}for(var j=0;j<r.length;j++){if(r[j].selectorText&&r[j].selectorText.indexOf('intro')>-1)out.push(r[j].selectorText)}}return JSON.stringify(out)})()"));
p.close(); kill();
