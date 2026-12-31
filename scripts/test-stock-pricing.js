'use strict';
const assert = require('assert/strict');
const store = require('../src/store');
const routes = require('../src/routes');
const products = store.products(), site = store.site();
const opts = {isStatic:true,siteUrl:'https://edu-tech-git.github.io/Saleh-Store',articles:store.articles(),accessories:store.accessories()};
const prices = {'dell-latitude-e6440':8500,'dell-precision-5510':18500,'dell-precision-5530':24500,'dell-precision-3540':13500,'hp-zbook-studio-g5':25500,'hp-elitebook-850-g7':17500,'hp-probook-650-g2':10500};
const limited = new Set(['hp-elitebook-850-g7','hp-probook-650-g2']);
const sold = ['hp-elitebook-850-g5','hp-probook-645-g1'];
let checks=0;
const check=(ok,msg)=>{assert.ok(ok,msg);checks++};
const render=(path)=>{const r=routes.render(path,site,products,opts);assert.equal(r.status,200,path);return r.html};
const ld=(s)=>Array.from(s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),m=>JSON.parse(m[1])).flat();
for(const lang of ['','/en']){
 const home=render(lang+'/'), listing=render(lang+'/products/'), laptops=render(lang+'/laptops/');
 const priceLabel=n=>lang?'EGP '+n.toLocaleString('en-US'):n.toLocaleString('en-US')+' ج.م';
 for(const [slug,price] of Object.entries(prices)){
  const p=products.find(p=>p.slug===slug);
  const page=render(lang+'/product/'+slug+'/');
  check(p.price===price,slug+' data');
  const pr=page.match(/<div class="price-row[^"]*">([\s\S]*?)<\/div>/)[1];
  check(pr.includes(priceLabel(price)),slug+' price page '+lang);
  check(limited.has(slug)===pr.includes(lang?'Limited time':'لفترة محدودة'),slug+' promo '+lang);
  const card=laptops.match(new RegExp('<article class="p-card" data-card="'+p.id+'"[\\s\\S]*?<\\/article>'));
  check(card&&card[0].includes(priceLabel(price)),slug+' card '+lang);
  check(limited.has(slug)===card[0].includes(lang?'Limited time':'لفترة محدودة'),slug+' card promotion '+lang);
  check(page.includes('data-wa-link'),slug+' order CTA '+lang);
  const schema=ld(page).find(x=>['Product','ProductGroup'].includes(x['@type']));
  check(schema&&schema.offers&&schema.offers.price===price&&schema.offers.availability.endsWith('/InStock'),slug+' Offer '+lang);
  const faq=ld(page).find(x=>x['@type']==='FAQPage');
  check(faq&&faq.mainEntity[0].acceptedAnswer.text.includes(priceLabel(price)),slug+' FAQ '+lang);
  if(slug==='hp-probook-650-g2'){
   check(schema.hasVariant.length===2&&schema.hasVariant.every(v=>v.offers.price===10500),'both G2 variants '+lang);
  }
 }
 for(const slug of sold){
  const p=products.find(p=>p.slug===slug), page=render(lang+'/product/'+slug+'/');
  check(p.outOfStock===true,slug+' stock data');
  check(page.includes(lang?'Sold out':'نفدت الكمية'),slug+' sold-out page '+lang);
  check(!page.match(/<div class="p-foot buy">[\s\S]*?data-wa-link[\s\S]*?<\/div>/)?.[0].split('</div>')[0].includes('data-wa-link'),slug+' no sell button '+lang);
  check(!ld(page).find(x=>x['@type']==='Product').offers,slug+' no fake Offer '+lang);
  for(const [label,body] of Object.entries({home,listing,laptops})){
   check(!body.includes('data-card="'+p.id+'"'),slug+' hidden '+label+' '+lang);
  }
  check(!home.includes('data-wa-device="'+p.name+'"'),slug+' no hero CTA '+lang);
  check(routes.allPaths(products,site,opts.articles,opts.accessories).includes(lang+'/product/'+slug),slug+' SEO URL retained '+lang);
 }
 check((laptops.match(/data-card="/g)||[]).length===7,'seven active laptops '+lang);
 check(home.includes('data-wa-device="Dell Precision 3540"'),'replacement study device '+lang);
}
console.log(checks+' stock/pricing assertions PASS');
