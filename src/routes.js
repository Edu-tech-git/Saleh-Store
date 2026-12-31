'use strict';
// Maps a URL path to rendered HTML. Shared by the server and the static export.
const R = require('./render');

function resolve(pathname) {
  let lang = 'ar', p = pathname;
  if (p === '/en' || p.startsWith('/en/')) { lang = 'en'; p = p.slice(3) || '/'; }
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return { lang, p };
}

// A category only gets a page of its own when it holds at least one published product, so the site
// never ships an empty page for a search engine to crawl.
function accSlugs(accessories) {
  return ((accessories && accessories.categories) || []).map(c => c.slug);
}
function catSlugs(site, products, accessories) {
  const pub = products.filter(x => x.published !== false);
  return site.categories.filter(c => pub.some(x => x.category === c)).concat(accSlugs(accessories));
}

function render(pathname, site, products, opts) {
  opts = opts || {};
  const { lang, p } = resolve(pathname);
  const ctx = R.makeCtx(lang, site, products, opts);
  if (p === '/' || p === '') return { status: 200, html: R.home(ctx) };
  if (p === '/products') return { status: 200, html: R.listing(ctx) };
  if (p === '/maintenance') return { status: 200, html: R.maintenance(ctx) };
  if (p === '/contact') return { status: 200, html: R.contact(ctx) };
  // /accessories is its own hub: one H1, the six sub-categories as filters, the filtered set below.
  if (p === '/accessories') return { status: 200, html: R.accessories(ctx) };
  const slug = p.slice(1);
  if (/^[a-z0-9-]+$/.test(slug) && catSlugs(site, products, opts.accessories).indexOf(slug) > -1) {
    return { status: 200, html: R.category(ctx, slug) };
  }
  const am = p.match(/^\/articles\/([a-z0-9-]+)$/);
  if (am) {
    const art = ctx.articles.find(x => x.slug === am[1]);
    if (art) return { status: 200, html: R.article(ctx, art) };
  }
  const m = p.match(/^\/product\/([a-z0-9-]+)$/);
  if (m) {
    const prod = ctx.allProducts.find(x => x.slug === m[1]);
    if (prod) return { status: 200, html: R.productPage(ctx, prod) };
  }
  return { status: 404, html: R.notFound(ctx) };
}

function allPaths(products, site, articles, accessories) {
  const base = ['/', '/products', '/maintenance', '/contact'].concat(catSlugs(site, products, accessories).map(c => '/' + c));
  const prods = products.filter(p => p.published !== false).map(p => '/product/' + p.slug);
  const arts = (articles || []).filter(a => a.published !== false).map(a => '/articles/' + a.slug);
  const ar = base.concat(prods, arts);
  return ar.concat(ar.map(x => (x === '/' ? '/en/' : '/en' + x)));
}

function manifest(site, siteUrl) {
  const base = R.basePath((siteUrl || '').replace(/\/$/, ''));
  return JSON.stringify({
    name: site.name.ar, short_name: site.name.ar, lang: 'ar', dir: 'rtl', start_url: base + '/', display: 'standalone',
    background_color: '#A6031F', theme_color: '#A6031F',
    scope: base + '/',
    icons: [
      { src: base + '/img/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: base + '/img/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: base + '/img/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  });
}
// Every page is a directory with an index.html, so the address a visitor lands on ends in a slash.
function sitemap(siteUrl, products, site, articles, accessories, dates) {
  const d = dates || {};
  const u = allPaths(products, site, articles, accessories).map(p => {
    const key = p === '/' ? '/' : p.replace(/\/+$/, '') + '/';
    const loc = `<loc>${siteUrl}${key}</loc>`;
    const last = d[key] ? `<lastmod>${d[key]}</lastmod>` : '';
    return `<url>${loc}${last}</url>`;
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${u}</urlset>`;
}
function robots(siteUrl) {
  // Paths are relative to whatever the site is served from: at a domain root they stay /admin and
  // /api/, under a subdirectory (today: GitHub Pages /Saleh-Store) they carry that prefix, which is
  // what a crawler actually matches against. Moving to a custom domain needs no edit here.
  const base = siteUrl ? new URL(siteUrl).pathname.replace(/\/+$/, '') : '';
  return `User-agent: *\nAllow: /\nDisallow: ${base}/admin\nDisallow: ${base}/api/\nDisallow: ${base}/preview/\n${siteUrl ? `Sitemap: ${siteUrl.replace(/\/+$/, '')}/sitemap.xml\n` : ''}`;
}
module.exports = { render, allPaths, manifest, sitemap, robots, resolve, catSlugs };
