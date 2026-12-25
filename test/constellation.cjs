'use strict';
// Run with node --expose-gc test/constellation.cjs [duration in seconds].
const {createCanvas}=require('@napi-rs/canvas');
const fs=require('node:fs'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const read=n=>fs.readFileSync('src/'+n+'.js','utf8');
const {min,max,abs,sin,cos,exp,PI}=Math;
const {random,palettes,clamp,renderer,dimensions}=new Function(read('universe')+';return Cosmos')();
const initial=new Function(read('store').split('function freshWork')[0]+';return initial')();
const work={profile:initial(),theme:1,mode:0};
const state={...dimensions(390,844,50,25),cx:195,ty:120,rows:['Happy holidays'],textY:135,line:22,
 lod:.096,glow:.75,zoom:1,angle:.38,pitch:.02,time:0,birth:8,opening:0,S:0,M:0,
 bass:0,mid:0,high:0,hit:0,amplitude:0,waveAge:2,spectrum:new Float32Array(24)};
const eng=renderer({getContext:()=>null,cloneNode:()=>createCanvas(328,709),replaceWith(){}},()=>{});
eng.theme(1);
const sky=createCanvas(390,844);
const scratch=(w,h)=>createCanvas(w,h);
const app=read('app');
let tier=2,paused=false,stopMotion=false;
const overlay={hidden:true},document={hidden:false};
let activeCard=null,ceremony=null;
const waitingGift=()=>false;
const make=eval('(()=>{const devicePixelRatio=1;'+app.slice(app.indexOf('function ctxFor('),app.indexOf('//%scene%'))+read('journey')+';'+read('celestial').split('const fxCanvas=')[0]+';return observatory})()');
const skyFX=make(sky,random(1878));
const ctx=sky.getContext('2d');
const hash=()=>createHash('sha256').update(ctx.getImageData(0,0,390,844).data).digest('hex');
const black=hash();
work.profile.reflect=false;work.profile.frequency=0;
const samples=new Set();
for(let i=1;i<=6;i++){
 work.profile.figure=i;
 assert(skyFX.launch(state,true));assert(!skyFX.launch(state,true));
 state.time+=1.31;skyFX.render(state,true);assert.notEqual(hash(),black);samples.add(hash());
 state.time+=4;skyFX.render(state,true);assert.equal(hash(),black)
}
assert.equal(samples.size,6);
assert(skyFX.streak(state,.1,.2));state.time+=.5;skyFX.render(state,true);assert.notEqual(hash(),black);
state.time+=4;skyFX.render(state,true);assert.equal(hash(),black);
work.profile.meteors=false;assert(!skyFX.streak(state));work.profile.fireworks=false;assert(!skyFX.launch(state,true));
skyFX.wave(state,.8);state.time+=.5;skyFX.render(state,true);assert.notEqual(hash(),black);
work.profile.rings=false;skyFX.render(state,true);assert.equal(hash(),black);
console.log('6 unique shapes, cooldown, meteor, dispersal, ambient silence and ring opt-out passed');
const sampleFlight=()=>{
 skyFX.preview(state);state.time+=5.4;skyFX.render(state,true);
};
sampleFlight();assert.notEqual(hash(),black);
overlay.hidden=false;skyFX.render(state,true);assert.equal(hash(),black);
overlay.hidden=true;
for(const reason of ['photo','ritual','hidden','setting','paused','motion','gallery']){
 activeCard=reason==='photo'?{}:null;
 ceremony=reason==='ritual'?{}:null;
 document.hidden=reason==='hidden';work.profile.journey=reason!=='setting';
 paused=reason==='paused';stopMotion=reason==='motion';work.mode=reason==='gallery'?2:0;
 sampleFlight();assert.equal(hash(),black,reason)
}
work.mode=0;skyFX.reset();
console.log('Journey preview, photo / modal / letter / visibility / toggle / pause / reduced motion / memories exclusions passed');
const stamps=new Set();
for(const birth of [.75,1.5,2.4,3.3,4.6,5.4,6,8]){
 state.birth=birth;eng.draw(state);
 stamps.add(createHash('sha256').update(eng.canvas.toBuffer('image/png')).digest('hex'))
}
assert.equal(stamps.size,7);
console.log('Canvas fallback 8 samples. Same stationary particle field at 6s and 8s (fixed camera and time)');
if(!+process.argv[2])process.exit(0);
Object.assign(work.profile,{meteors:true,fireworks:true,autoFire:true,rings:true,reflect:true,frequency:100,figure:0});
const start=performance.now(),length=+process.argv[2];let output=0,frames=0;
while(performance.now()-start<length*1000){
 state.time+=1/30;state.angle+=.0035;
 state.M=(.5-.5*cos(frames/77))**3;state.S=(1-state.M)*(.5+.5*sin(frames/87))**3;
 if(frames%75===0)skyFX.launch(state,true);
 if(frames%25===0){skyFX.streak(state);skyFX.wave(state,.84,true)}
 eng.draw(state);skyFX.render(state);frames++;
 if(frames%12===0)ctx.getImageData(0,0,1,1);
 if(performance.now()-start>=output){
  global.gc?.();const {heapUsed,rss,external}=process.memoryUsage();
  console.log(output/1000,frames,...[heapUsed,rss,external].map(x=>(x/(1024*1024)).toFixed(2)));output+=15000
 }
}
console.log('Completed',frames,'frames in',Math.round((performance.now()-start)/1000),'wall seconds. Heap / RSS / external in MiB')
