import {transformSync} from 'esbuild';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname} from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';
process.chdir(dirname(fileURLToPath(import.meta.url)));
const read=file=>readFileSync('src/'+file,'utf8');
const url=(file,type)=>'data:'+type+';base64,'+readFileSync(file).toString('base64');
const style=['style.css','safe-area.css','personal.css','merge.css','nocturne.css','memories.css','boot.css'].map(read).join('\n').replace('url(greeting.woff2)','url('+url('src/greeting.woff2','font/woff2')+')');
// Keep old WebViews off the parser cliff. No runtime loader or polyfill CDN.
const legacy=source=>transformSync(source,{target:'es2018',charset:'utf8',minifyWhitespace:true,legalComments:'inline',treeShaking:false}).code;
// Fixed at build time. No automatic cross-provider fallback or data migration.
const mode=process.env.STARLIGHT_MODE||'public';
const service=process.env.STARLIGHT_VAULT||'';
if(!['same','external','static','preview','public'].includes(mode))throw Error('Unknown mode');
if(mode==='external'&&(!/^https:\/\/[a-z0-9.-]+(:\d+)?$/.test(service)||new URL(service).origin!==service))throw Error('Vault must be an exact HTTPS origin');
if(service&&mode!=='external')throw Error('Do not mix a custom backend with the public transport');
if(service&&/(?:^|\.)(?:chatgpt\.(?:com|site)|openai\.com)\.?$/i.test(new URL(service).hostname))throw Error('Choose an independent HTTPS service');
const publicBin=read('public-bin.js');
const destinations=[...publicBin.matchAll(/origin:'(https:\/\/[a-z.]+)'/g)].map(x=>x[1]);
assert.deepEqual(destinations,['https://privatebin.cc','https://paste.plus']);
const endpoint=mode==='same'?'/v4/card':mode==='external'?service+'/v4/card':'';
const cosmos=legacy(read('universe.js'));
const app=read('app.js').replace(/\/\/%(\w+)%/g,(_,part)=>read(part+'.js'));
const template=read('index.template.html').replace('/*%boot%*/',()=>read('boot.js'));
assert(!/<\/script/i.test(cosmos+app));
// Reconstruct the exact offline file from immutable CSS, engine and program slices.
// Never copy the live DOM. Check the embedded recipe at build time and at export.
let standalone;
function makeRecipe(markup){
 const css=markup.match(/<style id="appStyle">([\s\S]*?)<\/style>/)[1];
 const [,engine,program]=Array.from(markup.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
 const parts=[css,engine,program],loc=new Map(),len=56;
 for(let k=0;k<3;k++)for(let i=0;i+len<=parts[k].length;i+=13)
   loc.set(parts[k].slice(i,i+len),[k,i]);
 const list=[];
 let raw=0;
 for(let at=0;at+len<=standalone.length;){
  const slice=loc.get(standalone.slice(at,at+len));
  if(!slice){at++;continue}
  let [k,begin]=slice,end=begin+len;
  const item=parts[k];
  while(at>raw&&begin>0&&standalone[at-1]===item[begin-1]){at--;begin--}
  while(end<item.length&&item[end]===standalone[at+end-begin])end++;
  if(at>raw)list.push(standalone.slice(raw,at));
  list.push([k,begin,end]);raw=at+=end-begin;
 }
 list.push(standalone.slice(raw));
 assert.equal(list.map(p=>typeof p==='string'?p:parts[p[0]].slice(p[1],p[2])).join(''),standalone);
 return JSON.stringify(list).replaceAll('<','\\u003c').replaceAll('BUNDLED_CARD_PAYLOAD','BUNDLED_CARD_\\u0050AYLOAD').replaceAll('const fileGift=', 'const file\\u0047ift=');
}
function pack(offline,integrity=''){
 let markup=template.replace('icon.svg?v=3',url('src/icon.svg','image/svg+xml'))
  .replace(/<link rel="preload".*\n/,'')
  .replace('<!-- card-data -->',offline?`<template id="packedGift">const fileGift='BUNDLED_CARD_PAYLOAD';</template>`:'')
  .replace('<link rel="stylesheet" href="style.css?v=3">',()=>'<style id="appStyle">'+style+'\n/*\n'+read('GreatVibes-license.txt')+'\n*/</style>');
 let entry=app.replace("originalHash||'INLINE_CARD_DATA'","originalHash").replace('OFFLINE_SHA256',integrity);
 entry=entry.replace("const land=",()=> "const lakeSource='"+url('dist/lake.webp','image/webp')+"';\nconst land=");
 if(offline){
  entry=entry.replace(/\/\/ online-(transfer|panel)-begin[\s\S]*?\/\/ online-\1-end/g,'').replace("handBtn=$('#hand');","handBtn=$('#hand');handBtn.hidden=true;")
   .replace(/function identify\([\s\S]+?(?=function suspend\(\))/,'');
  markup=markup.replace(/<meta property="og:(?:url|image).*?\n/g,'').replace('<html lang=','<html data-offline lang=');
 }
 if(!offline){
  if(mode==='public'){
   entry=entry.replace(/const vaultRoot='\/v4\/card';/,()=> "const vaultRoot='https://privatebin.cc/';")
    .replace(/const vaultFormat=.*?\n/,'')
    .replace(/async function transfer\([\s\S]*?(?=async function requestCard\()/,'')
    .replace(/\/\/ same-origin implementation[\s\S]*?(?=\/\/ online-transfer-end)/,()=>publicBin+'\n');
   assert(entry.includes('function publicRequest(')&&!entry.includes('/v4/card'));
  }else entry=entry.replace("const vaultRoot='/v4/card';",()=> 'const vaultRoot='+JSON.stringify(endpoint)+';');
  if(mode==='preview'){
   entry=entry.replace(/const safeBase=.+/,()=> "const safeBase=()=>'https://vapor-mist-wave.pagey.site/';")
    .replace('此预览未开放在线寄存。','私人测试站不提供匿名寄存。参数链接使用公开 6.1 收件页，不包含 6.1.1 专属效果。')
  }
 }
 entry=legacy(entry);
 markup=markup.replace(/<script src="universe.js.*?<\/script>/,()=>'<script>\n'+cosmos+'\n</script>')
  .replace(/<script src="app.js.*?<\/script>/,()=>'<script>\n'+entry+'\n</script>');
 if(offline){
  // Gift data is inert. The same hashes remain valid for every exported card.
  const hashes=Array.from(markup.matchAll(/<script>([\s\S]*?)<\/script>/g),([,src])=>"'sha256-"+createHash('sha256').update(src).digest('base64')+"'");
  const csp="default-src 'none'; img-src data: blob:; font-src data:; style-src 'unsafe-inline'; connect-src 'none'; worker-src 'none'; media-src blob:; base-uri 'none'; form-action 'none'; script-src "+hashes.join(" ");
  markup=markup.replace('<meta charset="utf-8">',()=>'<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+csp+'">');
  standalone=markup
 }
 else{
  const recipe=makeRecipe(markup);
  const at=markup.lastIndexOf('</script>');
  markup=markup.slice(0,at)+'\nfunction starlightRecipe(){return '+recipe+'}\n'+markup.slice(at)
 }
 assert(!/INLINE_CARD_DATA|starlight-noel\.|OFFLINE_SHA256|\/\*%/.test(markup));
 for(const [,code] of markup.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(code);
 if(!offline){
  const hashes=Array.from(markup.matchAll(/<script>([\s\S]*?)<\/script>/g),([,src])=>"'sha256-"+createHash('sha256').update(src).digest('base64')+"'");
  const remote=mode==='public'?destinations.join(' '):mode==='external'?service:'';
  const csp="default-src 'none'; base-uri 'none'; object-src 'none'; form-action 'none'; img-src 'self' blob: data:; style-src 'unsafe-inline'; font-src data:; media-src blob:; worker-src 'self'; connect-src 'self' "+remote+"; script-src 'self' 'wasm-unsafe-eval' "+hashes.join(" ");
  markup=markup.replace('<meta charset="utf-8">',()=>'<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+csp+'">')
 }
 const path='dist/'+(offline?'offline-copy.txt':'index.html');
 if(mode==='public'){
  assert(!/chatgpt\.(?:site|com)|openai\.com|\/v4\/(?:card|status)/i.test(markup));
  for(const d of destinations)assert.equal(markup.includes(d),!offline)
 }
 writeFileSync(path,markup);console.log(path,Buffer.byteLength(markup),'bytes');
 return 'sha256-'+createHash('sha256').update(markup).digest('base64')
}
const sha=pack(true);pack(false,sha);
