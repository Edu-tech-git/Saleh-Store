'use strict';
// Tiny JSON-file data store (products, site settings, WhatsApp click counters).
const fs = require('fs');
const path = require('path');
const DATA = process.env.DATA_DIR || path.join(__dirname, '..', 'data');

function readJSON(name, fallback) {
  try { return JSON.parse(fs.readFileSync(path.join(DATA, name), 'utf8')); } catch (e) { return fallback; }
}
function writeJSON(name, obj) {
  const f = path.join(DATA, name), tmp = f + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2));
  fs.renameSync(tmp, f);
}
const GPUS = ['none', 'amd2', 'nvidia2', 'nvidia4'];
const str = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max;
const bi = (o, max) => o && typeof o === 'object' && str(o.ar, max) && str(o.en, max);

function validateProduct(p, site) {
  const e = [];
  if (!p || typeof p !== 'object') return ['product must be an object'];
  if (!/^[a-z0-9][a-z0-9-]{1,60}$/.test(p.id || '')) e.push('id: lowercase letters, numbers and dashes');
  if (!/^[a-z0-9][a-z0-9-]{1,80}$/.test(p.slug || '')) e.push('slug: lowercase letters, numbers and dashes');
  if (!site.categories.includes(p.category)) e.push('category must be one of: ' + site.categories.join(', '));
  if (!str(p.name, 120)) e.push('name is required');
  if (!str(p.brand, 60)) e.push('brand is required');
  if (!str(p.cpuFamily, 60) || !str(p.cpu, 100)) e.push('cpuFamily and cpu are required');
  if (!str(p.storage, 60)) e.push('storage is required');
  if (p.screen != null && p.screen !== '' && !/^\d{1,2}(\.\d)?$/.test(String(p.screen))) e.push('screen must be a number like 15.6');
  if (!bi(p.title, 200)) e.push('title needs ar and en');
  if (!bi(p.short, 1200)) e.push('short needs ar and en');
  if (!p.long || !Array.isArray(p.long.ar) || !Array.isArray(p.long.en)) e.push('long needs ar and en arrays');
  if ((!Array.isArray(p.images) || !p.images.length) && p.published !== false) e.push('at least one image');
  else p.images.forEach((im, i) => {
    if (!im || !/^\/img\/[\w./-]+\.(webp|jpg|jpeg|png)$/i.test(im.src || '') || !/^\/img\/[\w./-]+\.(webp|jpg|jpeg|png)$/i.test(im.thumb || im.src || '')) e.push(`images[${i}] src/thumb must be a /img/... path`);
    if (!im || !bi(im.alt, 200)) e.push(`images[${i}].alt needs ar and en`);
  });
  if (!Array.isArray(p.versions) || !p.versions.length) e.push('at least one version');
  else p.versions.forEach((v, i) => {
    if (!v || !/^[a-z0-9-]{1,20}$/.test(v.id || '')) e.push(`versions[${i}].id invalid`);
    if (!v || !Number.isFinite(v.ram) || v.ram < 0) e.push(`versions[${i}].ram must be a number`);
    if (!v || !GPUS.includes(v.gpu)) e.push(`versions[${i}].gpu must be one of ${GPUS.join(', ')}`);
    if (!v || !bi(v.label, 60) || !bi(v.sub, 80) || !bi(v.msg, 300)) e.push(`versions[${i}] needs label, sub and msg in ar and en`);
  });
  if (!Array.isArray(p.faq)) e.push('faq must be an array');
  return e;
}

module.exports = {
  site: () => readJSON('site.json', {}),
  saveSite: o => writeJSON('site.json', o),
  products: () => readJSON('products.json', []),
  articles: () => readJSON('articles.json', []),
  accessories: () => readJSON('accessories.json', { categories: [] }),
  saveProducts: a => writeJSON('products.json', a),
  clicks: () => readJSON('clicks.json', { total: 0, byProduct: {}, byDay: {} }),
  saveClicks: o => writeJSON('clicks.json', o),
  validateProduct,
  DATA
};
