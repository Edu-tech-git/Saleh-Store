'use strict';
// Starts the server on a random port and checks every page, both languages, key assets and the API.
const http = require('http');
process.env.DATA_DIR = require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'saleh-'));
require('fs').cpSync(require('path').join(__dirname, '..', 'data'), process.env.DATA_DIR, { recursive: true });
const server = require('../server');
const store = require('../src/store');
const routes = require('../src/routes');
const get = (port, p, h = {}) => new Promise((ok, no) => http.get({ port, path: p, headers: h }, r => { let n = 0; r.on('data', c => n += c.length); r.on('end', () => ok({ s: r.statusCode, h: r.headers, n })); }).on('error', no));
server.listen(0, async () => {
  const port = server.address().port; let fail = 0;
  const check = (name, ok) => { console.log((ok ? 'PASS ' : 'FAIL ') + name); if (!ok) fail++; };
  for (const p of routes.allPaths(store.products(), store.site(), store.articles()).concat(['/api/products', '/robots.txt', '/manifest.webmanifest', '/img/logo-horizontal.webp', '/css/style.css', '/js/app.js', '/healthz'])) {
    const r = await get(port, p, { 'Accept-Encoding': 'br' }); check(`GET ${p} -> ${r.s}`, r.s === 200);
  }
  check('unknown page -> 404', (await get(port, '/nope')).s === 404);
  for (const p of ['/admin','/admin/','/admin/admin.js','/admin/admin.css','/admin/defaults.json','/api/admin/state','/api/admin/site']) check('retired '+p+' -> 404',(await get(port,p)).s===404);
  check('path traversal blocked', (await get(port, '/..%2f..%2fserver.js')).s === 404);
  const v = await get(port, '/video/hero-sm.mp4', { Range: 'bytes=0-99' }); check('video range -> 206', v.s === 206);
  console.log(fail ? `${fail} FAILED` : 'ALL PASSED'); server.close(); process.exit(fail ? 1 : 0);
});
