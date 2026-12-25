// Isolated rendering time only, excluding RAF, browser compositing, aurora, DOM and input.
const {readFileSync}=require('node:fs');
const {createCanvas}=require('@napi-rs/canvas');
const cosmic=new Function(readFileSync('src/universe.js','utf8')+';return Cosmos;')();
const cpu=cosmic.renderer({getContext(){return null},cloneNode:()=>createCanvas(390,844),replaceWith(){}},()=>{});
cpu.theme(1);
for(const [w,h,ratio,lod] of [[390,844,.84,.083],[1280,720,.75,.083],[390,844,1.04,.146]]){
 const f={...cosmic.dimensions(w,h,0,0),angle:.38,pitch:.02,lod,glow:.76,snow:.48,time:0,zoom:1,opening:0,S:0,M:0,lights:1,bloom:1,threadLight:1};
 cpu.canvas.width=Math.round(w*ratio);cpu.canvas.height=Math.round(h*ratio);
 const measure=(mode,n)=>{
  const samples=[];let particles;
  for(let i=0;i<n;i++){
   f.time+=1/60; f.angle+=.105/60;
   if(mode==='transition')f.S=(1-Math.cos(Math.PI*2*i/n))*.5;
   const a=performance.now();particles=cpu.draw(f);samples.push(performance.now()-a)
  }
  if(mode==='warm')return;
  samples.sort((a,b)=>a-b);
  const avg=samples.reduce((a,b)=>a+b)/n,p95=samples[Math.ceil(n*.95)-1];
  console.log([mode,cpu.canvas.width+'x'+cpu.canvas.height,particles,n,avg.toFixed(2),p95.toFixed(2)].join(' '))
 };
 measure('warm',36);measure('tree',180);measure('transition',180)
}
