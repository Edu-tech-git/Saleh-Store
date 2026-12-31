'use strict';
// One command for developer and release reviewer. Read-only with respect to source and docs.
const fs=require('fs'), path=require('path'), {spawnSync}=require('child_process');
const root=path.resolve(__dirname,'..'), out='dist-preflight';
const dateFile=path.join(root,'data/sitemap-dates.json');
const previous=fs.existsSync(dateFile)?fs.readFileSync(dateFile):null;
const env={...process.env,SITE_URL:process.env.SITE_URL||'https://edu-tech-git.github.io/Saleh-Store',OUT:out};
const py=process.platform==='win32'?['py','-3']:['python3'];
function run(args){
 console.log('\n> '+args.join(' '));
 const r=spawnSync(args[0],args.slice(1),{cwd:root,env,stdio:'inherit'});
 if(r.error||r.status!==0)throw Error(args.join(' ')+' failed: '+(r.error||r.status));
}
function parity(dir,relative=''){
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  const r=path.join(relative,entry.name), f=path.join(dir,entry.name);
  if(entry.isDirectory()){parity(f,r);continue}
  const doc=path.join(root,'docs',r);
  if(!fs.existsSync(doc))throw Error('Missing published file: '+r);
  let a=fs.readFileSync(f),b=fs.readFileSync(doc);
  if(r.endsWith('.html')){a=Buffer.from(a.toString().replace(/v=\d+/g,'v=X'));b=Buffer.from(b.toString().replace(/v=\d+/g,'v=X'))}
  if(!a.equals(b))throw Error('Published file differs from fresh build: '+r);
 }
}
try{
 run([process.execPath,'scripts/build-static.js']);
 run([process.execPath,'scripts/smoke-test.js']);
 run([process.execPath,'scripts/check-catalog.js',out]);
 if(fs.existsSync(path.join(root,'scripts/test-public-security.js')))run([process.execPath,'scripts/test-public-security.js',out]);
 if(fs.existsSync(path.join(root,'scripts/test-motion.js')))run([process.execPath,'scripts/test-motion.js']);
 run([...py,'scripts/audit-static.py',out]);
 if(fs.existsSync(path.join(root,'scripts/test-maint-form.js')))run([process.execPath,'scripts/test-maint-form.js']);
 if(process.argv.includes('--docs')){
  parity(path.join(root,out));
  if(fs.existsSync(path.join(root,'scripts/test-public-security.js')))run([process.execPath,'scripts/test-public-security.js','docs']);
  run([process.execPath,'scripts/check-catalog.js','docs']);
  run([...py,'scripts/audit-static.py','docs']);
  console.log('Published files match the current build (except build stamps).');
 }
 console.log('\nPREFLIGHT PASS');
}catch(e){console.error(e.message);process.exitCode=1}
finally{
 if(previous)fs.writeFileSync(dateFile,previous);
 else if(fs.existsSync(dateFile))fs.unlinkSync(dateFile);
}
