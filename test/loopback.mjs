// Exercise the actual loopback listener. The browser's Origin is simulated by
// the test client. No live vault URLs, real photos or external fetches.
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const server=createServer();
server.listen(0,'127.0.0.1');
await once(server,'listening');
const port=server.address().port;
await new Promise(done=>server.close(done));
const origin='http://127.0.0.1:'+port;
const dir=mkdtempSync(join(tmpdir(),'starlight-test-')),db=join(dir,'local.db');
let worker;
async function start(){
 worker=spawn(process.execPath,['vault/local.mjs'],{env:{...process.env,STARLIGHT_DB:db,STARLIGHT_ORIGIN:origin,PORT:String(port)},stdio:['ignore','pipe','inherit']});
 const ready=await Promise.race([once(worker.stdout,'data'),once(worker,'exit').then(()=>{throw Error('Server failed to start')})]);
 assert(ready[0].toString().includes('Starlight ready'));
}
async function stop(){
 if(worker&&worker.exitCode===null&&!worker.signalCode){const done=once(worker,'exit');worker.kill();await done}
}
const src=readFileSync('src/transport.js','utf8');
const stats=[];
function fresh(){
 const net=async (path,opt)=>{
  assert(path.startsWith('/v4/'));
  const url=new URL(path,origin);assert.equal(url.origin,origin);
  assert.equal(opt.mode,'cors');assert.equal(opt.credentials,'omit');
  const r=await fetch(url,{...opt,headers:{...opt.headers,...(opt.method==='POST'?{Origin:origin}:{})}});
  stats.push([opt.method,r.status]);return r
 };
 return runInNewContext(src+';({createVault,openVault,revokeItem,receipt})',{window:{crypto,isSecureContext:true},crypto,URL,TextEncoder,TextDecoder,AbortController,btoa,atob,clearTimeout,setTimeout,navigator:{onLine:true},fetch:net,safeBase:()=>origin+'/',to64:s=>s.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),from64:s=>atob(s.replace(/-/g,'+').replace(/_/g,'/'))})
}
try{
 const payload=readFileSync('dist/qa/album.html','utf8').match(/const fileGift='(#gift4\.[\w.-]+)'/)[1];
 assert(payload.length>50000);
 await start();
 for(const name of ['index.html','offline-copy.txt','vision/hands-worker.js']){
  const r=await fetch(origin+'/'+name);assert.equal(r.status,200);
  assert(Buffer.from(await r.arrayBuffer()).equals(readFileSync('release/'+name)))
 }
 for(const hdr of [{},{origin:'https://example.invalid'},{origin:'null'}]){
  const res=await fetch(origin+'/v4/card',{method:'POST',headers:hdr,body:'test'});
  assert.equal(res.status,403)
 }
 const sender=fresh(),card=await sender.createVault(payload,()=>{});
 const ref=new URL(card.url).hash;
 assert.equal(ref.length,73);
 assert(!readFileSync(db).includes(payload.slice(22,100)));
 assert(!readFileSync(db).includes(ref.slice(-44,-1)));
 await stop();await start();
 assert.equal(await fresh().openVault(ref),payload);
 assert.equal(await fresh().openVault(ref),payload);
 await sender.revokeItem(sender.receipt());
 await assert.rejects(fresh().openVault(ref),/gone/);
 assert.deepEqual(stats.map(x=>x[1]),[200,201,200,200,200,200,404]);
 console.log('HTTP loopback, simulated Origin, byte-exact assets, 3 denied writes, server restart, two fresh clients, revocation. Payload chars',payload.length);
 console.log(stats.map(x=>x.join(' ')).join(' / '));
}finally{
 await stop();rmSync(dir,{recursive:true,force:true})
}
