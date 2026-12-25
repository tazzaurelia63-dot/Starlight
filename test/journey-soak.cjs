'use strict';
// Small layer only. Clear and read one pixel per frame to flush the native raster queue.
const {createCanvas}=require('@napi-rs/canvas'), fs=require('node:fs');
const ctx=createCanvas(390,844).getContext('2d'),f={w:390,h:844,scale:414,cy:462,cx:195,time:0};
const clamp=x=>Math.max(0,Math.min(1,x));
let seed=6;
const make=new Function('clamp','rise',fs.readFileSync('src/journey.js','utf8')+';return makeJourney')(
 clamp,(x,a,b)=>{const q=clamp((x-a)/(b-a));return q*q*(3-2*q)}
);
const j=make(()=>((seed=seed*16807%2147483647)/2147483647));
let draws=0;
for(let i=0;i<20000;i++){
 f.time=i/60;
 if(i%660===0)j.preview(f.time);
 ctx.clearRect(0,0,390,844);
 if(j.update(f.time,true,2)){j.draw(ctx,f);draws++}
 ctx.getImageData(0,0,1,1);
 if((i+1)%2500===0){
  global.gc?.();
  const {heapUsed,rss,external}=process.memoryUsage();
  console.log(draws,...[heapUsed,rss,external].map(x=>(x/1048576).toFixed(2)))
 }
}
console.log('Journey layer only. Frames / heap / RSS / external in MiB. Node native Canvas, no browser GPU.')
