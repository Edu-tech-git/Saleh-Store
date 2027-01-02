'use strict';
// Server-side page rendering (Arabic + English). No dependencies.
const T = require('./i18n');
const crypto = require('crypto');

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const jsonAttr = o => esc(JSON.stringify(o));
function safeHttps(value) {
  try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password ? u.href : ''; } catch (_) { return ''; }
}
// Every gallery photo ships the same width ladder. Switching the main photo has to swap srcset as
// well as src: when only src changes the browser keeps painting the old srcset candidate.
// The rail card is narrower than a full-width grid card, so the phone asks for an image that fits
// the slot instead of a full-width one.
const RAIL_SIZES = '(min-width:768px) 340px, 78vw';
const GRID_SIZES = '(min-width:1024px) 380px, (min-width:768px) 45vw, 92vw';
// Horizontal product rail: native sideways scroll (swipe on a phone) plus arrow buttons that only
// show on a wide screen, where there is no finger to swipe with. No carousel library.
function rail(ctx, inner) {
  return `<div class="rail-wrap"><div class="rail" data-rail>${inner}</div>
<button type="button" class="rail-btn prev" aria-label="${esc(ctx.t.product.prev)}">${I.right}</button>
<button type="button" class="rail-btn next" aria-label="${esc(ctx.t.product.next)}">${I.left}</button></div>`;
}
// One product is not a carousel: it sits alone, centred. Two or more become the horizontal slider.
function soloOrRail(ctx, items, lvl = 3) {
  const cards = items.map((p, i) => productCard(ctx, p, i, lvl, RAIL_SIZES)).join('');
  return items.length === 1 ? `<div class="solo">${cards}</div>` : rail(ctx, cards);
}
function preloadFirst(ctx, first, sizes = GRID_SIZES) {
  const im = first && first.images && first.images[0];
  if (!im) return { preloadImg: '' };
  return { preloadImg: im.thumb || im.src, preloadSrcset: imgSet(ctx, im), preloadSizes: sizes };
}
const imgSet = (ctx, im) => (im.thumb
  ? `${ctx.asset(im.thumb)} 600w, ${ctx.asset(im.src.replace(/\.webp$/, '-800.webp'))} 800w, ${ctx.asset(im.src)} 1200w`
  : `${ctx.asset(im.src)} 1200w`);

