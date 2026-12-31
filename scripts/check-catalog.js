'use strict';
// Data-driven checks: future price updates need no edit to this file.
// Run after build-static with the output directory as the optional argument.
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const root = path.resolve(__dirname, '..');
const out = path.resolve(root, process.argv[2] || 'dist');
const products = JSON.parse(fs.readFileSync(path.join(root,'data/products.json'),'utf8')).filter(p=>p.published!==false);
const active = products.filter(p=>p.outOfStock!==true);
let count=0;
const check=(ok,msg)=>{assert.ok(ok,msg);count++};
const read=(route)=>fs.readFileSync(path.join(out,route,'index.html'),'utf8');
const schema=s=>Array.from(s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),m=>JSON.parse(m[1])).flat();
const cards=s=>Array.from(s.matchAll(/<article class="p-card" data-card="([^"]+)"/g),m=>m[1]);
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const money=(n,lang)=>lang?'EGP '+Number(n).toLocaleString('en-US'):Number(n).toLocaleString('en-US')+' ج.م';
const ids=new Set(), slugs=new Set();
for(const p of products){
 check(!ids.has(p.id)&&!slugs.has(p.slug),p.slug+' duplicate id or slug');ids.add(p.id);slugs.add(p.slug);
 check(p.price==null||(Number.isFinite(p.price)&&p.price>0),p.slug+' invalid price');
 check(!p.limitedOffer||p.price>0,p.slug+' limited offer needs price');
 check(p.versions.every(v=>v.price==null||(Number.isFinite(v.price)&&v.price>0)),p.slug+' invalid variant price');
}
for(const lang of ['','en/']){
 const listing=read(lang+'products'), home=read(lang);
 const listingCards=cards(listing);
 check(listingCards.length===active.length&&new Set(listingCards).size===active.length,lang+' listing count');
 for(const p of products){
  const page=read(lang+'product/'+p.slug);
  const ld=schema(page);
  const product=ld.find(x=>['Product','ProductGroup'].includes(x['@type']));
  check(product&&product.name===p.name,lang+p.slug+' product schema');
  const faq=ld.find(x=>x['@type']==='FAQPage');
  if(p.faq.length){
   check(faq&&faq.mainEntity.length===p.faq.length,lang+p.slug+' FAQ count');
   for(const item of faq.mainEntity)check(page.includes(esc(item.acceptedAnswer.text)),lang+p.slug+' FAQ and visible answer match');
  }
  const sold=p.outOfStock===true;
  const vp=p.versions.map(v=>v.price).filter(n=>n>0);
  const price=p.price||Math.min(...vp);
  const label=page.match(/<div class="price-row[^"]*">([\s\S]*?)<\/div>/)?.[1]||'';
  const buy=page.match(/<div class="p-foot buy">([\s\S]*?)<\/div>/)?.[1]||'';
  const st=page.match(/<div class="stickybar">([\s\S]*?)<\/div>/)?.[1]||'';
  check(listingCards.includes(p.id)===!sold,lang+p.slug+' available listing');
  if(sold){
   check(!cards(home).includes(p.id),lang+p.slug+' sold out in home');
   check(!home.includes('data-wa-device="'+p.name+'"'),lang+p.slug+' sold-out hero');
   check(label.includes(lang?'Sold out':'نفدت الكمية'),lang+p.slug+' sold out label');
   check(!buy.includes('data-wa-link')&&!st.includes('data-wa-link'),lang+p.slug+' sold out buy CTA');
   check(!product.offers&&!(product.hasVariant||[]).some(v=>v.offers),lang+p.slug+' sold out offer');
  }else{
   check(buy.includes('data-wa-link')&&st.includes('data-wa-link'),lang+p.slug+' buy CTA');
   if(Number.isFinite(price)){
    check(label.includes(money(price,lang)),lang+p.slug+' detail price');
    if(p.price&&p.faq.length)check(faq.mainEntity.some(f=>f.acceptedAnswer.text.includes(money(p.price,lang))),lang+p.slug+' price FAQ');
    const card=listing.match(new RegExp('<article class="p-card" data-card="'+p.id+'"[\\s\\S]*?<\\/article>'))?.[0]||'';
    check(card.includes(money(price,lang)),lang+p.slug+' card price');
    check(!p.limitedOffer||label.includes(lang?'Limited time':'لفترة محدودة'),lang+p.slug+' promotion');
    if(p.price){
     const offer=product.offers;
     check(offer&&offer.priceCurrency==='EGP'&&offer.availability.endsWith('/InStock'),lang+p.slug+' offer currency and availability');
     if(offer['@type']==='Offer')check(offer.price===p.price,lang+p.slug+' offer price');
     else check(offer.lowPrice===Math.min(...vp)&&offer.highPrice===Math.max(...vp),lang+p.slug+' aggregate prices');
    }
   }else check(!product.offers&&!(product.hasVariant||[]).some(v=>v.offers),lang+p.slug+' quote-only fake offer');
   if(product['@type']==='ProductGroup'){
    check(product.hasVariant.length===p.versions.length,lang+p.slug+' variant count');
    for(let i=0;i<p.versions.length;i++){
     const n=p.versions[i].price||p.price;
     check(n?product.hasVariant[i].offers?.price===n:!product.hasVariant[i].offers,lang+p.slug+' variant price');
    }
   }
  }
 }
}
console.log(count+' data-driven catalog checks PASS');
