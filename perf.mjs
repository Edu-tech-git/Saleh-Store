import { launch, newPage, kill } from '/home/sandbox/work/cdp.mjs';
const LCP = "window.__lcp=0;try{new PerformanceObserver(function(l){var e=l.getEntries();window.__lcp=e[e.length-1].startTime}).observe({type:'largest-contentful-paint',buffered:true})}catch(e){}";
await launch();
async function measure(url, label) {
  const p = await newPage();
  await p.init(390, 844, 2);
  await p.send('Page.addScriptToEvaluateOnNewDocument', { source: LCP });
  await p.send('Network.enable');
  await p.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
  await p.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.goto(url, 4000);
  const r = await p.eval("(function(){var f=performance.getEntriesByName('first-contentful-paint')[0];var nav=performance.getEntriesByType('navigation')[0];return JSON.stringify({fcp:f?Math.round(f.startTime):null,lcp:Math.round(window.__lcp||0),dcl:Math.round(nav.domContentLoadedEventEnd),load:Math.round(nav.loadEventEnd),bytes:performance.getEntriesByType('resource').reduce(function(a,x){return a+(x.transferSize||0)},0)})})()");
  console.log(label, r);
  p.close();
}
await measure('https://edu-tech-git.github.io/Saleh-Store/', 'BEFORE live home');
await measure('http://127.0.0.1:4195/', 'AFTER  local home');
await measure('https://edu-tech-git.github.io/Saleh-Store/product/hp-probook-650-g2/', 'BEFORE live product');
await measure('http://127.0.0.1:4195/product/hp-probook-650-g2/', 'AFTER  local product');
kill();
