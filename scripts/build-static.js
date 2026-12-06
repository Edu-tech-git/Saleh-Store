'use strict';
// Exports the whole site as plain HTML files into ./dist so it can be hosted on any static host
// (Netlify, Cloudflare Pages, GitHub Pages, a shared hosting plan...). The /admin panel and click counter need the Node server.
//   SITE_URL=https://your-domain.com node scripts/build-static.js
const fs = require('fs');
const path = require('path');
const store = require('../src/store');
const routes = require('../src/routes');
const root = path.join(__dirname, '..'), dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
fs.cpSync(path.join(root, 'public'), dist, { recursive: true, filter: s => !s.includes(path.join('public', 'admin')) });
const site = store.site(), products = store.products(), articles = store.articles();
const accessories = store.accessories();
const siteUrl = process.env.SITE_URL || '';
const v = String(Date.now());
for (const p of routes.allPaths(products, site, articles, accessories)) {
  const out = routes.render(p, site, products, { isStatic: true, v, siteUrl, articles, accessories });
  const f = path.join(dist, p.endsWith('/') ? p : p + '/', 'index.html');
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, out.html);
}
fs.writeFileSync(path.join(dist, '404.html'), routes.render('/nope', site, products, { isStatic: true, v, siteUrl, articles, accessories }).html);
fs.writeFileSync(path.join(dist, 'robots.txt'), routes.robots(siteUrl));
if (siteUrl) fs.writeFileSync(path.join(dist, 'sitemap.xml'), routes.sitemap(siteUrl, products, site, articles));
fs.writeFileSync(path.join(dist, 'manifest.webmanifest'), routes.manifest(site, siteUrl));
fs.writeFileSync(path.join(dist, '_headers'), `/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n/img/*\n  Cache-Control: public, max-age=31536000, immutable\n/video/*\n  Cache-Control: public, max-age=31536000, immutable\n/css/*\n  Cache-Control: public, max-age=31536000\n/js/*\n  Cache-Control: public, max-age=31536000\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`);
console.log('Static site written to', dist);
