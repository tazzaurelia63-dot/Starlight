import worker from '../worker/index.js';
import assert from 'node:assert/strict';
const store=new Map();
const env={BUCKET:{
 async list({prefix,limit}){const all=Array.from(store.values()).filter(o=>o.key.startsWith(prefix));return {objects:all.slice(0,limit),truncated:all.length>limit}},
 async put(key,body,{customMetadata}){if(store.has(key))return null;const o={key,body,customMetadata,uploaded:new Date()};store.set(key,o);return o},
 async get(key){return store.get(key)},async head(key){return store.get(key)},
 async delete(key){for(const k of [].concat(key))store.delete(k)}
}};
const base='https://check.example',send=(path,body,origin=base)=>worker.fetch(new Request(base+path,{headers:{Origin:origin,'content-type':'text/plain'},method:body?'POST':'GET',body}),env,{waitUntil:p=>p.catch(()=>{})});
const path='/v4/card',sample='NG4'+'a'.repeat(110);
assert.equal((await send(path,sample,'https://external.example')).status,403);
assert.equal((await send(path,'none')).status,400);
assert.equal((await send(path,'a'.repeat(975001))).status,400);
const res=await send(path,sample);assert.equal(res.status,201);
const {id,remove}=await res.json();const url=path+'/'+id;
assert.equal(await (await send(url)).text(),sample);
assert.equal((await send(url+'/remove','x'.repeat(22))).status,404);
assert.equal((await send(url+'/remove',remove)).status,200);
assert.equal((await send(url)).status,404);
const b=await (await send(path,sample)).json();
assert.notEqual(id,b.id);
[...store.values()][0].customMetadata.expires=0;
assert.equal((await send(path+'/'+b.id)).status,410);
console.log('Storage mock: origin, size, create, read, deletion and expiry passed')

assert.equal((await send(path,sample,'http://127.0.0.1:4173')).status,403);
const publicOrigin='https://canvas-quince-pigeon.pagey.site';
const webCard=await send(path,sample,publicOrigin);
assert.equal(webCard.status,201);
assert.equal(webCard.headers.get('access-control-allow-origin'),publicOrigin);
assert.equal((await send(path,sample,publicOrigin+'.example')).status,403);
const starlight5='https://garnet-pebble-breeze.pagey.site';
const second=await send(path,sample,starlight5);
assert.equal(second.status,201);
assert.equal(second.headers.get('access-control-allow-origin'),starlight5);
assert.equal((await send(path,sample,starlight5+'.example')).status,403);
const starlight6='https://starlight-polar-night.focusedlion128.chatgpt.site';
const latest=await send(path,sample,starlight6);
assert.equal(latest.status,201);
assert.equal(latest.headers.get('access-control-allow-origin'),starlight6);
assert.equal((await send(path,sample,starlight6+'.example')).status,403);
const pagey6='https://olive-drift-raven.pagey.site';
const mirror=await send(path,sample,pagey6);
assert.equal(mirror.status,201);
assert.equal(mirror.headers.get('access-control-allow-origin'),pagey6);
assert.equal((await send(path,sample,pagey6+'.example')).status,403);
assert.equal((await send(path,sample,pagey6.replace('https:', 'http:'))).status,403);
const release601='https://ember-flame-krypton.pagey.site';
const newest=await send(path,sample,release601);
assert.equal(newest.status,201);
assert.equal(newest.headers.get('access-control-allow-origin'),release601);
assert.equal((await send(path,sample,release601+'.example')).status,403);
assert.equal((await send(path,sample,release601.replace('https:', 'http:'))).status,403);
console.log('All five previous exact release origins accepted, unrelated and suffix origins rejected.');

const memories61='https://vapor-mist-wave.pagey.site';
const photoGift=await send(path,sample,memories61);
assert.equal(photoGift.status,201);
assert.equal(photoGift.headers.get('access-control-allow-origin'),memories61);
assert.equal((await send(path,sample,memories61+'.example')).status,403);
assert.equal((await send(path,sample,memories61.replace('https:', 'http:'))).status,403);
assert.equal((await send(path,sample,'https://other-site.pagey.site')).status,403);
console.log('6.1 exact origin accepted, HTTP, suffix and other subdomains rejected.');
