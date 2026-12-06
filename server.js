'use strict';
// Al-Saleh Computer web server. Node 18+ (no npm packages needed).
//   node server.js            -> http://localhost:3000
// Environment: PORT, SITE_URL (public https URL), ADMIN_USER, ADMIN_PASSWORD (enables /admin)
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const store = require('./src/store');
const routes = require('./src/routes');
const render = require('./src/render');

const PORT = +process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const VERSION = String(Date.now());
// The products page carries one small inline script (pre-paint category filter); allow exactly that
// script in the CSP by hash instead of opening script-src up to inline code.
const PRE_FILTER_HASH = "'sha256-" + crypto.createHash('sha256').update(render.PRE_FILTER).digest('base64') + "'";
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8'
};
const COMPRESSIBLE = /^(text\/|application\/(json|xml|manifest)|image\/svg)/;
const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; media-src 'self'; style-src 'self'; script-src 'self' " + PRE_FILTER_HASH + "; connect-src 'self'; font-src 'self'; frame-src https://www.google.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
};

// ---------- helpers ----------
const pageCache = new Map(); // key -> {html, status, br, gz}
let dataStamp = 0;
function bust() { pageCache.clear(); dataStamp++; }
function compress(buf, ae) {
  if (/\bbr\b/.test(ae)) return { enc: 'br', body: zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 8 } }) };
  if (/\bgzip\b/.test(ae)) return { enc: 'gzip', body: zlib.gzipSync(buf, { level: 9 }) };
  return { enc: '', body: buf };
}
function send(res, status, headers, body) { res.writeHead(status, Object.assign({}, SECURITY, headers)); res.end(body); }
function json(res, status, obj) { send(res, status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, JSON.stringify(obj)); }

