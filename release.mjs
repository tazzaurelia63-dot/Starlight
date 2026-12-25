// Build an immutable, static upload directory with exactly the permitted paths.
// "dist/qa" can coexist during development. Do not include it in deployments.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const root=path.dirname(fileURLToPath(import.meta.url));
process.chdir(root);
const files=['index.html','offline-copy.txt','GreatVibes-license.txt','cover.jpg','lake.webp',
 'vision/LICENSE.txt','vision/engine.js','vision/hands-worker.js','vision/inflate.js','vision/model.js',
 'vision/runtime.js','vision/wasm/vision_wasm_nosimd_internal.js'];
const dist=key=>fs.readFileSync('dist/'+key);
const sha=(buf,mode='hex')=>createHash('sha256').update(buf).digest(mode);
const web=dist('index.html').toString(),off=dist('offline-copy.txt').toString();
assert(web.includes('starlight-version" content="6.1.3"'));
assert(web.includes('sha256-'+sha(off,'base64')));
assert(web.includes('var card=h;')&&!web.includes('const fileGift='));
assert(off.includes("fileGift='BUNDLED_CARD_PAYLOAD'"));
assert(!/new Worker\(|fetch\(|chatgpt\.site/.test(off));
for(const file of [web,off]){
 assert(file.includes('data:image/webp;base64,'+dist('lake.webp').toString('base64')));
 assert(!file.includes('labTicker')&&!file.includes('mock-v6'));
}
const blocks=Array.from(web.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
assert.equal(blocks.length,3);
for(const code of blocks)assert(web.includes("'sha256-"+sha(code,'base64')+"'"));
assert.equal(files.length,12);
const target='release';
if(fs.existsSync(target))throw Error('Output directory exists. Archive or rename it first.');
const entries=files.map(file=>{
 const content=dist(file);
 assert(content.length>0);
 return [file,content]
});
fs.mkdirSync(target);
for(const [file,data] of entries){
 const out=path.join(target,file);
 fs.mkdirSync(path.dirname(out),{recursive:true});
 fs.writeFileSync(out,data,{flag:'wx'});
 assert(fs.readFileSync(out).equals(data));console.log(sha(data)+'  '+file)
}
