// Offline tests. Never contact the real store. All payloads are synthesized.
import {createHost} from '../vault/local.mjs';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const src=readFileSync('src/transport.js','utf8'),origin='https://gift.invalid';
const dir=mkdtempSync(join(tmpdir(),'snow-')),db=join(dir,'test.db');
let host=createHost(origin,db),stats=0,posts=0,reads=0;
const net=(path,opt)=>{
 assert.equal(opt.credentials,'omit');assert.equal(opt.referrerPolicy,'no-referrer');
 if(path.endsWith('/status'))stats++;else if(opt.method==='POST')posts++;else reads++;
 if(opt.body)assert(!opt.body.includes('QA-note'));
 return host.resolveRequest(new Request(origin+path,{...opt,headers:{...opt.headers,origin}}))
};
function session(fetch,fast=false,online=true){
 const ctx={window:{crypto,isSecureContext:true},crypto,URL,TextEncoder,TextDecoder,Blob,AbortController,btoa,atob,clearTimeout,navigator:{onLine:online},
 fetch,setTimeout:(fn,n)=>setTimeout(fn,n<580?1:fast?16:n),safeBase:()=>origin+'/',to64:s=>s.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),from64:s=>atob(s.replace(/-/g,'+').replace(/_/g,'/'))};
 return runInNewContext(src+';({openVault,createVault,receipt,revokeItem,transfer})',ctx)
}
const clear='QA-note-'.repeat(103);
const silent=()=>{};
try{
 const s=session(net),record=await s.createVault(clear,silent),key=new URL(record.url).hash;
 assert.equal(key.length,73);assert.equal(posts,1);assert.equal(reads,1);assert.equal(stats,1);
 host.close();host=createHost(origin,db);const receiver=session(net);
 assert.equal(await receiver.openVault(key),clear);assert.equal(receiver.receipt(),null);
 assert(!readFileSync(db).includes('QA-note'));assert(!readFileSync(db).includes(key.slice(-44,-1)));
 const raw=(url,other=origin)=>host.resolveRequest(new Request(origin+url,{headers:{Origin:other}}));
 assert.equal((await raw('/v4/status','https://foreign.invalid')).status,403);
 for(const path of ['/src/app.js','/vault/local.mjs','/test.db','/qa/check.html','/.env','/package.json'])assert.equal((await raw(path)).status,404);
 if(process.argv[2]){
  // Read only local generated fixtures for integration tests. No external fetch.
  const card=readFileSync(process.argv[2],'utf8').match(/const fileGift='(#gift4\.[\w.-]+)'/)[1];
  const from=session(net),demo=await from.createVault(card,silent);
  const url=new URL(demo.url);assert.equal(url.hash.length,73);
  host.close();host=createHost(origin,db);
  const viewed=await session(net).openVault(url.hash);assert.equal(viewed,card);
  assert.equal(await session(net).openVault(url.hash),card);
  assert(!readFileSync(db).includes(card.slice(7,90)));
  await from.revokeItem(from.receipt());await assert.rejects(receiver.openVault(url.hash),/gone/);
  console.log('Local card round trip verified. Encoded chars',card.length,'after restart and two independent receiver sessions, then revoked.')
 }
 await s.revokeItem(s.receipt());await assert.rejects(receiver.openVault(key),/gone/);assert.equal(s.receipt(),null);
 console.log('Same origin, encrypted write, reopen persistent DB, fresh receiver, revocation, ACL, file allowlist passed.');
 for(const [err,status,n] of [['Timeout',-1,2],['Network',0,2],['Temporary',503,2],['Config',404,1],['Denied',403,1],['quota',429,1],['Response',200,1]]){
  let tries=0;
  const f=session(async(path,opt)=>{tries++;assert.equal(opt.method,'GET');if(status===-1)return new Promise(()=>{});if(!status)throw TypeError();return new Response('bad',{status})},true);
  await assert.rejects(f.createVault(clear,silent),new RegExp(err));assert.equal(tries,n)
 }
 await assert.rejects(session(()=>assert.fail(),false,false).createVault(clear,silent),/Offline/);
 let attempts=0;
 const partial=session(async(p,opt)=>{if(p.endsWith('status'))return net(p,opt);attempts++;throw TypeError('broken')});
 await assert.rejects(partial.createVault(clear,silent),/UnknownWrite/);assert.equal(attempts,1);
 let copies=0,requests=0;
 const slow=session((p,opt)=>{if(p.endsWith('/status')&&requests++===0||opt.method==='GET'&&!p.endsWith('/status')&&copies++===0)throw Error('offline');return net(p,opt)});
 const r=await slow.createVault(clear,silent);
 assert.equal(requests,2);assert.equal(copies,2);assert.equal(await receiver.openVault(new URL(r.url).hash),clear);await slow.revokeItem(slow.receipt());
 let bad=0;
 const invalid=session((path,opt)=>{if(path.endsWith('remove'))bad++;if(opt.method==='GET'&&!path.endsWith('status'))return new Response('not-a-card');return net(path,opt)});
 await assert.rejects(invalid.createVault(clear,silent),/Verify/);assert.equal(bad,1);
 const abort=new AbortController(),blocked=session(()=>new Promise(()=>{}));
 const task=blocked.createVault(clear,silent,abort.signal);abort.abort();await assert.rejects(task,/Stopped/);
 console.log('Failover passed: offline, hung fetch, 403/404/429/503, malformed status, cancel, one retry, one POST, failed verification cleanup.')
}finally{host.close();rmSync(dir,{recursive:true,force:true})}