function readBody(req, max) {
  return new Promise((ok, no) => {
    const chunks = []; let n = 0;
    req.on('data', c => { n += c.length; if (n > max) { no(Object.assign(new Error('too large'), { code: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => ok(Buffer.concat(chunks)));
    req.on('error', no);
  });
}

// ---------- pages ----------
function servePage(req, res, pathname) {
  const key = pathname;
  let c = pageCache.get(key);
  if (!c) {
    const out = routes.render(pathname, store.site(), store.products(), { v: VERSION, articles: store.articles(), accessories: store.accessories() });
    c = { status: out.status, buf: Buffer.from(out.html), enc: {} };
    pageCache.set(key, c);
  }
  const ae = req.headers['accept-encoding'] || '';
  const kind = /\bbr\b/.test(ae) ? 'br' : /\bgzip\b/.test(ae) ? 'gzip' : '';
  if (!c.enc[kind]) c.enc[kind] = compress(c.buf, kind).body;
  const h = { 'Content-Type': MIME['.html'], 'Cache-Control': c.status === 200 ? 'public, max-age=300' : 'no-store', Vary: 'Accept-Encoding' };
  if (kind) h['Content-Encoding'] = kind;
  send(res, c.status, h, req.method === 'HEAD' ? undefined : c.enc[kind]);
}

// ---------- static ----------
const staticCache = new Map();
function serveStatic(req, res, pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch (e) { return false; }
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC + path.sep) || file.startsWith(path.join(PUBLIC, 'admin'))) return false;
  let st; try { st = fs.statSync(file); } catch (e) { return false; }
  if (!st.isFile()) return false;
  const ext = path.extname(file).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  const immutable = /^\/(fonts|img|video)\//.test(rel);
  const headers = { 'Content-Type': type, 'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'public, max-age=31536000', 'Accept-Ranges': 'bytes', Vary: 'Accept-Encoding' };
  if (ext === '.mp4') {
    const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (m) {
      let s = m[1] === '' ? st.size - +m[2] : +m[1], e = m[1] !== '' && m[2] !== '' ? +m[2] : st.size - 1;
      if (s > e || s >= st.size) { send(res, 416, { 'Content-Range': 'bytes */' + st.size }); return true; }
      headers['Content-Range'] = `bytes ${s}-${e}/${st.size}`; headers['Content-Length'] = e - s + 1;
      res.writeHead(206, Object.assign({}, SECURITY, headers));
      if (req.method === 'HEAD') return res.end(), true;
      fs.createReadStream(file, { start: s, end: e }).pipe(res); return true;
    }
  }
  if (COMPRESSIBLE.test(type)) {
    const ae = req.headers['accept-encoding'] || '';
    const k = file + st.mtimeMs + (/\bbr\b/.test(ae) ? 'br' : /\bgzip\b/.test(ae) ? 'gz' : '');
    let c = staticCache.get(k);
    if (!c) { c = compress(fs.readFileSync(file), ae); staticCache.set(k, c); }
    if (c.enc) headers['Content-Encoding'] = c.enc;
    headers['Content-Length'] = c.body.length;
    send(res, 200, headers, req.method === 'HEAD' ? undefined : c.body); return true;
  }
  headers['Content-Length'] = st.size;
  res.writeHead(200, Object.assign({}, SECURITY, headers));
  if (req.method === 'HEAD') return res.end(), true;
  fs.createReadStream(file).pipe(res); return true;
}

// ---------- WhatsApp click counter ----------
const hits = new Map();
function rateOk(ip) {
  const now = Date.now(), a = (hits.get(ip) || []).filter(t => now - t < 60000);
  a.push(now); hits.set(ip, a); return a.length <= 60;
}
async function track(req, res) {
  if (!rateOk(req.socket.remoteAddress)) return send(res, 429, {}, '');
  let b; try { b = JSON.parse((await readBody(req, 1024)).toString() || '{}'); } catch (e) { return send(res, 400, {}, ''); }
  const clean = s => String(s || '').replace(/[^\w.-]/g, '').slice(0, 40) || 'other';
  const c = store.clicks(), pid = clean(b.product), day = new Date().toISOString().slice(0, 10);
  c.total++; c.byDay[day] = (c.byDay[day] || 0) + 1;
  const e = c.byProduct[pid] || (c.byProduct[pid] = { total: 0, byVersion: {} });
  e.total++; if (b.version) { const v = clean(b.version); e.byVersion[v] = (e.byVersion[v] || 0) + 1; }
  store.saveClicks(c);
  send(res, 204, {}, '');
}

// ---------- admin ----------
function authed(req) {
  const pw = process.env.ADMIN_PASSWORD; if (!pw) return null;
  const user = process.env.ADMIN_USER || 'admin';
  const m = /^Basic (.+)$/.exec(req.headers.authorization || ''); if (!m) return false;
  const [u, ...rest] = Buffer.from(m[1], 'base64').toString().split(':'), p = rest.join(':');
  const eq = (a, b) => { const x = crypto.createHash('sha256').update(a).digest(), y = crypto.createHash('sha256').update(b).digest(); return crypto.timingSafeEqual(x, y); };
  return eq(u, user) && eq(p, pw);
}
const SAFE_IMG = [[Buffer.from([0xff, 0xd8, 0xff]), 'jpg'], [Buffer.from('\x89PNG'), 'png'], [Buffer.from('RIFF'), 'webp']];
async function admin(req, res, url) {
  const a = authed(req);
  if (a === null) return send(res, 503, { 'Content-Type': MIME['.txt'] }, 'Admin is disabled. Start the server with ADMIN_PASSWORD set.');
  if (!a) return send(res, 401, { 'WWW-Authenticate': 'Basic realm="Al-Saleh admin", charset="UTF-8"', 'Content-Type': MIME['.txt'] }, 'Login required');
  const p = url.pathname;
  if (p === '/admin' || p === '/admin/') { return send(res, 200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store' }, fs.readFileSync(path.join(PUBLIC, 'admin', 'index.html'))); }
  if (p === '/admin/admin.js' || p === '/admin/admin.css') {
    return send(res, 200, { 'Content-Type': MIME[path.extname(p)], 'Cache-Control': 'no-store' }, fs.readFileSync(path.join(PUBLIC, p)));
  }
  if (!p.startsWith('/api/admin/')) return send(res, 404, {}, 'Not found');
  if (req.method !== 'GET' && (req.headers['x-requested-with'] !== 'fetch')) return json(res, 403, { error: 'missing header' });
  const site = store.site();
  try {
    if (p === '/api/admin/state' && req.method === 'GET') return json(res, 200, { site, products: store.products(), clicks: store.clicks() });
    if (p === '/api/admin/site' && req.method === 'PUT') {
      const b = JSON.parse((await readBody(req, 20000)).toString());
      const s = Object.assign({}, site);
      if (typeof b.email === 'string' && /^[^@\s]+@[^@\s]+$/.test(b.email)) s.email = b.email;
      if (typeof b.facebook === 'string' && (b.facebook === '' || /^https:\/\/(www\.)?(facebook|fb)\.com\//.test(b.facebook))) s.facebook = b.facebook;
      if (Array.isArray(b.phones) && b.phones.length === 2 && b.phones.every(x => /^\d{11,15}$/.test(x.wa) && typeof x.display === 'string' && x.display.length < 20)) s.phones = b.phones.map((x, i) => ({ id: site.phones[i].id, display: x.display, wa: x.wa }));
      store.saveSite(s); bust(); return json(res, 200, s);
    }
    if (p === '/api/admin/upload' && req.method === 'POST') {
      const buf = await readBody(req, 6 * 1024 * 1024);
      const hit = SAFE_IMG.find(([sig]) => buf.slice(0, sig.length).equals(sig)); if (!hit) return json(res, 400, { error: 'only jpg, png or webp' });
      const name = Date.now() + '-' + crypto.randomBytes(3).toString('hex') + '.' + hit[1];
      fs.mkdirSync(path.join(PUBLIC, 'img', 'uploads'), { recursive: true });
      fs.writeFileSync(path.join(PUBLIC, 'img', 'uploads', name), buf);
      return json(res, 200, { path: '/img/uploads/' + name });
    }
    const m = /^\/api\/admin\/products(?:\/([a-z0-9-]+))?$/.exec(p);
    if (m) {
      const list = store.products();
      if (req.method === 'DELETE' && m[1]) { store.saveProducts(list.filter(x => x.id !== m[1])); bust(); return json(res, 200, { ok: true }); }
      if ((req.method === 'POST' && !m[1]) || (req.method === 'PUT' && m[1])) {
        const b = JSON.parse((await readBody(req, 200000)).toString());
        if (m[1]) b.id = m[1];
        const errs = store.validateProduct(b, site); if (errs.length) return json(res, 422, { errors: errs });
        const i = list.findIndex(x => x.id === b.id);
        if (req.method === 'POST' && i > -1) return json(res, 409, { errors: ['id already exists'] });
        if (list.some(x => x.slug === b.slug && x.id !== b.id)) return json(res, 409, { errors: ['slug already used'] });
        b.published = b.published !== false;
        if (i > -1) list[i] = b; else list.push(b);
        store.saveProducts(list); bust(); return json(res, 200, b);
      }
    }
    return json(res, 404, { error: 'not found' });
  } catch (e) {
    return json(res, e.code === 413 ? 413 : 400, { error: e.code === 413 ? 'too large' : 'bad request' });
  }
}

// ---------- server ----------
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const siteUrl = (process.env.SITE_URL || '').replace(/\/$/, '');
    const base = require('./src/render').basePath(siteUrl);
    let p = url.pathname;
    if (base && (p === base || p.startsWith(base + '/'))) p = p.slice(base.length) || '/';
    if (p === '/healthz') return json(res, 200, { ok: true });
    if (p === '/admin' || p.startsWith('/admin/') || p.startsWith('/api/admin/')) return admin(req, res, url);
    if (p === '/api/track' && req.method === 'POST') return track(req, res);
    if (p === '/api/products' && req.method === 'GET') return json(res, 200, store.products().filter(x => x.published !== false));
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { Allow: 'GET, HEAD' }, '');
    if (p === '/robots.txt') return send(res, 200, { 'Content-Type': MIME['.txt'] }, routes.robots(process.env.SITE_URL || ''));
    if (p === '/sitemap.xml') return send(res, 200, { 'Content-Type': MIME['.xml'] }, routes.sitemap(process.env.SITE_URL || store.site().siteUrl, store.products(), store.site(), store.articles(), store.accessories()));
    if (p === '/manifest.webmanifest') return send(res, 200, { 'Content-Type': MIME['.webmanifest'], 'Cache-Control': 'public, max-age=86400' }, routes.manifest(store.site(), process.env.SITE_URL || ''));
    if (p === '/favicon.ico') { res.writeHead(301, { Location: (base || '') + '/img/icon-32.png' }); return res.end(); }
    if (serveStatic(req, res, p)) return;
    if (/\.[a-z0-9]{2,5}$/i.test(p)) return send(res, 404, { 'Content-Type': MIME['.txt'] }, 'Not found');
    return servePage(req, res, p);
  } catch (e) {
    console.error(e); send(res, 500, { 'Content-Type': MIME['.txt'] }, 'Server error');
  }
});
if (require.main === module) server.listen(PORT, () => console.log(`Al-Saleh site running on http://localhost:${PORT}` + (process.env.ADMIN_PASSWORD ? '  (admin: /admin)' : '  (admin disabled: set ADMIN_PASSWORD)')));
module.exports = server;
