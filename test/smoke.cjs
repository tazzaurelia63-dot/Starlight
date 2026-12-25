const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {createCanvas}=require('@napi-rs/canvas');
const scripts=file=>[...fs.readFileSync(file,'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
let [,engine,main]=scripts('dist/index.html');
const [,standalone,off]=scripts('dist/offline-copy.txt');
assert.equal(standalone,engine);assert(!/\bfetch\(|\bnew Worker\(|\bXMLHttpRequest\b/.test(off));
assert(main.includes('function pack('));
const Cosmos=vm.runInNewContext(standalone+';Cosmos',{});
const sim={getContext(name){assert.equal(name,'webgl');return null},cloneNode(){return createCanvas(390,844)},replaceWith(){}};
const eng=Cosmos.renderer(sim,()=>{});assert(eng.cpu);eng.theme(1);
for(const [w,h] of [[390,844],[844,390],[1280,720]]){
 const frame={...Cosmos.dimensions(w,h,0,58),pitch:.02,time:2.4,angle:.4,zoom:1,lod:.12,glow:.85,opening:0};
 eng.canvas.width=w;eng.canvas.height=h;
 const hashes=new Set();
 for(const [S,M] of [[0,0],[1,0],[0,1]]){
  const n=eng.draw({...frame,S,M}),pix=eng.canvas.getContext('2d').getImageData(0,0,w,h).data;
  let lit=0;for(let i=3;i<pix.length;i+=4)if(pix[i]>12)lit++;
  assert(lit>500);hashes.add(crypto.createHash('sha256').update(pix).digest('hex'));
  console.log('No WebGL',w,h,S,M,n,'drawn particles,',lit,'lit pixels');
 }
 assert(hashes.size===3)
}
const controls=main.slice(main.indexOf('let tier='),main.indexOf('let awakeUntil='));
for(const cpu of [false,true]){
 const adapt=vm.runInNewContext(controls+';({preset,measure,get:()=>[tier,lodTo,nextD,ceiling]})',{max:Math.max,min:Math.min,boot:{lite:false},eng:{cpu,canvas:{}},state:{w:390,h:844},meter:{hidden:true},clamp:(a,b,c)=>Math.max(b,Math.min(a,c)),work:{quality:0,profile:{density:100}},weak:false,small:true,paused:false,stopMotion:false,devicePixelRatio:3});
 adapt.preset();
 const feed=(ms,t)=>{for(let i=0;i*ms<t;i++)adapt.measure(i*ms,ms);return adapt.get()};
 const start=feed(1000/120,3000),low=feed(55,11000),high=feed(1000/120,25000);
 console.log(cpu?'Canvas':'GPU','simulated [tier, density, DPR, detected Hz]',start,low,high);
 assert(start[3]===120&&low[1]<start[1]&&low[2]<start[2]&&low[1]<high[1]&&low[2]<high[2]);
}
