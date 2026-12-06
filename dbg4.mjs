import { launch, newPage, kill } from '/home/sandbox/work/cdp.mjs';
await launch();
const p = await newPage();
await p.init(390, 844, 2);
await p.goto('http://127.0.0.1:4181/', 600);
console.log(await p.eval("(function(){var st=document.querySelectorAll('style');var links=document.querySelectorAll('link[rel=stylesheet]');return JSON.stringify({styles:st.length,first:st[0]?st[0].textContent.slice(0,60):null,links:links.length,href:links[0]?links[0].href:null,hasStr:document.documentElement.innerHTML.indexOf('html.app-intro')})})()"));
p.close(); kill();