const I = {
  wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.5.5c-.2.2-.3.4-.1.7.2.3.8 1.4 1.8 2.2 1.3 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .6-.2 1.5z"/></svg>',
  search: '<svg viewBox="0 0 24 24" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
  menu: '<svg viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  mail: '<svg viewBox="0 0 24 24" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-9.4A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 3C19.5 15.4 12 20 12 20z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" stroke-width="2" aria-hidden="true"><path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>',
  fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H7v3h3v6h3v-6h3l1-3h-4v-2c0-.6.4-1 1-1z"/></svg>',
  chev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  clock: '<svg viewBox="0 0 24 24" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>',
  filt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
  sort: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3"/></svg>',
  laptop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="11" rx="1.5"/><path d="M2 19h20"/></svg>',
  desktop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="13" height="12" rx="1.5"/><path d="M8 20h5M16 9h5v9h-5z"/></svg>',
  access: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3v5M15 3v5M7 8h10v4a5 5 0 0 1-10 0V8zM12 17v4"/></svg>',
  monitor: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/></svg>',
  wrench: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4L15 12l-3-3 2.7-2.7z"/></svg>',
  cart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h3l2.5 12h10L21 7H6"/><circle cx="10" cy="20" r="1.5"/><circle cx="17" cy="20" r="1.5"/></svg>',
  reset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/></svg>',
  zoom: '<svg viewBox="0 0 24 24" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" stroke-width="2.2" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24" stroke-width="2.2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};
const MAP_EMBED = 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1118.803263447063!2d29.977766061363297!3d31.227999516018066!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x14f5db80be8b1847%3A0x580e0282397c07d9!2sElsaleh%20For%20Computer%20Services!5e1!3m2!1sen!2seg!4v1796561889840!5m2!1sen!2seg';
const CAT_ICON = { laptops: I.laptop, desktops: I.desktop, accessories: I.access, monitors: I.monitor };
// Category links land on /products/?cat=... . This tiny script runs the moment the grid is parsed, so
// the first paint is already filtered: no flash of every product, and the right state even when a
// browser still holds an older listing.js. listing.js re-applies the same filter a moment later.
const PRE_FILTER = String.raw`(function(){try{var p=new URLSearchParams(location.search),h=(location.hash||'').replace(/^#/,'');if(h.indexOf('=')>-1)new URLSearchParams(h.replace(/^\?/,'')).forEach(function(v,k){if(!p.has(k))p.append(k,v)});var cats=p.getAll('cat').filter(Boolean);if(!cats.length)return;var grid=document.querySelector('[data-grid]');if(!grid)return;var S=JSON.parse(document.getElementById('catalog').textContent).s;var shown=0;[].forEach.call(grid.querySelectorAll('[data-card]'),function(c){var ok=cats.indexOf(c.getAttribute('data-cat'))>-1;c.hidden=!ok;if(ok)shown++;});cats.forEach(function(v){var i=document.querySelector('#filter-form input[name="cat"][value="'+String(v).replace(/["\\]/g,'\\$&')+'"]');if(i){i.checked=true;if(i.parentNode&&i.parentNode.className.indexOf('off')>-1)i.parentNode.className='opt';}});var cnt=document.querySelector('[data-count]');if(cnt)cnt.innerHTML='<b>'+shown+'</b> '+(shown===1?S.count1:S.countN);var fc=document.querySelector('[data-fcount]');if(fc){fc.textContent=cats.length;fc.hidden=false;}var dn=document.querySelectorAll('[data-n]');[].forEach.call(dn,function(e){e.textContent=shown;});var empty=document.querySelector('[data-empty]');if(empty){empty.hidden=shown>0;grid.hidden=shown===0;}}catch(e){}})();`;

// The site can live under a path prefix (GitHub project pages, e.g. /Saleh-Store).
// Derived from SITE_URL's path, or set explicitly with BASE_PATH.
function basePath(siteUrl) {
  const explicit = process.env.BASE_PATH;
  if (explicit) return explicit === '/' ? '' : '/' + explicit.replace(/^\/+|\/+$/g, '');
  if (!siteUrl) return '';
  try {
    const p = new URL(siteUrl).pathname.replace(/\/+$/, '');
    return p === '' || p === '/' ? '' : p;
  } catch (e) { return ''; }
}

function makeCtx(lang, site, products, opts = {}) {
  const t = T[lang];
  const pub = products.filter(p => p.published !== false);
  const siteUrl = (process.env.SITE_URL || opts.siteUrl || '').replace(/\/$/, '');
  const base = basePath(siteUrl);
  const ctx = {
    lang, t, site, allProducts: pub, products: pub.filter(p => p.outOfStock !== true), articles: (opts.articles || []).filter(a => a.published !== false),
    accessories: (opts.accessories && opts.accessories.categories) || [],
    isStatic: !!opts.isStatic, siteUrl, v: opts.v || '1', base,
    asset: (p = '/') => base + p,
    // Internal links use the same shape the host actually serves (trailing slash), so a click never
    // costs a 301 hop: the crawl found 38 of them pointing at the bare path.
    url: (p = '/') => ctx.page(p),
    // The alternate-language URL for the page the visitor is on. Always ends in a slash so it matches
    // the canonical form instead of sending the browser through a redirect.
    other: (p = '/') => {
      const q = p === '/' ? '/' : (p.endsWith('/') ? p : p + '/');
      return base + (lang === 'en' ? q : (q === '/' ? '/en/' : '/en' + q));
    },
    pick: o => (o && typeof o === 'object' ? (o[lang] ?? o.ar) : o),
    // A category label the owner can rename in the dashboard. Falls back to the built-in text.
    catLabel: c => {
      const o = (site.categoryLabels && site.categoryLabels[c]) || null;
      return (o && (o[lang] || o.ar)) || t.cats[c] || c;
    },
    // The maintenance page text he can edit, with the built-in copy as the fallback.
    maint: () => {
      const o = (site.maintenance && site.maintenance[lang]) || {};
      const m = t.maint, out = {};
      Object.keys(m).forEach(k => { out[k] = (typeof o[k] === 'string' && o[k].trim()) ? o[k] : m[k]; });
      return out;
    },
    // Canonical products URL with the trailing slash (the real file is /products/index.html) plus
    // the category filter, so a category click lands in one hop with the filter intact.
    catUrl: c => ctx.url('/products/') + '?cat=' + encodeURIComponent(c),
    // Canonical address of a page. Every page is a directory holding an index.html, so the URL the
    // host actually serves ends in a slash (GitHub Pages 301s the bare path). Used for canonical,
    // hreflang, og:url, the sitemap and the category links.
    // Path part of a page address (no host, no base path), for canonical, hreflang and structured data.
    langPath: (p = '/', l = lang) => { const q = String(p).replace(/\/+$/, '') || '/'; return (l === 'en' ? (q === '/' ? '/en/' : '/en' + q + '/') : (q === '/' ? '/' : q + '/')); },
    page: (p = '/', l = lang) => base + ctx.langPath(p, l),
    // A category with at least one published product gets its own page; empty ones keep the filter link.
    hasCatPage: c => pub.some(p => p.category === c) || ctx.accessories.some(a => a.slug === c),
    catLink: c => (ctx.hasCatPage(c) ? ctx.page('/' + c) : ctx.catUrl(c)),
    wa(num, msg) { return `https://wa.me/${num}` + (msg ? `?text=${encodeURIComponent(msg)}` : ''); },
    // Numbers are looked up by role, never by position: sales takes orders, service takes repairs.
    phone: id => site.phones.find(p => p.id === id) || site.phones[0],
    waSales(msg) { return ctx.wa(ctx.phone('sales').wa, msg); },
    waService(msg) { return ctx.wa(ctx.phone('service').wa, msg); }
  };
  return ctx;
}

function catCount(ctx, c) { return ctx.products.filter(p => p.category === c).length; }

// GitHub Pages does not serve our Node server's security headers. A meta CSP supplies the
// available client-side restrictions without changing host or requiring external services.
const STATIC_CSP = "default-src 'none'; script-src 'self' 'sha256-" +
  crypto.createHash('sha256').update(PRE_FILTER).digest('base64') +
  "'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; media-src 'self'; connect-src 'self'; frame-src https://www.google.com; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; worker-src 'none'";
function head(ctx, o) {
  const { t, lang } = ctx;
  const path = o.path || '/';
  const og = o.image || '/img/poster-hero.webp';
  // Canonical and hreflang point at the address the host actually serves (trailing slash), so the
  // two language versions of a page never compete as duplicates of each other.
  const canonPath = ctx.langPath(path);
  const canon = ctx.siteUrl && !o.noCanon ? `<link rel="canonical" href="${esc(ctx.siteUrl + canonPath)}">` : '';
  const arUrl = ctx.langPath(path, 'ar');
  const enUrl = ctx.langPath(path, 'en');
  const hre = ctx.siteUrl && !o.noCanon
    ? `<link rel="alternate" hreflang="ar" href="${esc(ctx.siteUrl + arUrl)}"><link rel="alternate" hreflang="en" href="${esc(ctx.siteUrl + enUrl)}"><link rel="alternate" hreflang="x-default" href="${esc(ctx.siteUrl + arUrl)}">`
    : '';
  // Preload only the faces used above the fold: Cairo carries body + h1/h2 (primary), Tajawal the
  // small UI text that shows in the first screen (hero stats, category labels/counts).
  // Only the faces the first screen actually draws: Cairo carries the headline and the body copy,
  // and it is the font whose swap moves the hero. Tajawal is the small UI text and can arrive after
  // the first paint without anything jumping.
  // cairo-arabic is inlined in the stylesheet as base64: it is the face the hero is set in, and a
  // separate request for it loses the race with first paint often enough to move the page.
  const fonts = lang === 'ar'
    ? ['cairo-latin', 'tajawal-arabic-400']
    : ['cairo-latin'];
  return `<head>
<meta charset="utf-8">
${ctx.isStatic ? `<meta http-equiv="Content-Security-Policy" content="${esc(STATIC_CSP)}"><meta name="referrer" content="strict-origin-when-cross-origin">` : ''}
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<meta name="theme-color" content="#A6031F">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="${esc(ctx.pick(ctx.site.name))}">
<meta name="robots" content="${o.noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large'}">
<meta name="al-api" content="${ctx.isStatic ? 0 : 1}">
<meta name="al-base" content="${ctx.base}">
${canon}${hre}
<meta property="og:type" content="${o.ogType || 'website'}">
<meta property="og:site_name" content="${esc(ctx.pick(ctx.site.name))}">
${ctx.siteUrl && !o.noCanon ? `<meta property="og:url" content="${esc(ctx.siteUrl + canonPath)}">` : ''}
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:locale" content="${lang === 'ar' ? 'ar_EG' : 'en_US'}">
${ctx.siteUrl ? `<meta property="og:image" content="${esc(ctx.siteUrl + og)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(o.title)}">
<meta name="twitter:description" content="${esc(o.desc)}">
${ctx.siteUrl ? `<meta name="twitter:image" content="${esc(ctx.siteUrl + og)}">` : ''}
<link rel="icon" type="image/png" sizes="32x32" href="${ctx.asset('/img/icon-32.png')}">
<link rel="apple-touch-icon" href="${ctx.asset('/img/icon-180.png')}">
<link rel="manifest" href="${ctx.asset('/manifest.webmanifest')}">
${o.splash ? `<script src="${ctx.asset('/js/intro.js')}?v=${ctx.v}"></script>` : ''}
${fonts.map(f => `<link rel="preload" href="${ctx.asset('/fonts/' + f + '.woff2')}" as="font" type="font/woff2" crossorigin>`).join('\n')}
<link rel="stylesheet" href="${ctx.asset('/css/style.css')}?v=${ctx.v}">
<link rel="stylesheet" href="${ctx.asset('/css/motion.css')}?v=${ctx.v}">${o.probookPicker ? `
<link rel="stylesheet" href="${ctx.asset('/css/probook-picker.css')}?v=${ctx.v}">` : ''}
${o.preloadImg ? `<link rel="preload" as="image" href="${ctx.asset(o.preloadImg)}"${o.preloadSrcset ? ` imagesrcset="${o.preloadSrcset}" imagesizes="${o.preloadSizes}"` : ''} fetchpriority="high">` : ''}
${(o.ld || []).map(x => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>`;
}

function header(ctx, cur) {
  const { t } = ctx;
  const links = [['home', '/'], ['products', '/products'], ['accessories', '/accessories'], ['maintenance', '/maintenance'], ['contact', '/contact']];
  const a = (k, p, cls = '') => `<a href="${ctx.url(p)}"${cur === k ? ' aria-current="page"' : ''}>${t.nav[k]}</a>`;
  return `<header class="header">
<div class="container">
  <a class="logo" href="${ctx.url('/')}" aria-label="${esc(ctx.pick(ctx.site.name))}"><img src="${ctx.asset(ctx.lang === 'ar' ? '/img/logo-horizontal-ar.webp' : '/img/logo-horizontal.webp')}" width="360" height="111" alt="${esc(ctx.pick(ctx.site.name))}"></a>
  <nav class="nav" aria-label="${t.menu}">${links.map(([k, p]) => a(k, p)).join('')}</nav>
  <div class="h-actions">
    <a class="icon-btn" href="${ctx.url('/products')}#q" aria-label="${t.search}">${I.search}</a>
    <a class="icon-btn lang" href="${ctx.other(ctx._path || '/')}" hreflang="${ctx.lang === 'ar' ? 'en' : 'ar'}" lang="${ctx.lang === 'ar' ? 'en' : 'ar'}" aria-label="${t.langSwitchLabel}">${t.langSwitch}</a>
    <button class="icon-btn menu-btn" type="button" aria-expanded="false" aria-controls="drawer" aria-label="${t.menu}">${I.menu}</button>
  </div>
</div>
<nav class="drawer" id="drawer" aria-label="${t.menu}">${links.map(([k, p]) => a(k, p)).join('')}</nav>
</header>`;
}

function footer(ctx) {
  const { t, site } = ctx; const f = t.footer;
  const ph = site.phones;
  // No Facebook link until there is a real page: an icon that says "coming soon" is a dead end.
  const fbUrl = safeHttps(site.facebook);
  const fb = fbUrl
    ? `<a class="f-chip round fb" href="${esc(fbUrl)}" rel="noopener" aria-label="${f.fb}">${I.fb}</a>`
    : '';
  // The footer used to carry the old hero video (and its poster). It played on every page for about
  // 600KB and the shop is a phone-first site, so the backdrop is plain CSS now: nothing to load,
  // nothing that can stall or freeze.
  return `<footer class="footer">
<div class="container">
  <div class="f-logo"><img src="${ctx.asset('/img/logo-footer-light.webp')}" width="400" height="232" alt="${esc(ctx.pick(site.name))}" loading="lazy"><div class="tagline"><span>${f.tag}</span></div></div>
  <div class="f-cols">
    <div class="f-col"><h2>${f.pages}</h2>
      <a href="${ctx.url('/')}">${t.nav.home}</a><a href="${ctx.url('/products')}">${t.nav.products}</a><a href="${ctx.url('/maintenance')}">${t.nav.maintenance}</a><a href="${ctx.url('/contact')}">${t.nav.contact}</a></div>
    <div class="f-col"><h2>${f.cats}</h2>
      ${site.categories.map(c => catCount(ctx, c) ? `<a href="${ctx.catLink(c)}">${esc(ctx.catLabel(c))}</a>` : `<span class="f-off">${esc(ctx.catLabel(c))}</span>`).join('')}</div>
  </div>
  ${site.address ? `<a class="f-addr" href="${esc(mapsHref(site))}" target="_blank" rel="noopener">${I.pin}<span>${esc(addrFull(ctx))}</span></a>` : ''}
  <div class="f-row">
    ${ph.map(p => `<a class="f-chip num" href="${ctx.wa(p.wa, '')}" rel="noopener" aria-label="${f.wa} ${t.phoneRole[p.id] || ''} ${esc(p.display)}">${I.wa}<span class="ltr">${esc(p.display)}</span></a>`).join('')}
    <a class="f-chip round mail" href="mailto:${esc(site.email)}" aria-label="${f.email}">${I.mail}</a>
    ${feedbackButton(ctx)}
    ${fb}
  </div>
  <div class="f-copy">© ${new Date().getFullYear()} ${esc(ctx.pick(site.name))} | ${f.rights}</div>
  ${site.credit && site.credit.email ? `<div class="f-credit">${f.credit} · <a href="mailto:${esc(site.credit.email)}">${esc(site.credit.email)}</a></div>` : ''}
</div>
</footer>`;
}

// Feedback: a plain mailto form. Nothing is posted from the site, no key lives in the repo, and no
// "sent" message is shown, because the site cannot know whether the mail app actually sent anything.
function feedback(ctx) {
  const f = ctx.t.fb, to = (ctx.site.feedbackEmail || '').trim();
  // Every star needs its own name: the digit is decorative, and only 1 and 5 had a word, so 2, 3 and 4
  // arrived at a screen reader unnamed.
  const star = n => `<label class="fb-rate-i"><input type="radio" name="fb-rating" value="${n}"${n === 5 ? ' checked' : ''} aria-label="${n} ${esc(f.rateOf)}${n === 5 ? ' — ' + esc(f.rate5) : (n === 1 ? ' — ' + esc(f.rate1) : '')}"><span aria-hidden="true">${n}</span><em>${n === 5 ? f.rate5 : (n === 1 ? f.rate1 : '')}</em></label>`;
  return `<div class="fbm" id="fb" role="dialog" aria-modal="true" aria-labelledby="fb-h" hidden data-fb-to="${esc(to)}">
<div class="fb-panel">
<button class="fb-x" type="button" data-fb-close aria-label="${esc(f.cancel)}">${I.x}</button>
<h2 id="fb-h">${f.title}</h2>
<p class="fb-lead">${f.lead}</p>
<form data-fb-form novalidate>
<fieldset class="fb-rate"><legend>${f.rate}</legend>${[5, 4, 3, 2, 1].map(star).join('')}</fieldset>
<label class="fb-f"><span>${f.comment}</span><textarea name="fb-comment" rows="4" required placeholder="${esc(f.commentPh)}"></textarea></label>
<div class="fb-two">
<label class="fb-f"><span>${f.name}</span><input name="fb-name" type="text" autocomplete="name"></label>
<label class="fb-f"><span>${f.contact}</span><input name="fb-contact" type="text" autocomplete="email" placeholder="${esc(f.contactPh)}"></label>
</div>
<fieldset class="fb-kind"><legend>${f.kind}</legend>
<label><input type="radio" name="fb-kind" value="sale" checked> ${f.sale}</label>
<label><input type="radio" name="fb-kind" value="service"> ${f.service}</label>
</fieldset>
<p class="fb-note">${f.note}</p>
<p class="fb-msg" data-fb-msg role="status" hidden></p>
<div class="fb-actions"><button type="button" class="btn btn-more" data-fb-close>${f.cancel}</button><button type="submit" class="btn btn-red">${f.send}</button></div>
</form>
</div>
</div>`;
}

function feedbackButton(ctx, cls = 'f-chip') {
  const f = ctx.t.fb;
  // PICON holds the line icons; I does not have a chat mark, and using the wrong map printed
  // "undefined" in front of the label.
  return `<button type="button" class="${cls} fb-open" data-fb-open aria-haspopup="dialog" aria-controls="fb">${PICON.chat}${f.open}</button>`;
}

// ----- installed-app intro -----
// The phone draws its own launch frame before any of our code runs; that frame can only be an image,
// which is what the manifest icons and background_color are for. This is the part we control: a
// full-screen brand frame with the flame video behind the logo, shown ONLY when the site is running
// as an installed app (display-mode standalone/minimal-ui, or navigator.standalone on iOS). A normal
// browser tab, on any screen size, never sees it.
function splashHtml(ctx) {
  return `<div id="intro" aria-hidden="true"><div class="in-plate"><img src="${ctx.asset('/img/logo-horizontal.webp')}" alt="" width="360" height="111" decoding="async"></div></div>`;
}

function layout(ctx, o, body) {
  ctx._path = o.path || '/';
  const { t } = ctx;
  return `<!doctype html>
<html lang="${t.htmlLang}" dir="${t.dir}">
${head(ctx, o)}
<body>
${o.splash ? splashHtml(ctx) : ''}
<a class="skip" href="#main">${t.skip}</a>
${header(ctx, o.cur)}
<main id="main">
${body}
</main>
${body.includes('data-qv') ? quickView(ctx) : ''}
${footer(ctx)}
${feedback(ctx)}
${waSheet(ctx)}
<script src="${ctx.asset('/js/app.js')}?v=${ctx.v}" defer></script>
<script src="${ctx.asset('/js/motion.js')}?v=${ctx.v}" defer></script>
<script src="${ctx.asset('/js/feedback.js')}?v=${ctx.v}" defer></script>
${o.script ? `<script src="${ctx.asset(o.script)}?v=${ctx.v}" defer></script>` : ''}${o.probookPicker ? `
<script src="${ctx.asset('/js/probook-picker.js')}?v=${ctx.v}" defer></script>` : ''}${o.cougarGallery ? `
<script src="${ctx.asset('/js/cougar-gallery.js')}?v=${ctx.v}" defer></script>` : ''}${o.exploded ? `
<script src="${ctx.asset('/js/exploded.js')}?v=${ctx.v}" defer></script>` : ''}${o.explore ? `
<script src="${ctx.asset('/js/explore.js')}?v=${ctx.v}" defer></script>` : ''}
</body>
</html>`;
}

// The hero's WhatsApp button asks which team the visitor wants first, so an order never lands in
// the repairs inbox and a repair never lands in sales.
function waSheet(ctx) {
  const { t } = ctx, w = t.waChoose;
  const card = (cls, href, title, num, track) =>
    `<a class="c-card js-wa ${cls}" href="${esc(href)}" rel="noopener" data-track="${track}"><span class="ic wa">${I.wa}</span><div><b>${title}</b><span class="ltr">${esc(num)}</span></div></a>`;
  return `<div class="wa-sheet" id="wa-choose" role="dialog" aria-modal="true" aria-labelledby="wa-choose-h" hidden>
<div class="wa-sheet-bd" data-wa-close></div>
<div class="wa-sheet-card">
<h2 id="wa-choose-h">${w.h}</h2>
<p>${w.p}</p>
${card('sales', ctx.waSales(t.contact.salesMsg), w.sales, ctx.phone('sales').display, 'choose-sales')}
${card('service', ctx.waService(t.contact.serviceMsg), w.service, ctx.phone('service').display, 'choose-service')}
<button type="button" class="btn wa-cancel" data-wa-close>${w.cancel}</button>
</div></div>`;
}

// The home hero is a light animated layer instead of a big poster: technical lines, a soft red
// glow and a gradient, all CSS/SVG, no video file and nothing that has to download first. Text
// paints immediately, which is also what makes the largest paint on this page the headline.
function heroAnim(ctx) {
  // Motion only: no video, no image, nothing to buffer. Every path is drawn twice - a quiet base
  // line plus one bright pulse travelling along it - so the section reads as a technical schematic
  // whether or not the animation is running, and sits completely still under prefers-reduced-motion.
  const paths = [
    'M0 470 L260 470 L320 410 L620 410',
    'M1200 120 L900 120 L840 180 L520 180',
    'M1200 520 L980 520 L940 480 L700 480',
    'M0 150 L180 150 L220 190 L420 190',
    'M0 300 L120 300 L170 350 L360 350',
    'M1200 320 L1040 320 L990 270 L820 270',
    'M120 600 L120 540 L200 540',
    'M1080 0 L1080 60 L960 60',
  ];
  const dots = [[620,410],[520,180],[700,480],[420,190],[360,350],[820,270]];
  const base = paths.map(d => `<path class="ln" d="${d}"/>`).join('');
  const pulse = paths.map(d => `<path class="pl" d="${d}"/>`).join('');
  return `<div class="hero-anim" aria-hidden="true">
<span class="glow"></span><span class="glow g2"></span>
<span class="grid"></span>
<svg class="lines" viewBox="0 0 1200 600" preserveAspectRatio="none">${base}${pulse}${dots.map(([x,y]) => `<circle class="dot" cx="${x}" cy="${y}" r="3.5"/>`).join('')}</svg>
</div>`;
}

function mediaHero(ctx, kind, cls, inner, poster, eager) {
  return `<section class="${cls}" data-vid="${kind}">
<img class="bgvid" src="${ctx.asset(poster)}" width="960" height="540" alt="" decoding="async"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>
<span class="bgshade"></span>
${inner}
</section>`;
}

function waBtn(ctx, msg, label, cls = '', track = '') {
  return `<a class="btn btn-wa js-wa ${cls}" href="${esc(ctx.waSales(msg))}" rel="noopener" data-track="${esc(track)}">${I.wa}<span>${label}</span></a>`;
}

// ----- product pieces -----
// One small stroke icon per point, drawn inline so it renders the same on every device (emoji fonts
// are not on every phone, and a missing glyph turns into an empty box). Decorative only.
const psvg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PICON = {
  tag: psvg('<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0l-7.2-7.2A2 2 0 0 1 3 12V4a1 1 0 0 1 1-1h8a2 2 0 0 1 1.4.6l7.2 7.2a2 2 0 0 1 0 2.6z"/><circle cx="7.5" cy="7.5" r="1.2"/>'),
  cpu: psvg('<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9.5 3v3M14.5 3v3M9.5 18v3M14.5 18v3M3 9.5h3M3 14.5h3M18 9.5h3M18 14.5h3"/>'),
  ram: psvg('<rect x="3" y="7" width="18" height="9" rx="2"/><path d="M7 16v3M12 16v3M17 16v3M7.5 10.5h2M11 10.5h2M14.5 10.5h2"/>'),
  disk: psvg('<rect x="3" y="4.5" width="18" height="15" rx="2"/><circle cx="12" cy="12" r="3.2"/><path d="M12 15.2V18"/>'),
  gpu: psvg('<rect x="2" y="6.5" width="20" height="11" rx="2"/><circle cx="8" cy="12" r="2.4"/><path d="M14 10h5M14 14h5"/>'),
  check: psvg('<circle cx="12" cy="12" r="8.5"/><path d="M8.2 12.4l2.6 2.6 5-5.4"/>'),
  doc: psvg('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'),
  globe: psvg('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.6 2.4 14.4 0 17M12 3.5c-2.4 2.6-2.4 14.4 0 17"/>'),
  sun: psvg('<circle cx="12" cy="12" r="3.8"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/>'),
  wrench: psvg('<path d="M15.2 8.8a3.6 3.6 0 0 1-4.9 4.9L5 19v-2.2l5.3-5.3a3.6 3.6 0 0 1 4.9-4.9l-2 2 1.9 1.9 2-2z"/>'),
  chat: psvg('<path d="M20.5 12a8.5 8.5 0 0 1-8.5 8.5H8l-4 2.5v-6.4A8.5 8.5 0 0 1 12.5 3.5 8.5 8.5 0 0 1 20.5 12z"/>'),
  screen: psvg('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16v4"/>'),
  laptop: psvg('<rect x="4" y="5" width="16" height="10" rx="1.6"/><path d="M2 18.5h20l-1.4-2H3.4z"/>')
};

// One price rule for every page: a product with a price shows it, a product without one shows the
// contact line. Both go to the same WhatsApp button.
// One price value per product. Copy never carries a second, independent number: it carries {price}
// and this fills it from p.price, so changing the price in the data changes the text, the FAQ and the
// meta description with it. {price:slug} pulls another product's price (the black 2082 next to the set).
function priceText(ctx, n) {
  const num = Number(n) || 0;
  if (!num) return ctx.lang === 'ar' ? 'على واتساب' : 'on WhatsApp';
  return ctx.lang === 'ar' ? `${num.toLocaleString('en-US')} ج.م` : `EGP ${num.toLocaleString('en-US')}`;
}
function fillPrice(ctx, text, p) {
  const str = String(text == null ? '' : text);
  if (str.indexOf('{price') < 0) return str;
  return str.replace(/\{price(?::([A-Za-z0-9-]+))?\}/g, (m, slug) => {
    const src = slug ? (ctx.allProducts.find(x => x.slug === slug || x.id === slug) || p) : p;
    return priceText(ctx, src.price);
  });
}
// A plain copy block: a heading and paragraphs, using the section spacing the pages already have.
function copyBlocks(blocks) {
  if (!blocks || !blocks.length) return '';
  return `<section class="sec2 copy-blocks">${blocks.map(b => `<h2>${esc(b.h)}</h2>${(b.ps || []).map(t => `<p>${esc(t)}</p>`).join('')}`).join('')}</section>`;
}

function priceOf(ctx, p) {
  const tp = ctx.t.product;
  if (p.outOfStock === true) {
    const status = ctx.lang === 'ar' ? 'نفدت الكمية' : 'Sold out';
    return { main: status, hint: '', short: status, multi: false };
  }
  // Versions can carry their own price (8GB vs 16GB). The headline then reads "from" the
  // lowest one, and each version button shows its own price.
  const vp = (p.versions || []).map(v => v.price).filter(n => Number.isFinite(n) && n > 0);
  const lo = vp.length ? Math.min.apply(null, vp) : null;
  const hi = vp.length ? Math.max.apply(null, vp) : null;
  const base = p.price || lo;
  // No price: one line only. The hint repeats the same sentence as the main line otherwise.
  if (!base) return { main: tp.price, hint: '', short: tp.price, multi: false };
  const fmt = n => (ctx.lang === 'ar' ? `${Number(n).toLocaleString('en-US')} ج.م` : `EGP ${Number(n).toLocaleString('en-US')}`);
  const multi = !!(lo && hi && hi > lo);
  const from = multi ? (tp.priceFrom || '') : '';
  const promo = p.limitedOffer ? (ctx.lang === 'ar' ? 'لفترة محدودة' : 'Limited time') : '';
  return { main: tp.priceIs + from + fmt(base), hint: promo || tp.priceSetHint, short: from + fmt(base) + (promo ? ' · ' + promo : ''), multi };
}
function chipsFor(ctx, p, v) {
  // A version may carry its own chips: the EGP 450 gamepad offers two different models, so the
  // chips under the picker have to follow the chosen one instead of the listing's default.
  if (v && v.chips) return ctx.pick(v.chips);
  if (p.chips) return ctx.pick(p.chips);
  const t = ctx.t.product;
  return [t.cpuChip, t.ramChip(v.ram), p.storage, t.screenChip, t.gpuChip[v.gpu]];
}
// Product copy as one short line per fact, each with its own icon. The icons are decorative and
// marked aria-hidden, so a screen reader reads only the words. Falls back to the old paragraph if a
// product has no points yet.
function pointList(items) {
  return `<ul class="plist">${items.map(x => `<li><span class="ic" aria-hidden="true">${PICON[x.i] || ''}</span><span>${esc(x.t)}</span></li>`).join('')}</ul>`;
}
function pointsHtml(ctx, p) {
  // The three-line summary follows the chosen version when the versions are different models, so the
  // blue model's buttons and turbo never sit under the white one.
  const perVersion = (p.versions || []).some(v => v.points);
  if (perVersion) {
    return p.versions.map((v, i) => {
      const pts = v.points ? (v.points[ctx.lang] || v.points.ar) : ((p.points && p.points[ctx.lang]) || null);
      return `<div data-points-ver="${esc(v.id)}"${i ? ' hidden' : ''}>${pts ? pointList(pts) : `<p class="short">${esc(fillPrice(ctx, ctx.pick(p.short), p))}</p>`}</div>`;
    }).join('');
  }
  const pts = (p.points && p.points[ctx.lang]) || null;
  return pts ? pointList(pts) : `<p class="short">${esc(fillPrice(ctx, ctx.pick(p.short), p))}</p>`;
}
function versionButtons(ctx, p, idPrefix) {
  // Short spec cards only. The order message itself lives in the WhatsApp link (data-msg), never in
  // the visible text, so a card never grows into a wrapped sentence.
  if (p.versions.length < 2) return '';
  return `<div class="vsel" role="group" aria-label="${ctx.t.product.chooseVersion}">${p.versions.map((v, i) =>
    `<button type="button" class="vopt" data-ver="${esc(v.id)}" aria-pressed="${i === 0}" data-msg="${esc(ctx.pick(v.msg))}" data-chips="${jsonAttr(chipsFor(ctx, p, v))}"${v.brand ? ` data-brand="${esc(v.brand)}"` : ''}${v.img ? ` data-img="${ctx.asset(v.img.thumb)}" data-imgset="${esc(imgSet(ctx, v.img))}" data-alt="${esc(ctx.pick(v.img.alt))}"` : ''}><span class="vopt-dot" aria-hidden="true">${I.check}</span><span class="vopt-txt"><b>${esc(ctx.pick(v.label))}</b><small>${esc(ctx.pick(v.sub))}</small></span></button>`).join('')}</div>`;
}
// One badge only: the condition. Every device in the shop is used and imported, so a "just
// arrived" badge would claim something that is not true.
function badges(ctx, p) {
  const label = p && p.conditionLabel ? ctx.pick(p.conditionLabel) : (p && p.condition === 'new' ? ctx.t.product.condNew : ctx.t.product.cond);
  return `<span class="p-cond">${label}</span>`;
}

// Quick look: one sheet for every card on the page. It is filled from the card the customer tapped,
// so nothing is duplicated in the HTML and the WhatsApp link keeps the version already chosen there.
function quickView(ctx) {
  const tp = ctx.t.product;
  return `<div class="qv" id="qv" role="dialog" aria-modal="true" aria-labelledby="qv-h" hidden>
<div class="qv-panel">
<button class="qv-x" type="button" data-qv-close aria-label="${esc(tp.qvClose)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
<div class="qv-media"><img alt="" width="600" height="450" data-qv-img></div>
<div class="qv-body">
<span class="p-cat" data-qv-cat></span>
<h2 id="qv-h" data-qv-name></h2>
<div class="specs" data-qv-specs></div>
<div class="p-priceline"><b class="p-price" data-qv-price></b></div>
<div class="qv-cta"><a class="btn btn-wa" data-qv-wa rel="noopener"></a><a class="btn btn-more" data-qv-more></a></div>
</div>
</div>
</div>`;
}

function productCard(ctx, p, i, lvl = 3, sizes = GRID_SIZES, prio = false) {
  const t = ctx.t, tp = t.product;
  const v = p.versions[0];
  const img = p.images[0];
  const href = ctx.url('/product/' + p.slug);
  return `<article class="p-card" data-card="${esc(p.id)}" data-cat="${esc(p.category)}" data-order="${i}"${p.connection ? ` data-conn="${esc(p.connection)}" data-plat="${esc(p.platform || '')}"` : ''}>
<a class="p-stage${img ? '' : ' p-ph'}" href="${href}"${img ? '' : ` aria-label="${esc(p.name)}"`}>${img ? `<img src="${ctx.asset(img.thumb || img.src)}" srcset="${imgSet(ctx, img)}" sizes="${sizes}" width="${img.thumb ? 600 : 1200}" height="${img.thumb ? 450 : 900}" alt="${esc(ctx.pick(img.alt))}" loading="${prio ? 'eager' : 'lazy'}"${prio ? ' fetchpriority="high"' : ''} decoding="async">` : (CAT_ICON[p.category] || '')}${badges(ctx, p)}</a>
<div class="p-body">
<div class="p-head"><span class="p-cat">${esc(ctx.catLabel(p.category))} • ${esc(p.brand)}</span><button class="fav" type="button" data-fav="${esc(p.id)}" aria-pressed="false" aria-label="${esc(t.fav.add)}" title="${esc(t.fav.add)}" data-l-add="${esc(t.fav.add)}" data-l-remove="${esc(t.fav.remove)}">${I.heart}</button></div>
<h${lvl}><a href="${href}">${esc(p.name)}</a></h${lvl}>
${versionButtons(ctx, p)}
<div class="specs" data-specs>${chipsFor(ctx, p, v).map(c => `<span class="spec">${esc(c)}</span>`).join('')}</div>
${p.condition === 'new' ? `<div class="p-priceline"><b class="p-price">${esc(priceOf(ctx, p).short)}</b></div>` : ''}
<div class="p-foot">
<a class="btn btn-wa js-wa" href="${esc(ctx.waSales(ctx.pick(v.msg)))}" rel="noopener" data-track="${esc(p.id)}" data-wa-link>${I.wa}<span>${p.price ? tp.order : tp.ask}</span></a>
<a class="btn btn-more" href="${href}">${tp.details}</a>
<button class="btn btn-qv" type="button" data-qv aria-haspopup="dialog" aria-controls="qv">${tp.quick}</button>
</div>
${p.condition === 'new' ? '' : `<div class="p-meta"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>${tp.inStore}</span><span class="p-price">${priceOf(ctx, p).short}</span></div>`}
</div>
</article>`;
}

// ----- pages -----
function home(ctx) {
  const { t } = ctx, h = t.home;
  const cats = ctx.site.categories;
  // Bento tiles: the main category takes the large cell and shows two real devices from it, so the
  // first thing under the hero is a device someone can open, not four identical buttons. Any category
  // that is not in the list below still gets a tile, so adding stock later needs no code change.
  const CAT_ORDER = ['laptops', 'accessories', 'monitors', 'desktops'];
  const ordered = CAT_ORDER.filter(c => cats.includes(c)).concat(cats.filter(c => !CAT_ORDER.includes(c)));
  const catCards = ordered.map(c => {
    const n = catCount(ctx, c);
    const sub = n ? `${n} ${n === 1 ? t.count1 : t.countN}` : t.soon;
    const big = c === 'laptops';
    const shots = big
      ? ctx.products.filter(p => p.category === c && p.images.length).slice(0, 3)
          .map(p => `<img src="${ctx.asset(p.images[0].thumb || p.images[0].src)}" alt="" width="300" height="225" loading="lazy" decoding="async">`).join('')
      : '';
    const cls = (big ? ' cat-lg' : (c === 'accessories' ? ' cat-wide' : '')) + (n ? '' : ' cat-soon');
    const inner = `<span class="ic">${CAT_ICON[c]}</span><span class="cat-txt"><b>${esc(ctx.catLabel(c))}</b><span>${sub}</span></span>${shots ? `<span class="cat-shots">${shots}</span>` : ''}`;
    // A category with no stock stays visible but is not a link: tapping it would drop the customer
    // into the full catalogue, which reads as a broken promise.
    return n ? `<a class="cat${cls}" href="${ctx.catLink(c)}">${inner}</a>` : `<div class="cat${cls}">${inner}</div>`;
  }).join('');
  // Home hero: an interactive showroom. White ground, one large device on it, three small choices
  // above, and the four specs as chips beside the machine on a wide screen and under it on a phone.
  // Every panel is in the HTML, so a crawler reads all three devices; only one is shown at a time.
  // Nothing here is a dark card, and nothing claims what a machine can run.
  const SHOW = [
    { key: 'study', id: 'precision-3540', specs: [['المعالج', 'Processor'], ['الرام', 'RAM', 'الذاكرة (RAM)', 'Memory (RAM)'], ['التخزين', 'Storage'], ['الشاشة', 'Display']] },
    { key: 'office', id: 'elitebook-850-g7', specs: [['المعالج', 'Processor'], ['الرام', 'RAM', 'الذاكرة (RAM)', 'Memory (RAM)'], ['التخزين', 'Storage'], ['الكيبورد', 'Keyboard']] },
    { key: 'design', id: 'zbook-studio-g5', specs: [['المعالج', 'Processor'], ['الرام', 'RAM', 'الذاكرة (RAM)', 'Memory (RAM)'], ['التخزين', 'Storage'], ['كارت الشاشة', 'Graphics']] }
  ].map(f => ({ ...f, p: ctx.products.find(x => x.id === f.id) })).filter(f => f.p);
  const specChip = (p, k) => {
    const row = (p.specs || []).find(x => k.includes(x.k.ar) || k.includes(x.k.en));
    return row ? `<li><b>${esc(ctx.pick(row.k))}</b><span>${esc(ctx.pick(row.v))}</span></li>` : '';
  };
  const showPicks = SHOW.map((f, i) => {
    const shot = f.p.images.find(x => /right-angle/.test(x.src)) || f.p.images.find(x => /angle/.test(x.src)) || f.p.images[0];
    return `<button type="button" class="show-pick" role="tab" id="fd-t-${f.key}" aria-controls="fd-p-${f.key}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-fd-tab>
<span class="sp-art"><img src="${ctx.asset(shot.thumb || shot.src)}" alt="" width="168" height="126"${i ? ' loading="lazy"' : ''} decoding="async"></span>
<span class="sp-tx"><b>${esc(f.p.name)}</b><small>${h.show.use[f.key]}</small></span>
</button>`;
  }).join('');
  const showCards = SHOW.map((f, i) => {
    const p = f.p;
    const shot = p.images.find(x => /right-angle/.test(x.src)) || p.images.find(x => /angle/.test(x.src)) || p.images[0];
    const src = ctx.asset(shot.thumb || shot.src), full = ctx.asset(shot.src);
    const chips = f.specs.map(k => specChip(p, k)).join('');
    const half = f.specs.length / 2;
    return `<article class="show-card" id="fd-p-${f.key}" role="tabpanel" aria-labelledby="fd-t-${f.key}"${i ? ' hidden' : ''}>
<ul class="show-specs sp-a">${f.specs.slice(0, half).map(k => specChip(p, k)).join('')}</ul>
<div class="show-art"><img src="${src}" srcset="${src} 600w, ${full} 1200w" sizes="(min-width:1024px) 560px, 86vw" width="1200" height="900" alt="${esc(shot.alt ? ctx.pick(shot.alt) : p.name)}"${i ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async"></div>
<ul class="show-specs sp-b">${f.specs.slice(half).map(k => specChip(p, k)).join('')}</ul>
<div class="show-actions">
<a class="btn btn-red" href="${ctx.url('/product/' + p.slug)}">${h.show.cta}</a>
<button type="button" class="btn show-wa" data-wa-choose data-wa-msg="${esc(ctx.waSales(ctx.pick(p.versions[0].msg)))}" data-wa-device="${esc(p.name)}" aria-haspopup="dialog" aria-controls="wa-choose" aria-expanded="false">${I.wa}${h.show.ask}</button>
</div>
<p class="show-price">${esc(p.price ? priceOf(ctx, p).short : h.show.price)}</p>
</article>`;
  }).join('');
  const hero = `<section class="show" aria-labelledby="show-h">
<div class="container">
<h1 id="show-h">${h.h1a} <br>${h.h1b}<span class="hl">${h.h1hl}</span>${h.h1c}</h1>
<p class="show-sub">${h.p}</p>
<div class="show-picks" role="tablist" aria-label="${esc(h.show.tabsLabel)}">${showPicks}</div>
<div class="show-panels">${showCards}</div>
<a class="show-all" href="${ctx.url('/products')}">${h.show.all}<span aria-hidden="true">←</span></a>
</div></section>`;
  const body = `${hero}
<section class="section"><div class="container">
<div class="cats">${catCards}</div></div></section>
${cats.map(c => {
    const items = ctx.products.filter(p => p.category === c);
    if (!items.length) return '';
    return `<section class="section"><div class="container"><h2 class="rail-h">${esc(ctx.catLabel(c))}</h2>${soloOrRail(ctx, items)}</div></section>`;
  }).join('')}
<div class="container">${copyBlocks([{ h: h.needH, ps: h.needPs }])}</div>
<div class="container"><section class="services"><h2>${h.srvH}</h2><p>${h.srvP}</p><div class="srv-list">
<div class="srv"><span class="ic">${I.wrench}</span><div><b>${h.srv1}</b><span>${h.srv1s}</span></div></div>
<div class="srv"><span class="ic">${I.cart}</span><div><b>${h.srv2}</b><span>${h.srv2s}</span></div></div></div></section>
${ctaStrip(ctx)}</div>`;
  const ld = [orgLd(ctx)];
  // The home hero is drawn in CSS now, so the share card is a real 1200x630 crop of it rather than
  // the old video poster: the preview matches the page someone lands on, in the page's own language.
  return layout(ctx, { title: h.title, desc: h.desc, path: '/', cur: 'home', splash: true, ld, script: '/js/finder.js', image: `/img/og-home-${ctx.lang}.jpg` }, body);
}

function ctaStrip(ctx) {
  const c = ctx.t.cta;
  return `<section class="cta-strip"><h3>${c.h}</h3><p>${c.p}</p><a class="btn btn-red js-wa" href="${esc(ctx.waSales(c.msg))}" rel="noopener" data-track="cta">${I.wa}${c.btn}</a></section>`;
}

function innerHero(ctx, cur, crumb, h1a, h1b, p) {
  return mediaHero(ctx, 'hero', 'ihero', `<div class="container"><div class="crumbs"><a href="${ctx.url('/')}">${ctx.t.nav.home}</a> ${ctx.lang === 'ar' ? '←' : '→'} <b>${esc(crumb)}</b></div><h1>${esc(h1a)}${h1b ? ` <br><span class="hl">${esc(h1b)}</span>` : ''}</h1><p>${esc(p)}</p></div>`, '/img/poster-hero.webp', false).replace(' loading="lazy"', ' fetchpriority="high"');
}

function facet(title, name, opts) {
  // A facet with nothing behind it is not shown at all. It comes back on its own the moment a
  // product lands in that category or carries that spec, so no page ever offers a dead filter.
  const live = opts.filter(o => o.n > 0);
  if (!live.length) return '';
  return `<div class="fg" role="group" aria-label="${title}"><div class="fg-h">${title}</div>${live.map(o => `<label class="opt"><input type="checkbox" name="${name}" value="${esc(o.v)}"> ${esc(o.l)} <em>${o.n}</em></label>`).join('')}</div>`;
}

function catalogData(ctx) {
  const tp = ctx.t.products;
  return ctx.products.map((p, i) => ({
    id: p.id, order: i, cat: p.category, ty: p.category === 'accessories' ? 'acc:' + (p.connection || '') : p.category, plat: p.platform || '', brand: p.brand, brands: (p.versions || []).map(v => v.brand).filter(Boolean).length ? [...new Set(p.versions.map(v => v.brand).filter(Boolean))] : [p.brand], cpu: p.cpuFamily, storage: p.storage,
    ram: [...new Set(p.versions.map(v => v.ram))], gpu: [...new Set(p.versions.map(v => v.gpu))],
    versions: p.versions.map(v => ({ id: v.id, ram: v.ram, gpu: v.gpu, brand: v.brand || '' })),
    name: p.name,
    text: [p.name, p.brand, p.cpu, p.cpuFamily, p.storage, String(p.screen || ''), ...p.versions.flatMap(v => [ctx.pick(v.label), ctx.pick(v.sub), v.ram + 'gb', ctx.t.product.gpuChip[v.gpu]]), ...(p.chips ? [].concat(p.chips.ar || [], p.chips.en || []) : [])].join(' ').toLowerCase()
  }));
}

function listing(ctx) {
  const { t } = ctx, tp = t.products;
  const P = ctx.products;
  const PL = P.filter(p => p.cpuFamily && p.cpuFamily !== '-'); // spec facets only describe computers
  const uniq = (fn, src = P) => { const m = new Map(); src.forEach(p => fn(p).forEach(v => m.set(v, (m.get(v) || 0) + 1))); return [...m]; };
  // Category facet lists every category the shop has, including ones with no products yet, so a
  // category link always has a box to check and the result reads 0 instead of silently showing all.
  const catCounts = new Map();
  P.forEach(p => catCounts.set(p.category, (catCounts.get(p.category) || 0) + 1));
  const cats = ctx.site.categories.map(c => ({ v: c, l: ctx.catLabel(c), n: catCounts.get(c) || 0 }));
  // A product whose versions are different brands belongs to each of them, not to a third label
  // invented by joining the two names.
  const brandOf = p => {
    const own = [...new Set((p.versions || []).map(v => v.brand).filter(Boolean))];
    return own.length ? own : [p.brand];
  };
  const brands = uniq(p => brandOf(p)).map(([v, n]) => ({ v, l: v, n }));
  const cpus = uniq(p => [p.cpuFamily], PL).map(([v, n]) => ({ v, l: v, n }));
  const rams = uniq(p => [...new Set(p.versions.map(v => v.ram))], PL).sort((a, b) => b[0] - a[0]).map(([v, n]) => ({ v: String(v), l: ctx.lang === 'ar' ? `${v} جيجا` : `${v}GB`, n }));
  const stor = uniq(p => [p.storage], PL).map(([v, n]) => ({ v, l: v, n }));
  const gpuLabel = { none: tp.gpuNone, amd2: tp.gpuAmd2, nvidia2: tp.gpuNvidia2, nvidia4: tp.gpuNvidia4 };
  const gpus = uniq(p => [...new Set(p.versions.map(v => v.gpu))], PL).map(([v, n]) => ({ v, l: gpuLabel[v] || tp.gpuAmd2, n }));
  // Sort by type follows the shop's real taxonomy: category, then an accessory's own type, then its
  // group (wired / PlayStation / wireless) in the order the site already lists them.
  const typeOrder = [];
  (ctx.site.categories || []).forEach(c => {
    if (c === 'accessories') (ctx.site.connections || []).forEach(cn => typeOrder.push('acc:' + cn.id));
    else typeOrder.push(c);
  });
  const platOrder = (ctx.site.platforms || []).map(x => x.id);
  const catalog = { lang: ctx.lang, cats: t.cats, items: catalogData(ctx), typeOrder, platOrder, s: { count1: tp.countWord, countN: tp.countWords, show: tp.show, empty: tp.empty, clear: tp.clear, chips: t.js.chips, filter: tp.filter, gpu: { none: tp.gpuNone, amd2: tp.gpuAmd2, nvidia2: tp.gpuNvidia2, nvidia4: tp.gpuNvidia4 }, ram: ctx.lang === 'ar' ? ' جيجا' : 'GB' } };
  const body = `${innerHero(ctx, 'products', t.nav.products, tp.h1a, tp.h1b, tp.p)}
<div class="container">
<div class="listing">
<div class="dim" data-dim></div>
<aside class="sheet" id="filters" aria-label="${tp.filterH}">
<div class="grab"></div>
<div class="sh-head"><h2>${tp.filterH}</h2><button type="button" data-clear>${tp.clear}</button></div>
<form class="sh-body" id="filter-form">
${facet(tp.fCat, 'cat', cats)}${facet(tp.fBrand, 'brand', brands)}${facet(tp.fCpu, 'cpu', cpus)}${facet(tp.fRam, 'ram', rams)}${facet(tp.fStorage, 'storage', stor)}${facet(tp.fGpu, 'gpu', gpus)}
</form>
<div class="sh-foot"><button type="button" class="b" data-close>${tp.cancel}</button><button type="button" class="a" data-close data-show>${tp.show} <span data-n>${P.length}</span> ${tp.resultsWord}</button></div>
</aside>
<div class="results">
<form class="search" role="search" id="search-form"><svg viewBox="0 0 24 24" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg><label class="sr-only" for="q">${t.search}</label><input id="q" name="q" type="search" placeholder="${tp.searchPh}" autocomplete="off"></form>
<div class="toolbar"><button type="button" class="tb on filter-open" data-open aria-controls="filters">${I.filt}${tp.filter} <span class="cnt" data-fcount hidden>0</span></button>
<label class="tb">${I.sort}<span class="sr-only">${tp.sort}</span><select id="sort" aria-label="${tp.sort}"><option value="recent">${tp.sort}: ${tp.sortNew}</option><option value="name">${tp.sort}: ${tp.sortName}</option><option value="type">${tp.sort}: ${tp.sortType}</option></select></label></div>
<div class="fav-bar" data-fav-bar hidden><span class="fav-n"><b data-fav-n>0</b> <span data-fav-word data-w1="${esc(t.fav.w1)}" data-wn="${esc(t.fav.wn)}"></span></span><span class="fav-note">${esc(t.fav.local)}</span><button class="fav-clear" type="button" data-fav-clear aria-describedby="fav-hold"><span class="fav-tx">${esc(t.fav.clear)}</span><span class="fav-ring" aria-hidden="true"></span></button><span class="sr-only" id="fav-hold">${esc(t.fav.hold)}. ${esc(t.fav.holdKey)}</span></div>
<p class="fav-done" data-fav-done role="status" aria-live="polite" hidden>${esc(t.fav.cleared)}</p>
<div class="chips" data-chips></div>
<p class="count" aria-live="polite" data-count><b>${P.length}</b> ${P.length === 1 ? tp.countWord : tp.countWords}</p>
<a class="f-reset" href="${ctx.url('/products')}" data-freset hidden>${esc(tp.clearFilters)}</a>
<div class="pgrid" data-grid>${P.map((p, i) => productCard(ctx, p, i, 2, GRID_SIZES, i === 0)).join('')}</div>
<div class="empty" data-empty hidden role="status"><b>${tp.emptyH}</b><span>${tp.empty}</span><button type="button" class="btn btn-red" data-empty-clear>${tp.clear}</button></div>
${ctaStrip(ctx)}
</div></div></div>
<script type="application/json" id="catalog">${JSON.stringify(catalog).replace(/</g, '\\u003c')}</script>
<script>${PRE_FILTER}</script>`;
  return layout(ctx, { title: tp.title, desc: tp.desc, path: '/products', cur: 'products', script: '/js/listing.js', ...preloadFirst(ctx, P[0]), ld: [orgLd(ctx)] }, body);
}

// One page per category that has something in it. The page is written out on the server so a
// search engine sees the products without running any JavaScript.
// ----- accessories -----
// A category page, not a product page: the picture is a clean representative shot of the kind of
// item we carry, never a claim that a specific model is on the shelf. Stock changes daily, so the
// page asks the visitor to check on WhatsApp instead of listing things we may not have.
function accTile(ctx, a) {
  return `<a class="acc-tile" href="${ctx.page('/' + a.slug)}">
${a.thumb ? `<span class="acc-pic"><img src="${ctx.asset(a.thumb)}" width="600" height="450" alt="${esc(ctx.pick(a.name))}" loading="lazy" decoding="async"></span>` : `<span class="acc-pic acc-pic-none" aria-hidden="true">${PICON.disk}</span>`}
<b>${esc(ctx.pick(a.name))}</b><span class="acc-line">${esc(ctx.pick(a.intro))}</span></a>`;
}

function accessories(ctx) {
  const { t } = ctx, a = t.acc;
  // Two separate taxonomies, never mixed: the sections are the connection (wired / wireless) and the
  // chips filter the platform (PC / PS2 / PS3 / multi), so a cable type is never offered as a console.
  const conns = ctx.site.connections || [];
  const plats = ctx.site.platforms || [];
  const P = ctx.products.filter(p => p.category === 'accessories');
  const byConn = id => P.filter(p => (p.connection || '') === id);
  const byPlat = id => P.filter(p => (p.platform || '') === id);
  const first = (conns.find(x => byConn(x.id).length) || conns[0] || {}).id;
  const livePlats = plats.filter(x => byPlat(x.id).length);
  const chips = livePlats.map(x => {
    const n = byPlat(x.id).length;
    return `<button type="button" class="f-pill acc-chip" data-plat="${esc(x.id)}" aria-pressed="false">${esc(ctx.pick(x.name))} <span class="n">${n}</span></button>`;
  }).join('');
  const sections = conns.filter(x => byConn(x.id).length).map(x => {
    const items = byConn(x.id);
    const inner = soloOrRail(ctx, items);
    return `<section class="acc-sec" data-conn-sec="${esc(x.id)}"><div class="sec-head"><h2>${esc(ctx.pick(x.name))}</h2>${x.note ? `<p class="grp-note">${esc(ctx.pick(x.note))}</p>` : ''}</div>${inner}</section>`;
  }).join('');
  // Same drawer as the products page, built from the only facet this page has: the accessory type.
  // Mobile only - from 1024px the chips and the sections already show everything at once.
  const tp = t.products;
  const facetOpts = livePlats.map(x => `<label class="opt"><input type="checkbox" name="acc" value="${esc(x.id)}"> ${esc(ctx.pick(x.name))} <em>${byPlat(x.id).length}</em></label>`).join('');
  // A drawer with one facet cannot filter anything, so it only appears once a second type has stock.
  const drawer = livePlats.length < 2 ? '' : `<div class="dim" data-dim></div>
<aside class="sheet acc-sheet" id="acc-filters" aria-label="${esc(a.listH)}">
<div class="grab"></div>
<div class="sh-head"><h2>${esc(a.listH)}</h2><button type="button" data-acc-clear>${tp.clear}</button></div>
<div class="sh-body" id="acc-filter-form"><div class="fg" role="group" aria-label="${esc(a.listH)}"><div class="fg-h">${esc(a.listH)}</div>${facetOpts}</div></div>
<div class="sh-foot"><button type="button" class="b" data-acc-close>${tp.cancel}</button><button type="button" class="a" data-acc-apply data-acc-close>${tp.show} <span data-acc-n>${P.length}</span> ${tp.resultsWord}</button></div>
</aside>`;
  const body = `${innerHero(ctx, 'products', t.nav.accessories, a.h1a, a.h1b, a.p)}
<div class="container">
<section class="sec2">
${drawer ? `<div class="toolbar acc-toolbar"><button type="button" class="tb on filter-open" data-acc-open aria-controls="acc-filters" aria-expanded="false">${I.filt}${tp.filter} <span class="cnt" data-acc-count hidden>0</span></button></div>` : ''}
${drawer}
<div class="filters-row acc-filters" role="group" aria-label="${esc(a.listH)}">${chips}</div>
${sections}
<p class="acc-note">${a.note}</p></section>
${ctaStrip(ctx)}
</div>`;
  const ld = [orgLd(ctx), siteLd(ctx), {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: a.title, description: a.desc, inLanguage: ctx.lang,
    mainEntity: { '@type': 'ItemList', numberOfItems: ctx.accessories.length,
      itemListElement: ctx.accessories.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: ctx.pick(x.name), url: ctx.siteUrl ? ctx.siteUrl + ctx.langPath('/' + x.slug) : undefined })) }
  }, crumbsLd(ctx, [{ name: t.product.home, path: '/' }, { name: t.nav.products, path: '/products' }, { name: a.crumb, path: '/accessories' }])];
  return layout(ctx, { title: a.title, desc: a.desc, path: '/accessories', cur: 'accessories', ...preloadFirst(ctx, (byConn(first)[0]) || P[0]), ld }, body);
}

function accessoryPage(ctx, acc, P = []) {
  const { t } = ctx, a = t.acc, name = ctx.pick(acc.name);
  const others = ctx.accessories.filter(x => x.slug !== acc.slug);
  const msg = a.waMsg + ' ' + name;
  const title = name + ' | ' + ctx.pick(ctx.site.name);
  const desc = ctx.pick(acc.intro) + ' ' + a.descTail;
  const body = `${innerHero(ctx, 'products', t.nav.products, name, '', ctx.pick(acc.intro))}
<div class="container">
${P.length ? '' : `<section class="sec2"><div class="acc-hero">
${acc.image ? `<div class="acc-hero-pic"><img src="${ctx.asset(acc.image)}" srcset="${ctx.asset(acc.thumb)} 600w, ${ctx.asset(acc.image)} 1200w" sizes="(min-width:768px) 460px, 92vw" alt="${esc(name)}" width="1200" height="900" loading="lazy" decoding="async"></div>` : ''}
<div class="acc-hero-txt"><h2>${a.coversH}</h2>
<ul class="plist">${ctx.pick(acc.bullets).map(b => `<li><span class="ic" aria-hidden="true">${PICON.check}</span><span>${esc(b)}</span></li>`).join('')}</ul>
<p class="acc-note">${a.note}</p>
${acc.credit && ctx.pick(acc.credit) ? `<p class="acc-credit">${a.credit}${esc(ctx.pick(acc.credit))}</p>` : ''}
<a class="btn btn-red" href="${esc(ctx.waSales(msg))}" rel="noopener" data-track="${esc(acc.slug)}">${I.wa}<span>${a.ask}</span></a>
</div></div></section>`}
${P.length ? `<section class="sec2"><h2 class="sr-only">${esc(name)}</h2>${rail(ctx, P.map((p, i) => productCard(ctx, p, i, 3, RAIL_SIZES)).join(''))}</section>` : ''}
${others.length ? `<div class="filters-row">${others.map(x => `<a class="f-pill" href="${ctx.page('/' + x.slug)}">${esc(ctx.pick(x.name))}</a>`).join('')}</div>` : ''}
${ctaStrip(ctx)}
</div>`;
  const ld = [orgLd(ctx), siteLd(ctx), {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name, description: desc, inLanguage: ctx.lang,
    mainEntity: P.length ? { '@type': 'ItemList', numberOfItems: P.length,
      itemListElement: P.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: ctx.siteUrl ? ctx.siteUrl + ctx.langPath('/product/' + p.slug) : undefined })) } : { '@type': 'ItemList', numberOfItems: ctx.pick(acc.bullets).length,
      itemListElement: ctx.pick(acc.bullets).map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: b })) }
  }, crumbsLd(ctx, [{ name: t.product.home, path: '/' }, { name: t.nav.products, path: '/products' }, { name: a.crumb, path: '/accessories' }, { name, path: '/' + acc.slug }])];
  return layout(ctx, { title, desc, path: '/' + acc.slug, cur: 'products', preloadImg: acc.image || '/img/poster-hero.webp', ld }, body);
}

function category(ctx, cat) {
  const accCat = ctx.accessories.find(a => a.slug === cat);
  if (accCat) return accessoryPage(ctx, accCat, ctx.products.filter(p => p.category === cat));
  const { t } = ctx, cp = t.catPage[cat];
  const P = ctx.products.filter(p => p.category === cat);
  const others = ctx.site.categories.filter(c => c !== cat && ctx.hasCatPage(c));
  const groups = (ctx.site.groups && ctx.site.groups[cat]) || [];
  const grid = items => rail(ctx, items.map((p, i) => productCard(ctx, p, i, 3, RAIL_SIZES)).join(''));
  const listing = groups.length
    ? groups.map(g => { const items = P.filter(p => p.group === g.id); return items.length ? `<section class="sec2"><div class="sec-head"><h2>${esc(ctx.pick(g.name))}</h2></div>${g.note ? `<p class="grp-note">${esc(ctx.pick(g.note))}</p>` : ''}${grid(items)}</section>` : ''; }).join('')
    : `<section class="sec2"><h2 class="sr-only">${esc(ctx.catLabel(cat))}</h2>${grid(P)}</section>`;
  const body = `${innerHero(ctx, cat === 'accessories' ? 'accessories' : 'products', ctx.catLabel(cat), cp.h1a, cp.h1b, cp.p)}
<div class="container">
${listing}
${copyBlocks(cp.blocks)}
${others.length ? `<div class="filters-row">${others.map(c => `<a class="f-pill" href="${ctx.catLink(c)}">${esc(ctx.catLabel(c))} <span class="n">${catCount(ctx, c)}</span></a>`).join('')}</div>` : ''}
${artsBlock(ctx, cat)}
${ctaStrip(ctx)}
</div>`;
  const ld = [orgLd(ctx), siteLd(ctx), {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: cp.title, description: cp.desc, inLanguage: ctx.lang,
    mainEntity: {
      '@type': 'ItemList', numberOfItems: P.length,
      itemListElement: P.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: ctx.siteUrl ? ctx.siteUrl + ctx.langPath('/product/' + p.slug) : undefined }))
    }
  }, crumbsLd(ctx, [{ name: t.product.home, path: '/' }, { name: t.nav.products, path: '/products' }, { name: ctx.catLabel(cat), path: '/' + cat }])];
  return layout(ctx, { title: cp.title, desc: cp.desc, path: '/' + cat, cur: cat === 'accessories' ? 'accessories' : 'products', ...preloadFirst(ctx, P[0]), ld }, body);
}

// ----- articles -----
// The blog is plain server-rendered pages like everything else: an index, one page per article,
// its own title/description/canonical/hreflang, BreadcrumbList and Article structured data.
const MONTHS = {
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
};
function fmtDate(ctx, iso) {
  const d = new Date(String(iso) + 'T00:00:00Z');
  if (isNaN(d.getTime())) return '';
  return `${d.getUTCDate()} ${MONTHS[ctx.lang][d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
function artBody(a, lang) { return a.body[lang] || a.body.ar || []; }
function readMins(ctx, a) {
  const txt = artBody(a, ctx.lang).map(b => [b.h || '', b.p || '', (b.ul || []).join(' ')].join(' ')).join(' ');
  const words = txt.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.round(words / 180));
}
function artBlocks(ctx, a) {
  return artBody(a, ctx.lang).map(b =>
    `${b.h ? `<h2>${esc(b.h)}</h2>` : ''}${b.p ? `<p>${esc(b.p)}</p>` : ''}${b.ul ? `<ul>${b.ul.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`).join('\n');
}
function artCard(ctx, a) {
  return `<a class="art-card" href="${ctx.page('/articles/' + a.slug)}">
<span class="p-cat">${readMins(ctx, a)} ${ctx.t.art.mins}</span>
<h3>${esc(ctx.pick(a.h1))}</h3>
<p>${esc(ctx.pick(a.excerpt))}</p>
<span class="art-more">${ctx.t.art.open} ${ctx.lang === 'ar' ? '←' : '→'}</span></a>`;
}
// Articles for the category page a reader just landed on.
function artsBlock(ctx, cat) {
  const list = ctx.articles.filter(a => a.cat === cat).slice(0, 3);
  if (!list.length) return '';
  return `<section class="sec2"><div class="art-grid">${list.map(a => artCard(ctx, a)).join('')}</div></section>`;
}
// Articles that belong to the device on the page.
function readBlock(ctx, p) {
  const list = ctx.articles.filter(a => a.product === p.id).slice(0, 2);
  if (!list.length) return '';
  return `<section class="sec2"><h2>${ctx.t.art.beforeBuy}</h2><div class="art-grid">${list.map(a => artCard(ctx, a)).join('')}</div></section>`;
}
function articlesIndex(ctx) {
  const { t } = ctx, ar = t.art, list = ctx.articles;
  const body = `${innerHero(ctx, 'articles', t.nav.articles, ar.h1a, ar.h1b, ar.p)}
<div class="container">
<section class="sec2"><div class="sec-head"><h2>${ar.listH}</h2><span class="count"><b>${list.length}</b> ${ar.count}</span></div>
<div class="art-grid">${list.map(a => artCard(ctx, a)).join('')}</div></section>
${ctaStrip(ctx)}
</div>`;
  const ld = [orgLd(ctx), siteLd(ctx), {
    '@context': 'https://schema.org', '@type': 'CollectionPage', name: ar.title, description: ar.desc, inLanguage: ctx.lang,
    mainEntity: {
      '@type': 'ItemList', numberOfItems: list.length,
      itemListElement: list.map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: ctx.pick(a.h1), url: ctx.siteUrl ? ctx.siteUrl + ctx.langPath('/articles/' + a.slug) : undefined }))
    }
  }, crumbsLd(ctx, [{ name: t.product.home, path: '/' }, { name: t.nav.articles, path: '/articles' }])];
  return layout(ctx, { title: ar.title, desc: ar.desc, path: '/articles', cur: 'articles', preloadImg: '/img/poster-hero.webp', ld }, body);
}
function article(ctx, a) {
  const { t } = ctx, ar = t.art, path = '/articles/' + a.slug;
  const others = ctx.articles.filter(x => x.slug !== a.slug).slice(0, 3);
  const body = `<div class="container">
<nav class="crumb2" aria-label="breadcrumb"><a href="${ctx.url('/')}">${t.product.home}</a> ${ctx.lang === 'ar' ? '←' : '→'} <a href="${ctx.page('/articles')}">${t.nav.articles}</a> ${ctx.lang === 'ar' ? '←' : '→'} <b>${esc(ctx.pick(a.h1))}</b></nav>
<article class="art">
<header class="art-head">
<span class="p-cat">${t.cats[a.cat] || t.nav.articles}</span>
<h1>${esc(ctx.pick(a.h1))}</h1>
<p class="art-meta"><time datetime="${esc(a.date)}">${fmtDate(ctx, a.date)}</time> · ${readMins(ctx, a)} ${ar.mins}</p>
<p class="art-lede">${esc(ctx.pick(a.excerpt))}</p>
</header>
<div class="art-body">${artBlocks(ctx, a)}</div>
</article>
${ctaStrip(ctx)}
${others.length ? `<section class="sec2"><div class="sec-head"><h2>${ar.more}</h2><a href="${ctx.page('/articles')}">${ar.all}</a></div><div class="art-grid">${others.map(x => artCard(ctx, x)).join('')}</div></section>` : ''}
</div>`;
  const ld = [orgLd(ctx), siteLd(ctx), {
    '@context': 'https://schema.org', '@type': 'Article',
    headline: ctx.pick(a.h1), description: ctx.pick(a.desc), inLanguage: ctx.lang === 'ar' ? 'ar' : 'en',
    datePublished: a.date, dateModified: a.updated || a.date,
    author: { '@type': 'Organization', name: ctx.pick(ctx.site.name), url: ctx.siteUrl || undefined },
    publisher: { '@type': 'Organization', name: ctx.pick(ctx.site.name), logo: { '@type': 'ImageObject', url: ctx.siteUrl ? ctx.siteUrl + '/img/icon-512.png' : undefined } },
    image: [ctx.siteUrl ? ctx.siteUrl + '/img/probook-front.webp' : '/img/probook-front.webp'],
    articleSection: t.cats[a.cat] || t.nav.articles,
    mainEntityOfPage: ctx.siteUrl ? { '@type': 'WebPage', '@id': ctx.siteUrl + ctx.langPath(path) } : undefined
  }, crumbsLd(ctx, [{ name: t.product.home, path: '/' }, { name: t.nav.articles, path: '/articles' }, { name: ctx.pick(a.h1), path }])];
  if (a.faq && a.faq.length) ld.push(faqLd(ctx, a.faq));
  return layout(ctx, { title: ctx.pick(a.title), desc: ctx.pick(a.desc), path, cur: 'articles', preloadImg: '/img/poster-hero.webp', ld }, body);
}

// A product whose versions are different models (the 450 set: blue Point PT-600D, white COUGAR 2082)
// gets one spec table per version, and the picker shows the chosen one. A product with one model keeps
// a single table, exactly as before.
function specTables(ctx, p, tp, condRow) {
  const perVersion = (p.versions || []).some(v => v.specs && v.specs.length);
  const rowsOf = list => list.map(r => `<div><span>${esc(ctx.pick(r.k))}</span><b>${esc(ctx.pick(r.v))}</b></div>`).join('');
  if (!perVersion) return `<div class="tbl">${specRows(ctx, p, tp)}${condRow}</div>`;
  return p.versions.map((v, i) => {
    const rows = (v.specs && v.specs.length) ? rowsOf(v.specs) : specRows(ctx, p, tp);
    return `<div class="tbl" data-specs-ver="${esc(v.id)}"${i ? ' hidden' : ''}>${rows}${condRow}</div>`;
  }).join('');
}

function specRows(ctx, p, tp) {
  if (p.specs) return p.specs.map(r => `<div><span>${esc(ctx.pick(r.k))}</span><b>${esc(ctx.pick(r.v))}</b></div>`).join('\n');
  return `<div><span>${tp.rModel}</span><b>${esc(p.name)}</b></div>
<div><span>${tp.rCpu}</span><b>${esc(p.cpu)} (${tp.gen6})</b></div>
<div><span>${tp.rRam}</span><b>${tp.ramBoth}</b></div>
<div><span>${tp.rStorage}</span><b>${esc(p.storage)}</b></div>
<div><span>${tp.rGpu}</span><b>${tp.gpuBoth}</b></div>
<div><span>${tp.rScreen}</span><b>${p.screen} ${tp.inch}</b></div>`;
}

function probookPicker(ctx, p) {
  const tp = ctx.t.product, ar = ctx.lang === 'ar';
  const gpu = {
    none: ar ? 'Intel HD Graphics 520 مدمج' : 'Intel HD Graphics 520 (integrated)',
    amd2: ar ? 'AMD 2 جيجا منفصل' : 'AMD 2GB (dedicated)'
  };
  const options = text => p.versions.map(v => `<option value="${esc(v.id)}">${esc(text(v))}</option>`).join('');
  return `<fieldset class="probook-picker" data-probook-picker hidden>
<legend>${ar ? 'اختار مواصفات النسخة' : 'Choose your configuration'}</legend>
<dl><div><dt>${tp.rCpu}</dt><dd dir="ltr">${esc(p.cpu)}</dd></div><div><dt>${tp.rStorage}</dt><dd dir="ltr">${esc(p.storage === 'SSD 256' ? '256 GB SSD' : p.storage)}</dd></div></dl>
<p>${ar ? 'لما تغيّر RAM أو كارت الشاشة هتتحدد النسخة المتاحة بالمواصفات دي. المعالج والـSSD واحد في النسختين.' : 'Changing RAM or graphics selects the matching shop version. The processor and storage are the same in both.'}</p>
<label>${tp.rRam}<select data-select-ram>${options(v => ar ? `${v.ram} جيجا` : `${v.ram}GB`)}</select></label>
<label>${tp.rGpu}<select data-select-gpu>${options(v => gpu[v.gpu])}</select></label>
</fieldset>`;
}

// One photo viewer per product page: the stage (arrows, counter, zoom button) plus a modal that opens
// the full-size photo with pinch/wheel zoom, keyboard and a focus trap. The modal ships hidden and its
// image stays empty until it is opened, so a visitor who never opens it downloads nothing extra.
function lightbox(ctx, multi = true) {
  const tp = ctx.t.product, rtl = ctx.t.dir === 'rtl';
  const leftLabel = rtl ? tp.next : tp.prev, rightLabel = rtl ? tp.prev : tp.next;
  return `<div class="lb" data-lb hidden data-single="${multi ? '0' : '1'}" role="dialog" aria-modal="true" aria-label="${esc(tp.lbLabel)}">
<div class="lb-bar"><span class="lb-count" data-lb-count aria-live="polite"></span>
<div class="lb-tools"><button type="button" class="lb-btn" data-lb-out aria-label="${esc(tp.lbZoomOut)}">${I.minus}</button><button type="button" class="lb-btn" data-lb-in aria-label="${esc(tp.lbZoomIn)}">${I.plus}</button><button type="button" class="lb-btn" data-lb-reset aria-label="${esc(tp.lbReset)}">${I.reset}</button><button type="button" class="lb-btn lb-x" data-lb-close aria-label="${esc(tp.lbClose)}">${I.x}</button></div></div>
<div class="lb-stage" data-lb-stage><img data-lb-img alt="" decoding="async"></div>
<button type="button" class="lb-nav prev" data-lb-prev aria-label="${esc(leftLabel)}">${I.left}</button><button type="button" class="lb-nav next" data-lb-next aria-label="${esc(rightLabel)}">${I.right}</button>
<p class="lb-hint">${esc(tp.lbHint)}</p></div>`;
}

// The Interactive Exploded View. It only renders when the product data carries an enabled block with
// an image whose rights are cleared: the shop's own photo or a licensed drawing. With no image there
// is nothing honest to show, so the section is left out entirely instead of shipping a placeholder.
// The explore section: the product's own spec table made pressable. A spec shows its value in a card,
// and where a gallery photo genuinely shows that part the card offers the photo. Hotspots are only
// placed on photos where the part is actually visible; nothing is drawn or moved to fake a view.
function exploreSection(ctx, p) {
  const ex = p.explore, tp = ctx.t.product;
  if (!ex || !ex.enabled || !Array.isArray(ex.items) || !ex.items.length) return '';
  const items = ex.items.filter(it => p.specs && p.specs[it.spec]);
  if (!items.length) return '';
  const buttons = items.map((it, n) => {
    const sp = p.specs[it.spec];
    return `<button type="button" class="xp-spec" data-xp="${n}" aria-pressed="false">${esc(ctx.pick(sp.k))}</button>`;
  }).join('');
  const details = items.map((it, n) => {
    const sp = p.specs[it.spec];
    const hasImg = it.img != null && p.images[it.img];
    const hot = it.hotspot && hasImg ? ` data-xp-hot="1" data-xp-hot-img="${it.img}" data-xp-hot-x="${it.hotspot.x}" data-xp-hot-y="${it.hotspot.y}"` : '';
    return `<template data-xp-detail="${n}"${hot}><h3>${esc(ctx.pick(sp.k))}</h3><p class="xp-val">${esc(ctx.pick(sp.v))}</p>${hasImg ? `<button type="button" class="btn btn-more xp-photo" data-xp-img="${it.img}">${esc(tp.xpSeePhoto)}</button>` : ''}</template>`;
  }).join('');
  return `<section class="sec2" id="explore"><h2>${tp.xpH}</h2><p class="xp-lead">${tp.xpLead}</p>
<div class="xp" data-explore><div class="xp-specs">${buttons}</div><div class="xp-card" data-xp-card hidden aria-live="polite"></div></div>
${details}<p class="xp-foot">${esc(tp.xpFoot)}</p></section>`;
}

function explodedSection(ctx, p) {
  const ex = p.exploded, tp = ctx.t.product;
  if (!ex || !ex.enabled || !ex.image || !Array.isArray(ex.parts) || !ex.parts.length) return '';
  const vb = ex.viewBox || [0, 0, 772, 1200];
  // A part's value comes from the product's own spec table when it has one, so the same number is
  // never written twice in two places.
  const partValue = part => (part.spec != null && p.specs && p.specs[part.spec] ? ctx.pick(p.specs[part.spec].v) : ctx.pick(part.value));
  const parts = ex.parts.map(part => `<button type="button" class="ex-part" data-ex-part="${esc(part.id)}" aria-pressed="false" data-x="${part.x}" data-y="${part.y}" data-rx="${part.rx}" data-ry="${part.ry}"><b>${esc(ctx.pick(part.title))}</b><span>${esc(partValue(part))}</span></button>`).join('');
  const details = ex.parts.map(part => `<template data-ex-detail="${esc(part.id)}"><span class="ex-num">${esc(tp.exPart)} ${part.num}</span><h3>${esc(ctx.pick(part.title))} • ${esc(partValue(part))}</h3><p>${esc(ctx.pick(part.detail))}</p></template>`).join('');
  return `<section class="sec2" id="exploded"><h2>${tp.exH}</h2><p class="ex-lead">${tp.exLead}</p>
<div class="ex" data-exploded data-viewbox="${vb.join(' ')}" data-src="${esc(ctx.asset(ex.image))}">
<div class="ex-visual"><div class="ex-bar"><button type="button" class="btn btn-more ex-open" data-ex-open>${tp.exOpen}</button><button type="button" class="ex-reset" data-ex-reset hidden>${tp.exReset}</button></div>
<svg class="ex-svg" data-ex-svg viewBox="${vb.join(' ')}" role="img" aria-label="${esc(ctx.pick(p.name))} ${esc(tp.exH)}" hidden><image data-ex-img href="" width="${vb[2]}" height="${vb[3]}"/><ellipse data-ex-hl cx="0" cy="0" rx="0" ry="0" opacity="0"/></svg></div>
<div class="ex-side"><div class="ex-parts" data-ex-parts hidden role="group" aria-label="${esc(tp.exH)}">${parts}</div>
<div class="ex-detail" data-ex-detail aria-live="polite" hidden><span class="ex-num">${esc(tp.exChoose)}</span><h3>${esc(tp.exPick)}</h3><p>${esc(tp.exPickHint)}</p></div>
<template data-ex-reset-detail><span class="ex-num">${esc(tp.exFull)}</span><h3>${esc(tp.exPick)}</h3><p>${esc(tp.exFullHint)}</p></template>
${details}<span class="ex-note">${esc(tp.exNote)}</span></div>
</div></section>`;
}

function productPage(ctx, p) {
  const { t } = ctx, tp = t.product;
  const v = p.versions[0];
  const useProbookPicker = p.slug === 'hp-probook-650-g2' && p.cpu === 'Intel Core i5-6300U' && p.versions.length === 2 &&
    p.versions.some(v => v.ram === 16 && v.gpu === 'none') && p.versions.some(v => v.ram === 8 && v.gpu === 'amd2');
  const title = ctx.pick(p.title);
  const galleryImgs = p.images;
  // Version buttons that own a gallery photo: picking a version jumps the gallery to it.
  const gallerySync = p.versions.length > 1 && p.versions.every(v => v.img && galleryImgs.some(img => img.src === v.img.src));
  const faqs = p.faq.map((f, i) => `<details class="faq"${i === 0 ? ' open' : ''}><summary>${esc(fillPrice(ctx, ctx.pick(f.q), p))}${I.chev.replace('<svg', '<svg')}</summary><div class="a">${esc(fillPrice(ctx, ctx.pick(f.a), p))}</div></details>`).join('');
  const long = ctx.pick(p.long).map(b => `${b.h ? `<h3>${esc(b.h)}</h3>` : ''}${b.items ? pointList(b.items) : `<p>${esc(fillPrice(ctx, b.p, p))}</p>`}`).join('');
  const others = ctx.products.filter(x => x.id !== p.id && x.category === p.category).slice(0, 3);
  const soonCard = `<div class="soon-card"><span class="p-cat">${t.soon}</span><h3>${tp.similarSoon}</h3></div>`;
  // No real sibling to show means no section at all: a row of "coming soon" placeholders under a
  // product the shop actually sells reads as filler.
  const similar = others.length ? `<div class="pgrid">${others.map((o, i) => productCard(ctx, o, i)).join('')}</div>` : '';
  const msg = ctx.pick(v.msg);
  const soldOut = p.outOfStock === true;
  const availableLabel = ctx.lang === 'ar' ? 'شوف اللابتوبات المتوفرة' : 'Browse available laptops';
  const body = `<div class="container">
<nav class="p-nav" aria-label="${tp.navLabel}"><div class="p-nav-in">${[
      `<a href="#specs">${tp.specsH}</a>`,
      p.condition === 'new' ? '' : `<a href="#cond">${tp.navCond}</a>`,
      faqs ? `<a href="#faq">${tp.faqH}</a>` : '',
      long ? `<a href="#long">${tp.details}</a>` : '',
      similar ? `<a href="#similar">${tp.similarH}</a>` : ''
    ].filter(Boolean).join('')}</div></nav>
<nav class="crumb2" aria-label="breadcrumb"><a href="${ctx.url('/')}">${tp.home}</a> ${ctx.lang === 'ar' ? '←' : '→'} <a href="${ctx.url('/products')}">${tp.products}</a> ${ctx.lang === 'ar' ? '←' : '→'} <a href="${ctx.catLink(p.category)}">${t.cats[p.category]}</a> ${ctx.lang === 'ar' ? '←' : '→'} <b>${esc(p.breadcrumb ? ctx.pick(p.breadcrumb) : p.name)}</b></nav>
<div class="pp" data-product="${esc(p.id)}"${gallerySync ? ' data-gallery-sync' : ''}>
<div class="gal" data-gallery>
<div class="gal-main"><div class="g-badges">${badges(ctx, p)}</div>
${galleryImgs.length > 1 ? `<button type="button" class="g-arrow prev" data-dir="l" aria-label="${ctx.lang === 'ar' ? tp.next : tp.prev}">${I.left}</button><button type="button" class="g-arrow next" data-dir="r" aria-label="${ctx.lang === 'ar' ? tp.prev : tp.next}">${I.right}</button><span class="g-count" data-count aria-live="polite">1 / ${galleryImgs.length}</span>` : ''}
${galleryImgs.length ? `<img data-main src="${ctx.asset(galleryImgs[0].src)}" srcset="${imgSet(ctx, galleryImgs[0])}" sizes="(min-width:1024px) 540px, 92vw" width="1200" height="900" alt="${esc(ctx.pick(galleryImgs[0].alt))}" fetchpriority="high" decoding="async"><button type="button" class="g-zoom" data-zoom aria-label="${esc(tp.zoomOpen)}">${I.zoom}</button>` : `<div class="gal-ph">${CAT_ICON[p.category] || ''}</div>`}</div>

${(() => {
    // A photo that belongs to a version (a colour, a model) says so, so the gallery and the version
    // picker can never disagree about which one is showing.
    const owner = im2 => im2.var || ((p.versions || []).find(x => x.img && x.img.src === im2.src) || {}).id || '';
    const thumb = (im, i) => `<button type="button" class="thumb" data-thumb="${i}"${owner(im) ? ` data-var="${esc(owner(im))}"` : ''} data-kind="${esc(im.kind || 'unit')}" data-src="${ctx.asset(im.src)}" data-srcset="${imgSet(ctx, im)}" data-alt="${esc(ctx.pick(im.alt))}" aria-label="${tp.viewPhoto} ${i + 1}" aria-current="${i === 0}"><img src="${ctx.asset(im.thumb)}" width="168" height="126" alt="" loading="lazy"></button>`;
    const unit = galleryImgs.map((im, i) => [im, i]).filter(([im]) => im.kind === 'unit');
    const illo = galleryImgs.map((im, i) => [im, i]).filter(([im]) => im.kind === 'illustration');
    // The shop's own photos of the unit and the manufacturer's illustrations never share a row, so a
    // visitor can see at a glance which pictures are of the machine they would actually buy.
    const groups = [];
    if (unit.length) groups.push(`<div class="tgroup"><span class="tgroup-h">${esc(tp.grpUnit)}</span><div class="thumbs">${unit.map(([im, i]) => thumb(im, i)).join('')}</div></div>`);
    if (illo.length) groups.push(`<div class="tgroup"><span class="tgroup-h">${esc(tp.grpIllo)}</span><div class="thumbs">${illo.map(([im, i]) => thumb(im, i)).join('')}</div></div>`);
    return `<div class="thumbs-wrap"${galleryImgs.length ? '' : ' hidden'}>${groups.join('')}</div>`;
  })()}
</div>
${galleryImgs.length ? lightbox(ctx, galleryImgs.length > 1) : ''}
<div class="pt">
<div class="p-head"><span class="p-cat">${esc(ctx.catLabel(p.category))} • <span data-brand-slot>${esc(p.brand)}</span></span><button class="fav" type="button" data-fav="${esc(p.id)}" aria-pressed="false" aria-label="${esc(t.fav.add)}" title="${esc(t.fav.add)}" data-l-add="${esc(t.fav.add)}" data-l-remove="${esc(t.fav.remove)}">${I.heart}</button></div>
<h1>${esc(p.h1 ? ctx.pick(p.h1) : p.name)}</h1>
<p class="p-sub">${esc(fillPrice(ctx, ctx.pick(p.short), p))}</p>
<div class="specs" data-specs>${chipsFor(ctx, p, v).map(c => `<span class="spec">${esc(c)}</span>`).join('')}</div>
${useProbookPicker ? probookPicker(ctx, p) + '<div data-probook-fallback>' : ''}${p.versions.length > 1 ? `<div class="fg-h">${p.optLabel ? ctx.pick(p.optLabel) : tp.chooseVersion}</div>` : ''}
${versionButtons(ctx, p)}${useProbookPicker ? '</div>' : ''}
<div class="price-row${p.price ? ' has' : ''}${priceOf(ctx, p).multi ? ' long' : ''}"><b>${priceOf(ctx, p).main}</b><span>${priceOf(ctx, p).hint}</span></div>
${pointsHtml(ctx, p)}
<div class="p-foot buy">${soldOut ? `<a class="btn btn-red big" href="${ctx.catLink(p.category)}">${availableLabel}</a>` : `<a class="btn btn-wa big js-wa" href="${esc(ctx.waSales(msg))}" rel="noopener" data-track="${esc(p.id)}" data-wa-link>${I.wa}<span>${p.price ? tp.order : tp.ask}</span></a>`}</div>
</div></div>
<section class="sec2" id="specs"><h2>${tp.specsH}</h2>${specTables(ctx, p, tp, p.specs && p.specs.some(r => /^(الحالة|Condition)$/i.test(ctx.pick(r.k).trim())) ? '' : `<div><span>${tp.rCond}</span><b>${p.condition === 'new' ? tp.condNew : tp.condUsed}</b></div>`)}</section>
${exploreSection(ctx, p)}
${explodedSection(ctx, p)}
${p.condition === 'new' ? '' : `<section class="sec2" id="cond"><h2>${tp.condH}</h2><div class="cond-box"><b>${tp.condUsed}</b><span>${tp.checked}</span><p>${tp.condP}</p></div></section>`}
${faqs ? `<section class="sec2" id="faq"><h2>${tp.faqH}</h2><div class="gap">${faqs}</div></section>` : ''}
${long ? `<section class="sec2" id="long"><details class="fold"><summary>${tp.longH}${I.chev}</summary><div class="long">${long}</div></details></section>` : ''}
${similar ? `<section class="sec2" id="similar"><h2>${tp.similarH}</h2><div class="gap">${similar}</div></section>` : ''}
${readBlock(ctx, p)}</div>
<div class="stickybar">${soldOut ? `<a class="btn btn-red" href="${ctx.catLink(p.category)}">${availableLabel}</a>` : `<a class="btn btn-wa js-wa" href="${esc(ctx.waSales(msg))}" rel="noopener" data-track="${esc(p.id)}" data-wa-link data-label="${esc(p.price ? tp.order : tp.ask)}">${I.wa}<span>${p.price ? tp.order : tp.ask}</span></a>`}</div>`;
  const seo = (p.seo && p.seo[ctx.lang]) || {};
  const productLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.name, brand: { '@type': 'Brand', name: p.brand },
    description: fillPrice(ctx, ctx.pick(p.short), p), category: t.cats[p.category],
    itemCondition: p.condition === 'new' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition', sku: p.id
  };
  // A product with no photo yet (the E243d monitor) must not publish an empty image list.
  if (p.images.length) productLd.image = p.images.map(i => (ctx.siteUrl || '') + i.src);
  if (ctx.siteUrl) productLd.url = ctx.siteUrl + ctx.langPath('/product/' + p.slug);
  // A product that really ships in more than one version (a colour, a RAM size) is a ProductGroup:
  // Google reads the variants from hasVariant instead of seeing one product pretending to be
  // several. Each variant repeats only what the page shows: its own name, colour or model, brand,
  // photo and price. No review, no rating, no GTIN, because the shop has none of those.
  if (p.versions.length > 1) {
    const kind = p.variantKind || 'model';
    productLd['@type'] = 'ProductGroup';
    productLd.productGroupID = p.id;
    productLd.variesBy = kind === 'color' ? ['https://schema.org/color'] : ['https://schema.org/model'];
    delete productLd.sku;
    productLd.hasVariant = p.versions.map(v => {
      const one = {
        '@type': 'Product',
        name: `${p.name} — ${ctx.pick(v.label)}`,
        brand: { '@type': 'Brand', name: p.brand },
        sku: p.id + '-' + v.id
      };
      if (kind === 'color') one.color = ctx.pick(v.label); else one.model = ctx.pick(v.label);
      if (v.img) one.image = [(ctx.siteUrl || '') + v.img.src];
      if (ctx.siteUrl) one.url = ctx.siteUrl + ctx.langPath('/product/' + p.slug) + '?variant=' + v.id;
      const vPrice = Number(v.price) > 0 ? Number(v.price) : (Number(p.price) || 0);
      if (vPrice && !soldOut) one.offers = {
        '@type': 'Offer', price: vPrice, priceCurrency: 'EGP',
        availability: 'https://schema.org/InStock',
        itemCondition: p.condition === 'new' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition',
        url: one.url
      };
      return one;
    });
  }
  // Priced items only. An Offer with no price is invalid schema, and a product without a price says
  // "ask on WhatsApp" on the page, so it must not claim a price here either.
  if (p.price && !soldOut) {
    const vp = (p.versions || []).map(v => v.price).filter(n => Number.isFinite(n) && n > 0);
    const lo = vp.length ? Math.min.apply(null, vp) : Number(p.price);
    const hi = vp.length ? Math.max.apply(null, vp) : Number(p.price);
    productLd.offers = hi > lo
      ? { '@type': 'AggregateOffer', lowPrice: lo, highPrice: hi, offerCount: vp.length || 1, priceCurrency: 'EGP', availability: 'https://schema.org/InStock' }
      : {
        '@type': 'Offer',
        price: Number(p.price),
        priceCurrency: 'EGP',
        availability: 'https://schema.org/InStock',
        itemCondition: p.condition === 'new' ? 'https://schema.org/NewCondition' : 'https://schema.org/UsedCondition'
      };
    if (ctx.siteUrl) {
      productLd.offers.url = ctx.siteUrl + ctx.langPath('/product/' + p.slug);
      productLd.offers.seller = { '@id': ctx.siteUrl + '/#store' };
    }
  }
  const ld = [orgLd(ctx), siteLd(ctx), productLd,
    crumbsLd(ctx, [{ name: tp.home, path: '/' }, { name: tp.products, path: '/products' }, { name: t.cats[p.category], path: '/' + p.category }, { name: p.name, path: '/product/' + p.slug }]),
    ...(p.faq.length ? [faqLd(ctx, p.faq, p)] : [])];
  return layout(ctx, { title: fillPrice(ctx, seo.title, p) || `${ctx.pick(p.title)} | ${ctx.pick(ctx.site.name)}`, desc: fillPrice(ctx, seo.desc, p) || clip(fillPrice(ctx, ctx.pick(p.short), p), 158), ogType: 'product', path: '/product/' + p.slug, cur: 'products', script: '/js/product.js', explore: !!(p.explore && p.explore.enabled), probookPicker: useProbookPicker, cougarGallery: gallerySync, exploded: !!(p.exploded && p.exploded.enabled && p.exploded.image), image: p.images.length ? p.images[0].src : undefined, ld }, body);
}

// ----- lightweight maintenance request form -----
// It writes a ready message and hands it to the visitor's own WhatsApp or mail app. No database, no
// storage, no upload field and no sending service: the site cannot know whether the message left, so
// nothing here says it did. The reference is made in the browser after validation and only ever names
// the conversation between the customer and the shop. The date/name reference is customer-facing;
// a separate internal ID disambiguates same-name requests.
function maintForm(ctx) {
  const m = ctx.maint(), f = m.form, svc = ctx.phone('service'), mail = (ctx.site.email || '').trim();
  const typeIds = ['laptop', 'desktop', 'monitor', 'other'], chanIds = ['wa', 'phone', 'email'];
  const opts = (ids, labels, ph) => `<option value="">${esc(ph)}</option>` +
    ids.map((id, i) => `<option value="${id}">${esc(labels[i])}</option>`).join('');
  const err = id => `<em class="mf-err" id="${id}" hidden></em>`;
  const box = (id, label, control, described) => `<label class="mf-f" for="${id}"><span class="mf-l">${esc(label)}</span>${control}${described ? err(described) : ''}</label>`;
  const data = {
    first: f.msgFirst, 'ref-placeholder': f.refPlaceholder, 'l-customer': f.customer, 'l-internal': f.internalId, 'err-name': f.errName, 'l-type': f.msgType, 'l-device': f.msgDevice, 'l-fault': f.msgFault, 'l-contact': f.msgContact,
    attach: f.msgAttach, none: f.none, subject: f.subject,
    'err-req': f.errReq, 'err-short': f.errShort, 'err-phone': f.errPhone, 'err-mail': f.errMail, done: f.done,
    wa: ctx.wa(svc.wa), mail: 'mailto:' + mail
  };
  const attrs = Object.keys(data).map(k => ` data-${k}="${esc(data[k])}"`).join('');
  const body = `<section class="sec2" id="send">
<div class="sec-head"><h2>${esc(f.h2)}</h2></div>
<p class="mf-lead">${esc(f.lead)}</p>
<p class="mf-ref"><span>${esc(f.refLabel)}</span> <b data-mf-ref dir="auto">${esc(f.refPlaceholder)}</b></p>
<form class="mf" data-mf novalidate${attrs}>
${box('mf-customer', f.customer, `<input id="mf-customer" name="mf-customer" type="text" autocomplete="name" maxlength="80" dir="auto" required aria-describedby="mf-customer-e" placeholder="${esc(f.customerPh)}">`, 'mf-customer-e')}
${box('mf-type', f.type, `<select id="mf-type" name="mf-type" required aria-describedby="mf-type-e">${opts(typeIds, f.types, f.typePh)}</select>`, 'mf-type-e')}
<div class="mf-grid">
${box('mf-brand', f.brand, `<input id="mf-brand" name="mf-brand" type="text" autocomplete="organization" placeholder="${esc(f.brandPh)}">`)}
${box('mf-model', f.model, `<input id="mf-model" name="mf-model" type="text" autocomplete="off" placeholder="${esc(f.modelPh)}">`)}
</div>
${box('mf-fault', f.fault, `<textarea id="mf-fault" name="mf-fault" rows="4" required aria-describedby="mf-fault-e" placeholder="${esc(f.faultPh)}"></textarea>`, 'mf-fault-e')}
${box('mf-channel', f.channel, `<select id="mf-channel" name="mf-channel" required aria-describedby="mf-channel-e">${opts(chanIds, f.channels, f.channelPh)}</select>`, 'mf-channel-e')}
${box('mf-contact', f.contact, `<input id="mf-contact" name="mf-contact" type="text" required aria-describedby="mf-contact-e" placeholder="${esc(f.contactPh)}">`, 'mf-contact-e')}
<p class="mf-photos">${esc(f.photos)}</p>
<div class="mf-actions">
<a class="btn btn-wa mf-btn" href="${esc(ctx.wa(svc.wa))}" target="_blank" rel="noopener" data-mf-wa>${I.wa}<span>${esc(f.wa)}<small class="mf-num ltr">${esc(svc.display)}</small></span></a>
<a class="btn btn-more mf-btn" href="mailto:${esc(mail)}" data-mf-mail>${I.mail}<span>${esc(f.mail)}<small class="mf-num ltr">${esc(mail)}</small></span></a>
</div>
<p class="mf-fallback">${esc(f.mailFallback)}</p>
<p class="mf-honest">${esc(f.honest)}</p>
<div class="mf-sent"><span>${esc(f.askSent)}</span><button type="button" class="btn btn-more mf-sent-btn" data-mf-sent disabled>${esc(f.sent)}</button></div>
<p class="mf-done" data-mf-done role="status" aria-live="polite" hidden></p>
</form>
</section>`;
  return body;
}

function maintenance(ctx) {
  const { t } = ctx, m = ctx.maint();
  const svc = [[I.laptop, m.s1, m.s1s], [I.desktop, m.s2, m.s2s], [I.reset, m.s3, m.s3s], [I.bolt, m.s4, m.s4s]]
    .map(([ic, a, b]) => `<div class="svc"><span class="ic">${ic}</span><div><b>${esc(a)}</b><span>${esc(b)}</span></div></div>`).join('');
  const steps = [[m.st1, m.st1s], [m.st2, m.st2s], [m.st3, m.st3s], [m.st4, m.st4s]]
    .map(([a, b], i) => `<div class="step"><span class="n"><span class="ltr">${i + 1}</span></span><div><b>${esc(a)}</b><span>${esc(b)}</span></div></div>`).join('');
  const faqs = m.faq.map((f, i) => `<details class="faq"${i === 0 ? ' open' : ''}><summary>${esc(f[0])}${I.chev}</summary><div class="a">${esc(f[1])}</div></details>`).join('');
  const body = `${innerHero(ctx, 'maintenance', t.nav.maintenance, m.h1a, m.h1b, m.p)}
<div class="container">
<section class="sec2"><div class="sec-head"><h2>${esc(m.fixH)}</h2></div><div class="svc-list">${svc}</div></section>
<section class="sec2"><div class="sec-head"><h2>${esc(m.startH)}</h2></div><div class="steps">${steps}</div></section>
${maintForm(ctx)}
<section class="sec2"><div class="sec-head"><h2>${esc(m.faqH)}</h2></div>${faqs}</section>
<section class="redcta"><h3>${esc(m.ctaH)}</h3><p>${esc(m.ctaP)}</p><a class="btn btn-main js-wa" href="${esc(ctx.waService(m.msg))}" rel="noopener" data-track="maintenance">${I.wa}${esc(m.ctaBtn)}</a></section>
</div>`;
  const ld = [orgLd(ctx), { '@context': 'https://schema.org', '@type': 'Service', name: m.h1a + ' ' + m.h1b, provider: { '@type': 'Organization', name: ctx.pick(ctx.site.name) } },
    // The page shows these questions and answers, so the same three go into FAQPage. Tags are stripped
    // because the schema wants plain text.
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: m.faq.map(f => ({ '@type': 'Question', name: String(f[0]).replace(/<[^>]*>/g, ''), acceptedAnswer: { '@type': 'Answer', text: String(f[1]).replace(/<[^>]*>/g, '') } })) }];
  return layout(ctx, { title: m.title, desc: m.desc, path: '/maintenance', cur: 'maintenance', ld, script: '/js/maint-form.js' }, body);
}

function contact(ctx) {
  const { t, site } = ctx, c = t.contact;
  const card = (cls, icon, title, sub, href) => href
    ? `<a class="c-card js-wa" href="${esc(href)}" rel="noopener" data-track="contact"><span class="ic ${cls}">${icon}</span><div><b>${esc(title)}</b><span class="ltr">${esc(sub)}</span></div></a>`
    : `<div class="c-card off"><span class="ic ${cls}">${icon}</span><div><b>${esc(title)}</b><span>${esc(sub)}</span></div></div>`;
  // The owner's own Google Maps embed for the shop, above the address card. Lazy so it never delays
  // the first paint of the page; the address card below still opens the Maps app in one tap.
  // The map is a third-party embed, so it is not loaded until it is asked for: the page paints
  // without Google's scripts, and one tap swaps the placeholder for the real map.
  const map = `<div class="map-wrap" data-map-src="${esc(MAP_EMBED)}" data-map-title="${esc(c.mapTitle)}"><button type="button" class="map-open" data-map-open aria-label="${esc(c.mapOpen)}">${I.pin}<span>${esc(c.mapOpen)}</span></button></div>`;
  const body = `${innerHero(ctx, 'contact', t.nav.contact, c.h1a, c.h1b, c.p)}
<div class="container">${map}<div class="contact-list">
${site.address ? `<a class="c-card" href="${esc(mapsHref(site))}" target="_blank" rel="noopener"><span class="ic pin">${I.pin}</span><div><b>${c.address}</b><span>${esc(addrFull(ctx))}</span></div></a>` : ''}
${site.hours ? `<div class="c-card off"><span class="ic pin">${I.clock}</span><div><b>${c.hours}</b><span>${esc(ctx.pick(site.hours.line))}</span></div></div>` : ''}
${card('wa', I.wa, c.sales, ctx.phone('sales').display, ctx.waSales(c.salesMsg))}
${card('wa', I.wa, c.service, ctx.phone('service').display, ctx.waService(c.serviceMsg))}
<a class="c-card" href="mailto:${esc(site.email)}"><span class="ic mail">${I.mail}</span><div><b>${c.mail}</b><span class="ltr">${esc(site.email)}</span></div></a>
${safeHttps(site.facebook) ? `<a class="c-card" href="${esc(safeHttps(site.facebook))}" rel="noopener"><span class="ic fb">${I.fb}</span><div><b>${c.fb}</b><span class="ltr">Facebook</span></div></a>` : ''}
</div>
<div class="fb-cta">${feedbackButton(ctx, 'btn btn-more fb-open')}</div>
</div>`;
  return layout(ctx, { title: c.title, desc: c.desc, path: '/contact', cur: 'contact', ld: [orgLd(ctx)] }, body);
}

function notFound(ctx) {
  const n = ctx.t.nf;
  const body = `<div class="container notfound"><h1><span class="ltr">404</span></h1><h2>${n.h}</h2><p>${n.p}</p><p><a class="btn btn-red" href="${ctx.url('/')}">${n.back}</a></p></div>`;
  return layout(ctx, { title: n.title, desc: n.p, path: '/', cur: '', noindex: true, noCanon: true }, body);
}

// Trims a sentence to a length search results show, on a word boundary.
function clip(s, n = 158) {
  const str = String(s || '').trim();
  if (str.length <= n) return str;
  const cut = str.slice(0, n);
  const i = Math.max(cut.lastIndexOf(' '), cut.lastIndexOf('،'), cut.lastIndexOf('.'));
  return (i > 40 ? cut.slice(0, i) : cut).replace(/[\s،.]+$/, '') + '…';
}

// The shop's address as one line in the page's language, from data/site.json.
function addrFull(ctx) {
  const a = ctx.site.address;
  if (!a) return '';
  return [ctx.pick(a.street), ctx.pick(a.city), ctx.pick(a.country)].filter(Boolean).join(ctx.lang === 'ar' ? '، ' : ', ');
}
// The shop's own Google Maps listing, the short link Omar sent, so the pin opens on the real place
// and not on a text search. The coordinates are the ones his listing carries.
const MAPS_URL = 'https://maps.app.goo.gl/is7NWeWUYz8wLX9A7';
const MAPS_GEO = { lat: 31.2283733, lng: 29.9789405 };
const MAPS_NAME = 'Elsaleh For Computer Services';
function mapsHref() { return MAPS_URL; }

function orgLd(ctx) {
  const s = ctx.site, url = ctx.siteUrl;
  // The name is the one on his Google listing, so the two records describe the same place; the
  // Arabic shop name stays as the alternate name.
  const ld = {
    '@context': 'https://schema.org', '@type': 'ComputerStore', name: MAPS_NAME,
    alternateName: s.name.ar,
    description: ctx.t.storeDesc,
    telephone: '+' + s.phones[0].wa, email: s.email,
    areaServed: { '@type': 'City', name: ctx.t.city },
    contactPoint: s.phones.map(p => ({ '@type': 'ContactPoint', telephone: '+' + p.wa, contactType: p.id === 'sales' ? 'sales' : 'customer support', availableLanguage: ['ar', 'en'] }))
  };
  if (s.hours) {
    // Confirmed by the owner: every day 14:00 to midnight, no day off. 23:59 is the standard way to
    // write "closes at midnight" in openingHoursSpecification.
    ld.openingHoursSpecification = [{
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: s.hours.opens, closes: s.hours.closes
    }];
  }
  if (s.address) {
    ld.address = {
      '@type': 'PostalAddress',
      streetAddress: ctx.pick(s.address.street),
      addressLocality: ctx.pick(s.address.city),
      addressCountry: s.address.countryCode || 'EG'
    };
    ld.hasMap = mapsHref(s);
    ld.geo = { '@type': 'GeoCoordinates', latitude: MAPS_GEO.lat, longitude: MAPS_GEO.lng };
  }
  if (url) {
    ld['@id'] = url + '/#store';
    ld.url = url + '/';
    ld.image = url + '/img/logo-horizontal.webp';
    ld.logo = url + '/img/logo-horizontal.webp';
  }
  return ld;
}

function siteLd(ctx) {
  const url = ctx.siteUrl;
  const ld = { '@context': 'https://schema.org', '@type': 'WebSite', name: ctx.pick(ctx.site.name), inLanguage: ['ar', 'en'] };
  if (url) { ld['@id'] = url + '/#website'; ld.url = url + '/'; ld.publisher = { '@id': url + '/#store' }; }
  return ld;
}

function crumbsLd(ctx, items) {
  return {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem', position: i + 1, name: it.name,
      item: ctx.siteUrl ? ctx.siteUrl + ctx.langPath(it.path) : undefined
    }))
  };
}

function faqLd(ctx, faq, p) {
  return {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    // The visible answer and the schema answer are the same sentence, price included, so the markup
    // can never quote a number the page does not show.
    mainEntity: faq.map(f => ({
      '@type': 'Question', name: fillPrice(ctx, ctx.pick(f.q), p),
      acceptedAnswer: { '@type': 'Answer', text: fillPrice(ctx, ctx.pick(f.a), p) }
    }))
  };
}

module.exports = { makeCtx, basePath, home, listing, category, accessories, productPage, maintenance, contact, articlesIndex, article, notFound, esc, PRE_FILTER };
