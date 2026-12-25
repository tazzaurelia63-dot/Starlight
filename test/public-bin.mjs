// Default: isolated fakes. --network URL explicitly exercises both real services
// with *only* the synthetic data generated here. No card link or key is logged.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {spawn} from 'node:child_process';
import dusk from './dusk.cjs';
import {createCanvas,loadImage} from '@napi-rs/canvas';
const src=name=>readFileSync('src/'+name+'.js','utf8');
const network=process.argv[2]==='--network';
const base=network?process.argv[3]:'https://mock.pagey.site/';
if(!/^https:\/\/[a-z0-9-]+\.pagey\.site\/$/.test(base))throw Error('Specify public reader root, no card links.');
const web=readFileSync('dist/index.html','utf8');
const off=readFileSync('dist/offline-copy.txt','utf8');
assert(!/(?:chatgpt\.(?:com|site)|openai\.com)/i.test(web));
assert(!/privatebin\.cc|paste\.plus|fetch\(/.test(off));
const compiled=web.slice(web.indexOf('const vaultRoot='),web.indexOf('let previousCard='));
assert(compiled.includes('function publicRequest('),'Run npm run build for public mode before this test');
const providers={c:'https://privatebin.cc',p:'https://paste.plus'};
const noop=()=>{};
function session(fetch,cache=new Map(),online=true){
 const ctx={crypto,URL,TextEncoder,TextDecoder,Blob,AbortController,btoa,atob,clearTimeout,setTimeout,fetch,
  window:{crypto,isSecureContext:true,addEventListener:noop},document:{documentElement:{hasAttribute:()=>false},addEventListener:noop},navigator:{onLine:online},
  location:new URL(base),defaultWish:'',min:Math.min,max:Math.max,PI:Math.PI,tilt:.02,scaleTo:1,photoIndex:0,theta:.38,
  localStorage:{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)},
  scratch:(w,h)=>createCanvas(Math.round(w),Math.round(h)),photoFrom:async f=>loadImage(Buffer.from(await f.arrayBuffer())),
  clamp:(v,l=0,r=1)=>Math.max(l,Math.min(r,v)),cleanText:(s,n)=>Array.from(s.trim()).slice(0,n).join('')};
 return runInNewContext([src('store'),src('gift'),compiled,';({work,pack,unpack,loadPayload,normalizeCardInput,safeMemo,openVault,createVault,receipt,revokeItem})'].join('\n'),ctx)
}
function gift(sender,count){
 const {work,pack,safeMemo}=sender;
 work.profile.nick='Synthetic QA';work.wish='Sample, not personal';work.profile.arrival=false;
 work.photos=Array.from({length:count},(_,i)=>dusk(i));
 work.album=work.photos.map((item,i)=>safeMemo({title:'Sample '+(i+1),note:'Synthetic photo',x:14,y:-3,z:115}));
 work.letter.enabled=true;work.letter.body='Synthetic document';work.letter.photo=count-1;
 return pack('cloud',true)
}
async function live(url,opt){
 return new Promise((resolve,reject)=>{
  const args=['-q','--max-time','16','--compressed','-sS','-i','-H','Origin: '+new URL(base).origin,'-X',opt.method,url];
  for(const [name,value] of Object.entries(opt.headers))args.push('-H',name+': '+value);
  if(opt.body)args.push('--data-binary','@-');
  const io=spawn('curl',args,{signal:opt.signal});let text='';
  io.stdout.setEncoding('utf8');io.stdout.on('data',s=>text+=s);io.stdin.on('error',noop);io.stdin.end(opt.body||'');io.on('error',reject);
  io.once('close',code=>{
   if(code)return reject(Error('Transport'));
   const blocks=text.split('\r\n\r\n'),data=blocks.pop(),headers=blocks.pop()||'';
   const status=Number(headers.match(/HTTP\/[\d.]+\s+(\d+)/)?.[1]);
   const allowed=headers.match(/access-control-allow-origin:\s*([^\r\n]+)/i)?.[1]?.trim();
   if(![new URL(base).origin,'*'].includes(allowed))return reject(Error('CORS'));
   console.log('HTTPS',new URL(url).hostname,opt.method,status,'bytes',data.length,'CORS OK');
   resolve(new Response(data,{status}))
  })
 })
}
function memory(type='',site='c'){
 let info,reads=0,posts=0,deleted=0,ttl=site==='p'?604800:2592000;
 const id='2'.repeat(16),deletetoken='f'.repeat(64);
 const json=x=>Response.json(x);
 const net=async(url,opt)=>{
  if(opt.body){
   const data=JSON.parse(opt.body);
   if(data.deletetoken){assert.equal(data.deletetoken,deletetoken);assert.equal(data.pasteid,id);info=null;deleted++;return json({status:0,id})}
   posts++;
   if(type==='lost')throw Error('Lost');
   if(type==='403')return new Response('no',{status:403});
   if(type==='fail')return json({status:1,message:'Please wait 10 seconds'});
   if(type==='unknown')return json({status:0,id:'fake',deletetoken});
   info={...data,status:0,id,meta:{time_to_live:type==='wrongttl'?60:ttl}};
   return json({status:0,id,deletetoken})
  }
  reads++;
  if(type==='read-error'||type==='transient'&&reads===1)throw Error('Read');
  if(!info)return json({status:1,message:'Document does not exist, has expired or has been deleted.'});
  if(type==='corrupt')info.ct=(info.ct[0]==='A'?'B':'A')+info.ct.slice(1);
  if(type==='params')info.adata[0][2]=1e9;
  return json(info)
 };
 return {net,stats:()=>({reads,posts,deleted})}
}
async function exercise(site,count){
 const fake=memory('ok',site),observed=[],cache=new Map();
 const handler=async(url,opt)=>{
  const dest=new URL(url);
  assert.equal(dest.origin,providers[site]);
  assert.equal(dest.hash,'');assert.equal(dest.pathname,'/');
  assert.equal(opt.credentials,'omit');assert.equal(opt.referrerPolicy,'no-referrer');assert.equal(opt.redirect,'error');
  assert(!opt.body||!/(?:Synthetic|gift4|#s5|;base64,)/.test(opt.body));assert.equal(opt.headers.Accept,'application/json');
  if(opt.method==='GET')assert(/^\?[0-9a-f]{16}$/.test(dest.search));
  else{assert.equal(dest.search,'');assert.equal(opt.method,'POST');assert(opt.body.length<=975000)}
  observed.push(url+' '+(opt.body||''));return (network?live:fake.net)(url,opt)
 };
 const a=session(handler,cache),token=gift(a,count),b=session(handler);
 const record=await a.createVault(token,noop,undefined,site);
 try{
  const hash=new URL(record.url).hash;
  assert.equal(hash.length,64);assert(hash.startsWith('#s5'+site));
  assert.equal(b.normalizeCardInput(encodeURIComponent(record.url)+'。'),hash);
  assert(!Array.from(cache.values()).some(s=>s.includes(hash.slice(-44,-1))));
  assert.equal(b.receipt(),null);
  const plain=await b.openVault(hash);
  assert(plain===token);const {data,images}=await b.loadPayload(plain);
  assert(images.length===2+count&&data.v.g.nick==='Synthetic QA'&&data.v.letter.photo===count-1);
  assert(data.v.album.items[count-1].note==='Synthetic photo');
  if(!network)assert((await session(handler).openVault(hash))===token);
  assert(!observed.some(s=>s.includes(hash.slice(-44,-1))));
  assert.equal(a.unpack(a.pack('cloud',false)).cards.length,0);
  console.log('Verified',site,'photos',count,'URL length',record.url.length,'cipher request bytes',observed[0].length,'days',Math.round((record.expires-Date.now())/86400000))
 }finally{
  const restart=session(handler,cache);
  await restart.revokeItem(restart.receipt());
  assert.equal(restart.receipt(),null)
 }
 await assert.rejects(b.openVault(new URL(record.url).hash),/gone/);
 console.log('Revocation confirmed, new reader denied')
}
async function tests(){
 if(network){for(const site of ['c','p'])await exercise(site,site==='c'?1:3);return}
 for(const site of ['c','p'])for(const count of [1,12])await exercise(site,count);
 const dead=session(()=>assert.fail('network activity before consent or bad address'));
 const clear=gift(dead,1);
 await assert.rejects(dead.openVault('#s4'+'b'.repeat(69)+'x'),/Legacy/);
 for(const code of ['#s5x'+'a'.repeat(59)+'x','#s5phttps://example.org','#s5p'+'a'.repeat(59)+'x','#s5p'+'f'.repeat(57)])await assert.rejects(dead.openVault(code),/Link/);
 await assert.rejects(dead.createVault(clear,noop,undefined,'__proto__'),/Unsupported/);
 await assert.rejects(session(()=>assert.fail(),new Map(),false).createVault(clear,noop),/Offline/);
 await assert.rejects(dead.revokeItem({site:'p',root:'https://invalid.example',id:'f'.repeat(16),remove:'a'.repeat(64)}),/Response/);
 for(const [type,err,reads,deleted] of [['lost','UnknownWrite',0,0],['unknown','UnknownWrite',0,0],['403','Denied',0,0],['fail','Rate',0,0],['wrongttl','Expiry',1,1],['read-error','Verify',2,1],['params','Verify',1,1],['corrupt','Verify',1,1]]){
  const t=memory(type);await assert.rejects(session(t.net).createVault(clear,noop),new RegExp(err));assert.deepEqual(t.stats(),{posts:1,reads,deleted})
 }
 const t=memory('transient');await session(t.net).createVault(clear,noop);assert.deepEqual(t.stats(),{reads:2,posts:1,deleted:0});
 console.log('Invalid host, legacy isolation, expiry, malformed receipts, limited retry, cleanup and corruption checks passed.')
}
tests().catch(e=>{console.error('Failed:',e.name,String(e.message).slice(0,105),e.stack.split('\n').find(l=>l.includes('public-bin.mjs:')));process.exitCode=1})
