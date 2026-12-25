'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const read=n=>fs.readFileSync('src/'+n+'.js','utf8');
const slice=(n,a,b)=>{const s=read(n);return s.slice(s.indexOf(a),s.indexOf(b))};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ground=vm.runInNewContext(slice('app','function groundTree(','const state=')+';groundTree',{clamp});
const model={base:660,scale:330,w:390,h:844,S:0,M:0,cx:195};
for(const zoom of [.56,.65,1,1.5,2.45]){
 const f={...model,zoom};ground(f);assert(Math.abs(f.cy+f.scale*f.zoom*.619-f.base)<1e-8);
 for(const [S,M] of [[1,0],[0,1],[.5,0]]){
  const a={...f,S,M};ground(a);
  assert(Math.abs(a.cy-(model.base-.619*model.scale*(1+(zoom-1)*(1-S-M))))<1e-8)
 }
}
const scratch=(w,h)=>createCanvas(Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
const src=scratch(390,844),ctx=src.getContext('2d');
const reflection=vm.runInNewContext(slice('celestial','let mirror,mirrorTime',' function reset()')+';reflection',{
 scratch,eng:{canvas:src},budget:()=>2,paused:false,stopMotion:false,skyPower:0,work:{theme:0},palettes:[['','','','#8ef']],sin:Math.sin,
 aura(c,x,y,w,h,color,a){c.globalAlpha=a;c.fillStyle=color;c.fillRect(x-w,y-h,w*2,h*2)}
});
for(const zoom of [.56,1,1.6,2.45]){
 const f={...model,zoom,time:zoom};ground(f);
 ctx.clearRect(0,0,src.width,src.height);ctx.fillStyle='white';ctx.fillRect(180,f.cy-60,30,Math.min(150,f.base-f.cy+60));
 const dst=scratch(f.w,f.h),c=dst.getContext('2d');reflection(c,f,f.cx,f.base,f.scale*zoom,1);
 const above=c.getImageData(0,0,f.w,f.base).data,below=c.getImageData(0,f.base,f.w,f.h-f.base).data;
 assert(!above.some(v=>v!==0),'light above the lake plane');assert(below.some(v=>v>0),'missing reflected pixels')
}
console.log('Five zoom steps and mode blending keep tree foot on the fixed lake; four raster reflection cases have zero non-water pixels.');
const ctx2={document:{documentElement:{hasAttribute:()=>false},addEventListener(){},currentScript:null},location:new URL('https://winter.example.org/'),window:{addEventListener(){}},URL,TextEncoder,TextDecoder,atob,btoa,File,Blob,scratch,min:Math.min,max:Math.max,PI:Math.PI,tilt:.02,scaleTo:1,theta:.38,photoIndex:0,clamp,defaultWish:'送给你',cleanText:(t,n)=>Array.from(t).slice(0,n).join(''),photoFrom:async file=>loadImage(Buffer.from(await file.arrayBuffer()))};
const api=vm.runInNewContext([read('store'),slice('scene','function coverRect','function photoBackground'),slice('identity','function drawAvatar','function writeCard'),read('gift'),read('portable'),read('restore'),slice('share','function escPreview','function share()'),';({work,pack,unpack,loadPayload,normalizeCardInput,withStaticPreview,readEmbeddedCard})'].join('\n'),ctx2);
(async()=>{
 const {work,pack,unpack,loadPayload,normalizeCardInput,withStaticPreview,readEmbeddedCard}=api;
 work.media.avatar=await loadImage('test/fixtures/avatar.png');work.profile.show=true;
 work.letter={...work.letter,enabled:true,body:'愿你平安，抬眼有星。✨\n'.repeat(55)};
 const code=pack('avatar-note',false);assert(code.startsWith('#z7'));assert((ctx2.location.href+code).length<=1800);assert.equal(unpack(code).v.letter.body,work.letter.body);assert((await loadPayload(code)).images[0]);assert.equal(normalizeCardInput(ctx2.location.href+code),code);
 assert.throws(()=>unpack(code.slice(0,-4)+'xxxx')); 
 work.media.back=await loadImage('test/fixtures/landscape.png');work.profile.bg=5;
 assert.equal(pack('avatar-note',false),'');work.profile.bg=0;
 const token=pack('file',false);
 const poster=scratch(360,640);poster.getContext('2d').fillRect(0,0,360,640);
 const jpeg=poster.toDataURL('image/jpeg',.84),original=fs.readFileSync('dist/offline-copy.txt','utf8');
 const file=withStaticPreview(original,token,jpeg,'<img src=x onerror=alert(1)>','https://winter.example.org/#open');
 assert.equal(readEmbeddedCard(file),token);assert(file.includes('class="offlinePoster" alt="星光圣诞贺卡静态预览" src="data:image/jpeg;'));
 assert(file.includes('&lt;img src=x onerror=alert(1)&gt;'));assert(file.includes('<strong id="readerOrigin">https://winter.example.org/#open</strong>'));
 const scripts=x=>Array.from(x.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
 assert.deepEqual(scripts(file),scripts(original));
 assert(file.length<4800000);
 console.log('Compressed avatar + letter no-storage link roundtrip:',(ctx2.location.href+code).length,'chars. Tampering rejected, custom background is not silently omitted.');
 console.log('Static preview + escaped greeting, updated receiver address, embedded interactive token, identical CSP scripts verified.');
})().catch(e=>{console.error(e);process.exitCode=1});
