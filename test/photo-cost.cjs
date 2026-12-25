const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {createCanvas,loadImage}=require('@napi-rs/canvas'),dusk=require('./dusk.cjs');
const read=n=>fs.readFileSync('src/'+n+'.js','utf8');
const ctx={document:{documentElement:{hasAttribute:()=>false},addEventListener(){}},window:{addEventListener(){},isSecureContext:true,crypto},location:new URL('https://demo.invalid/'),crypto,URL,TextEncoder,TextDecoder,Blob,AbortController,btoa,atob,clearTimeout,setTimeout,defaultWish:'',...Object.fromEntries(['min','max','PI','abs','sin','cos','exp'].map(k=>[k,Math[k]])),clamp:(x,l=0,r=1)=>Math.max(l,Math.min(r,x)),scratch:(w,h)=>createCanvas(Math.max(1,Math.round(w)),Math.max(1,Math.round(h))),tilt:.02,scaleTo:1,photoIndex:0,theta:.38,cleanText:(s,n)=>Array.from(s.trim()).slice(0,n).join(''),photoFrom:async file=>loadImage(Buffer.from(await file.arrayBuffer())),rise:(x,l,r)=>{const t=ctx.clamp((x-l)/(r-l));return t*t*(3-2*t)},stopMotion:false,caption:()=>'',scriptFamily:'serif',letterFamily:'serif',random:()=>()=>.3,tier:3};
const code=['store','gift','transport','mementos','restore','portable'].map(read).join('\n');
const {work,pack,unpack,loadPayload,check,safeMemo,photoIds,paintKeepsakes,arrangePlanes,hits,photoHit,createVault,openVault,readPortableText,portableText,readEmbeddedCard,encodeString,cutPhoto,freePhoto,drawPhotos}=vm.runInNewContext(code+'\n;({work,pack,unpack,loadPayload,check,safeMemo,photoIds,paintKeepsakes,arrangePlanes,hits,photoHit,createVault,openVault,readPortableText,portableText,readEmbeddedCard,encodeString,cutPhoto,freePhoto,drawPhotos})',ctx);
// Only the new Canvas layer. Do not convert these numbers to screen FPS.
const f=ctx.state={w:390,h:844,scale:382,cx:195,cy:433,zoom:1,opening:0,time:1,angle:0,bass:0,high:0,pitch:.02,portrait:true,birth:8,S:0,M:0};
ctx.memories=createCanvas(1,1);ctx.devicePixelRatio=2;ctx.tier=1;
let step=0;
function paint(){f.angle=step*.00175;f.time=step++/60;drawPhotos(1/60)}
function clear(){for(const a of work.photos)freePhoto(a);work.album=[];work.photos=[];paint()}
const inputs=Array.from({length:12},(_,i)=>dusk(i));
function make(n){
 for(let i=0;i<n;i++){
  const c=createCanvas(392,320);c.getContext('2d').drawImage(inputs[i],0,0,392,320);
  work.photos.push(c);work.album.push(safeMemo({title:'Winter '+(i+1)}))
 }
}
function sample(n,S,M){
 clear();make(n);Object.assign(f,{S,M});
 for(let i=0;i<60;i++)paint();
 const hist=[];for(let j=0;j<480;j++){
  const a=performance.now();paint();const d=performance.now()-a;hist.push(d)
 }
 hist.sort((a,b)=>a-b);
 console.log(n+' photos, '+(S?'stars':M?'gallery':'tree')+', median/P95 ms '+hist[239].toFixed(4)+' / '+hist[455].toFixed(4))
}
sample(0,0,0);sample(1,0,0);sample(12,0,0);sample(12,1,0);sample(12,0,1);
const gc=global.gc;
function cycle(){
 clear();make(12);f.M=f.S=0;paint();
 for(let i=0;i<12;i++){cutPhoto(i);work.album[i].z=155;cutPhoto(i)}
 const old=work.photos.slice();clear();assert(old.every(img=>img.width===1&&img.height===1));assert.equal(ctx.memories.width,1);assert(!hits.length)
}
function mem(){gc?.();return Math.round(process.memoryUsage().heapUsed/1024)}
let i=0;
function loop(){
 cycle();i++;
 if(i%10===0)console.log(i+' cycles, JS heap KiB (not GPU or process RSS)',mem());
 if(i<50)setImmediate(loop)
}
loop()
