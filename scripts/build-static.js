'use strict';
// Exports the whole site as plain HTML files into ./dist so it can be hosted on any static host
// (Netlify, Cloudflare Pages, GitHub Pages, a shared hosting plan...). The credential-entry
// dashboard is intentionally excluded from public static exports.
//   SITE_URL=https://your-domain.com node scripts/build-static.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const store = require('../src/store');
const routes = require('../src/routes');
const root = path.join(__dirname, '..'), dist = path.join(root, process.env.OUT || 'dist');
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });
// Never deploy the credential-entry admin application to a shared public origin.
// Keep local development source intact; the old public URL shows an inert notice only.
const publicRoot = path.join(root, 'public');
const adminRoot = path.join(publicRoot, 'admin');
fs.cpSync(publicRoot, dist, { recursive: true, filter: src => src !== adminRoot && !src.startsWith(adminRoot + path.sep) });
fs.mkdirSync(path.join(dist, 'admin'), { recursive: true });
fs.writeFileSync(path.join(dist, 'admin', 'index.html'), `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'"><title>إدارة الموقع</title></head><body><main><h1>لوحة الإدارة العامة غير متاحة</h1><p>تتم إدارة الموقع من خلال حساب GitHub المعتمد. لا تدخل أي مفاتيح وصول في الموقع العام.</p><p lang="en" dir="ltr">Public administration is disabled. Manage the website in the authorized GitHub workspace.</p></main></body></html>`);
const site = store.site(), products = store.products(), articles = store.articles();
const accessories = store.accessories();
const siteUrl = process.env.SITE_URL || '';
const v = String(Date.now());

// lastmod tells Google when a page really changed, so it only moves when the HTML changes.
// data/sitemap-dates.json keeps one date + content hash per URL between builds.
const datesFile = path.join(root, 'data', 'sitemap-dates.json');
let previous = {};
try { previous = JSON.parse(fs.readFileSync(datesFile, 'utf8')); } catch (e) {}
const today = new Date().toISOString().slice(0, 10);
const seen = {}, lastmod = {};
for (const p of routes.allPaths(products, site, articles, accessories)) {
  const out = routes.render(p, site, products, { isStatic: true, v, siteUrl, articles, accessories });
  const f = path.join(dist, p.endsWith('/') ? p : p + '/', 'index.html');
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, out.html);
  const key = p === '/' ? '/' : p.replace(/\/+$/, '') + '/';
  // The build stamp and the absolute site URL are not content: they must not move lastmod. Normalising
  // the URL also means a future move to a custom domain does not re-date every page at once.
  const stamped = out.html.replace(/v=\d+/g, 'v=X');
  const content = stamped.split(siteUrl || '\u0000').join('{{SITE}}');
  const hash = crypto.createHash('sha1').update(content).digest('hex');
  // Older builds hashed the stamped HTML without normalising the site URL. Comparing against both
  // keeps the dates those builds recorded, so changing the hash rule does not re-date the whole site.
  const oldHash = crypto.createHash('sha1').update(stamped).digest('hex');
  const keep = previous[key] && (previous[key].hash === hash || previous[key].hash === oldHash);
  seen[key] = keep ? { hash, date: previous[key].date } : { hash, date: today };
  lastmod[key] = seen[key].date;
}
fs.writeFileSync(datesFile, JSON.stringify(seen, null, 2) + '\n');

// Old addresses that people may already have shared. A static host cannot send a 301, so each one
// gets a stub that redirects straight away, tells search engines the new home, and stays out of the index.
const REDIRECTS = {
  '/gamepad/': '/accessories/',
  '/playstation/': '/accessories/',
  '/en/gamepad/': '/en/accessories/',
  '/en/playstation/': '/en/accessories/',
  // The white COUGAR 2082 and the blue Point PT-600D are one product now (USB Double Gamepad,
  // blue or white, EGP 450), so both old addresses point at the merged page.
  '/product/cougar-2082-white/': '/product/usb-double-gamepad/?variant=white',
  '/product/point-pt600d/': '/product/usb-double-gamepad/',
  '/en/product/cougar-2082-white/': '/en/product/usb-double-gamepad/?variant=white',
  '/en/product/point-pt600d/': '/en/product/usb-double-gamepad/'
};
const basePath = siteUrl ? new URL(siteUrl).pathname.replace(/\/+$/, '') : '';
for (const from of Object.keys(REDIRECTS)) {
  const to = REDIRECTS[from];
  const target = basePath + to;
  const abs = siteUrl ? siteUrl.replace(/\/+$/, '') + to : target;
  const en = from.startsWith('/en/');
  const html = `<!doctype html><html lang="${en ? 'en' : 'ar'}" dir="${en ? 'ltr' : 'rtl'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${en ? 'Al-Saleh Computer' : 'الصالح للكمبيوتر'}</title>
<meta name="robots" content="noindex,follow">
<link rel="canonical" href="${abs}">
<meta http-equiv="refresh" content="0;url=${target}">
<script>location.replace(${JSON.stringify(target)})</script>
</head><body><p><a href="${target}">${en ? 'This page has moved' : 'الصفحة اتغيرت مكانها'}</a></p></body></html>`;
  const f = path.join(dist, from, 'index.html');
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html);
}

fs.writeFileSync(path.join(dist, '404.html'), routes.render('/nope', site, products, { isStatic: true, v, siteUrl, articles, accessories }).html);
fs.writeFileSync(path.join(dist, 'robots.txt'), routes.robots(siteUrl));
if (siteUrl) fs.writeFileSync(path.join(dist, 'sitemap.xml'), routes.sitemap(siteUrl, products, site, articles, accessories, lastmod));
fs.writeFileSync(path.join(dist, 'manifest.webmanifest'), routes.manifest(site, siteUrl));
fs.writeFileSync(path.join(dist, '_headers'), `/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n/img/*\n  Cache-Control: public, max-age=31536000, immutable\n/video/*\n  Cache-Control: public, max-age=31536000, immutable\n/css/*\n  Cache-Control: public, max-age=31536000\n/js/*\n  Cache-Control: public, max-age=31536000\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`);
console.log('Static site written to', dist);
