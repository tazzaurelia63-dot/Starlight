'use strict';
const {createCanvas}=require('@napi-rs/canvas'),fs=require('node:fs'),assert=require('node:assert/strict');
const code=fs.readFileSync('src/journey.js','utf8');
const journey=new Function('clamp','rise',code+';return makeJourney')(
 x=>Math.min(1,Math.max(x,0)),(x,a,b)=>{const q=Math.min(1,Math.max(0,(x-a)/(b-a)));return q*q*(3-2*q)}
);
for(const seed of [0,.5,.999]){
 const j=journey(()=>seed),n=60+seed*60;
 assert(!j.update(n-.1,true,2));assert(j.update(n,true,2));assert(!j.update(n+16,true,2));
 assert(j.update(n*2,true,2));assert(!j.update(n*2,false,2));assert(!j.update(n*2,true,2));
 assert(!j.update(n*3,true,0));assert(!j.update(n*3+1,true,2));
 j.preview(n*4);assert(j.update(n*4,true,0));assert(!j.update(n*4+11,true,0));
 j.reset(0);assert(!j.update(1,true,3))
}
for(const [w,h,tier] of [[390,844,0],[1440,850,3]]){
 let seed=762;
 const j=journey(()=>((seed=seed*16807%2147483647)/2147483647));
 const f={w,h,scale:h*.51,cy:h*.56,cx:w*.34};
 const c=createCanvas(450,150),ctx=c.getContext('2d');
 j.preview(0);const ms=[];
 for(let i=0;i<241;i++){
  f.time=4.3+i*.01;
  assert(j.update(f.time,true,tier));
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#10243e';ctx.fillRect(0,0,450,150);
  ctx.translate(225-w/2,75-(h>w?.36:.136)*h);
  const start=performance.now();j.draw(ctx,f);ctx.getImageData(215,73,1,1);
  ms.push(performance.now()-start);
  if(i===120){
   assert(ctx.getImageData(0,0,450,150).data.some((x,i)=>i%4===0&&x>160));
   if(process.argv[2])fs.writeFileSync(process.argv[2]+'/journey-'+w+'.png',c.toBuffer('image/png'))
  }
 }
 ms.sort((a,b)=>a-b);console.log('Journey, tier',tier,'median / p95 ms',ms[120].toFixed(3),ms[228].toFixed(3))
}
