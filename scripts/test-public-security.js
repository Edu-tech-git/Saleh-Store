'use strict';
const assert=require('assert/strict'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const store=require('../src/store'),routes=require('../src/routes'),render=require('../src/render');
const root=path.resolve(__dirname,'..'),dist=path.resolve(root,process.argv[2]||'dist');
const site=store.site(), products=store.products(), opts={isStatic:true,siteUrl:'https://edu-tech-git.github.io/Saleh-Store',articles:store.articles(),accessories:store.accessories()};
const admin=path.join(dist,'admin');
assert.deepEqual(fs.readdirSync(admin),['index.html']);
const notice=fs.readFileSync(path.join(admin,'index.html'),'utf8');
assert.ok(!/<form|<input|<script|github_pat_/i.test(notice),'no public credential UI');
const expected=crypto.createHash('sha256').update(render.PRE_FILTER).digest('base64');
const paths=routes.allPaths(products,site,opts.articles,opts.accessories);
for(const route of paths){
 const html=fs.readFileSync(path.join(dist,route.replace(/^\//,''),'index.html'),'utf8');
 assert.ok(html.includes('http-equiv="Content-Security-Policy"'),route+' CSP');
 assert.ok(html.includes('sha256-'+expected),route+' hash of permitted inline filter');
 assert.ok(html.includes('form-action &#39;none&#39;'),route+' form fail-closed');
 assert.ok(html.includes('object-src &#39;none&#39;'),route+' object blocked');
 assert.ok(!/<script[^>]+src=["']https?:\/\//i.test(html),route+' no remote script');
}
const marker='<b data-audit-marker>audit text</b>';
for(const lang of ['ar','en']){
 const s=JSON.parse(JSON.stringify(site));
 s.maintenance[lang].h1a=marker;
 s.maintenance[lang].fixH=marker;
 s.categoryLabels={laptops:{ar:marker,en:marker}};
 s.facebook='data:text/plain,audit-marker';
 const prefix=lang==='ar'?'':'/en';
 for(const route of ['/maintenance','/laptops','/products','/contact','/']){
  const html=routes.render(prefix+route,s,products,opts).html;
  assert.ok(!html.includes(marker),route+' plain text rendering');
  assert.ok(!html.includes('href="data:text/plain,audit-marker"'),route+' untrusted URL not rendered');
 }
}
console.log('Public security assertions PASS: '+paths.length+' pages, inert admin, escaping and URL protocol checks');
