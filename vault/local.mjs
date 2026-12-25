// Optional one-origin deployment. No service calls or storage outside this host.
// Put HTTPS and a rate limit in front of the loopback listener.
import {DatabaseSync} from 'node:sqlite';
import {createServer} from 'node:http';
import {Readable} from 'node:stream';
import {readFileSync,existsSync,mkdirSync} from 'node:fs';
import {resolve,dirname,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import vault from './worker/index.js';

const root=fileURLToPath(new URL('../release/',import.meta.url));
const publicFiles=new Set(['/index.html','/offline-copy.txt','/GreatVibes-license.txt','/lake.webp','/cover.jpg',
 '/vision/engine.js','/vision/LICENSE.txt','/vision/model.js','/vision/inflate.js','/vision/runtime.js',
 '/vision/hands-worker.js','/vision/wasm/vision_wasm_nosimd_internal.js']);
const mime={'.html':'text/html; charset=utf-8','.txt':'text/plain; charset=utf-8','.jpg':'image/jpeg','.webp':'image/webp','.js':'application/javascript; charset=utf-8'};
export function createHost(origin,filename){
 if(!origin||new URL(origin).origin!==origin||!/^https:\/\/|^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin))
  throw Error('Set STARLIGHT_ORIGIN to an exact HTTPS origin, no trailing slash');
 if(filename!==':memory:'){
  filename=resolve(filename);
  if(filename.startsWith(root)||filename.startsWith(resolve(root,'../dist')+sep))throw Error('Store the database outside web directories');
  mkdirSync(dirname(filename),{recursive:true,mode:0o700})
 }
 const db=new DatabaseSync(filename);
 db.exec('PRAGMA secure_delete=ON; PRAGMA busy_timeout=2500; CREATE TABLE IF NOT EXISTS gifts (id TEXT PRIMARY KEY, stored INTEGER NOT NULL, expires INTEGER NOT NULL, revoke TEXT NOT NULL, sealed TEXT NOT NULL); CREATE INDEX IF NOT EXISTS by_expiry ON gifts(expires)');
 const expired=db.prepare('DELETE FROM gifts WHERE expires<=?');
 const purge=()=>expired.run(Date.now());
 purge();
 const insert=db.prepare('INSERT OR IGNORE INTO gifts VALUES(?,?,?,?,?)');
 const count=db.prepare('SELECT COUNT(*) n FROM gifts WHERE id>=? AND id<?');
 const byPrefix=db.prepare('SELECT id,stored FROM gifts WHERE id>=? AND id<? ORDER BY id LIMIT ?');
 const select=db.prepare('SELECT * FROM gifts WHERE id=?');
 const info=db.prepare('SELECT id,stored,revoke,expires FROM gifts WHERE id=?');
 const remove=db.prepare('DELETE FROM gifts WHERE id=?');
 function row(v){return v&&{key:v.id,uploaded:new Date(v.stored),customMetadata:{revoke:v.revoke,expires:String(v.expires)},body:v.sealed}}
 const BUCKET={
  async list({prefix,limit}){
   const rows=byPrefix.all(prefix,prefix+'\uffff',limit+1);
   return {truncated:rows.length>limit,objects:rows.slice(0,limit).map(row)}
  },
  async head(k){return row(info.get(k))}, async get(k){return row(select.get(k))},
  async put(k,body,{customMetadata:m}){
   const prefix=k.slice(0,k.lastIndexOf('/')+1);
   if(count.get(prefix,prefix+'\uffff').n>=310)return null;
   return insert.run(k,Date.now(),Number(m.expires),m.revoke,body).changes?{key:k}:null
  },
  async delete(keys){for(const k of [].concat(keys))remove.run(k)}
 };
 const resolveRequest=async req=>{
  const url=new URL(req.url),from=req.headers.get('origin');
  if(url.origin!==origin||from&&from!==origin)return new Response(null,{status:403});
  if(url.pathname.startsWith('/v4/')){
   if(req.method==='POST'&&!from)return new Response(null,{status:403});
   return vault.fetch(req,{BUCKET},{waitUntil(p){p.catch(()=>{})}})
  }
  const path=url.pathname==='/'?'/index.html':url.pathname;
  if(!publicFiles.has(path)||!['HEAD','GET'].includes(req.method)||!existsSync(root+path))return new Response(null,{status:404});
  return new Response(req.method==='HEAD'?null:readFileSync(root+path),{headers:{
   'content-type':mime[extname(path)],'referrer-policy':'no-referrer','x-content-type-options':'nosniff',
   'permissions-policy':'camera=(self), microphone=(), geolocation=()','x-frame-options':'SAMEORIGIN',
   'cache-control':path.endsWith('.html')||path==='/offline-copy.txt'?'no-cache':'public, max-age=3600'
  }})
 };
 return {resolveRequest,purge,close:()=>db.close()}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 process.umask(0o077);
 if(!existsSync(root+'index.html'))throw Error('Build release/ first');
 const origin=process.env.STARLIGHT_ORIGIN,filename=process.env.STARLIGHT_DB;
 if(!filename)throw Error('Set STARLIGHT_DB to a private persistent file outside the checkout');
 const host=createHost(origin,filename);
 const timer=setInterval(()=>{try{host.purge()}catch{console.warn('Expiry sweep failed')}},1800000);timer.unref();
 const server=createServer(async (request,result)=>{
  try{
   if(!/^\/(?!\/)/.test(request.url)||request.url.length>4096){result.writeHead(400);result.end();return}
   const opt={method:request.method,headers:request.headers};
   if(request.method==='POST'){opt.duplex='half';opt.body=Readable.toWeb(request)}
   const response=await host.resolveRequest(new Request(origin+request.url,opt));
   result.writeHead(response.status,Object.fromEntries(response.headers));result.end(Buffer.from(await response.arrayBuffer()))
  }catch{if(!result.headersSent)result.writeHead(503);result.end()}
 });
 server.requestTimeout=30000;server.headersTimeout=13000;
 server.on('close',()=>{clearInterval(timer);host.close()});
 server.listen(Number(process.env.PORT||8080),'127.0.0.1',()=>console.log('Starlight ready on loopback'))
}
