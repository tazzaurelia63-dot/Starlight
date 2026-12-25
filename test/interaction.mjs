import {readFileSync as read} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const app=read('src/app.js','utf8'),engine=read('src/universe.js','utf8');
const online=read('dist/index.html','utf8'),offline=read('dist/offline-copy.txt');
assert(online.includes('sha256-'+createHash('sha256').update(offline).digest('base64')));
assert(!/starlight-noel\.|chatgpt\.(?:site|com)|openai\.com/i.test(online));
if (online.includes('function publicRequest(')){
 assert(online.includes("connect-src 'self' https://privatebin.cc https://paste.plus;"));
 assert(!online.includes('/v4/card'));
}else assert(online.includes('/v4/card'));
assert(!offline.toString().includes('new Worker(')&&!offline.toString().includes('fetch('));
const model=vm.runInNewContext(engine.replace('return {renderer,dimensions,palettes,random,clamp};','return {build,dimensions,makeStrips,palettes};')+';Cosmos');
const cloud=model.build();assert(cloud.data.every(Number.isFinite));assert(cloud.data.length>50000*16);
assert(cloud.lines.every(Number.isFinite));
assert.equal(cloud.hist[1023],cloud.data.length/16);
let last=0;
for(let bin=0;bin<cloud.hist.length;bin++){
 const end=cloud.hist[bin]; assert(end>=last);
 for(let i=last;i<end;i++)assert.equal(Math.min(1023,Math.floor(cloud.data[i*16+14]*1024)),bin);
 last=end
}
const strips=model.makeStrips(cloud);
assert(strips.data.every(Number.isFinite));
assert(strips.sizes[2]===strips.data.length/12);
assert(strips.sizes[0]<strips.sizes[1]&&strips.sizes[1]<strips.sizes[2]);
for(const [start,end] of cloud.ends){
 assert(end>start+10);
 const a=start*7,b=(end-1)*7;
 const span=Math.hypot(cloud.lines[a+2]-cloud.lines[b+2],cloud.lines[a+1]-cloud.lines[b+1],cloud.lines[a+1]*(cloud.lines[a]-cloud.lines[b]));
 assert(span>(end-start<=14?.001:.015));
}
// Primary sprays climb slightly near the tips, separate from the winding garland.
assert(cloud.ends.every((entry,i,list)=>!i||entry[2]>=list[i-1][2]));
const sprays=cloud.ends.filter(([start,end])=>end-start===35 && Math.abs(cloud.lines[start*7+6]-.544)<.0001);
assert.equal(sprays.length,76);
assert(sprays.every(([a,b,tier])=>tier===0 && cloud.lines[(b-1)*7+1]>cloud.lines[a*7+1]*10));
const upswept=sprays.filter(([a,b])=>cloud.lines[(b-1)*7+2]>cloud.lines[(b-6)*7+2]).length;
assert(upswept>32);
console.log('Primary sprays',sprays.length,'upswept tips',upswept);
const roots=cloud.ends.filter(([start])=>cloud.lines[start*7+6]<0);
assert.equal(roots.length,18);
for(const [start,end,group] of roots){
 assert.equal(group,0);
 assert(cloud.lines[start*7+2]<-.61 && cloud.lines[(end-1)*7+2]>-.37);
}
let trunkCount=0;
for(let i=0;i<cloud.hist[122];i++)if(cloud.data[i*16+13]===7)trunkCount++;
assert(trunkCount>250);
console.log('Trunk in low LOD',roots.length,'curves and',trunkCount,'points');
assert.equal(model.palettes.length,5);
console.log('Assets verified. Particles',last,'streaks',cloud.ends.length,'vertices per LOD',strips.sizes);
for(const size of [[320,568],[390,844],[393,852],[844,390],[768,1024],[1280,720],[1440,900],[2560,1080]]){
 const s=model.dimensions(...size,0,0);assert(s.base<size[1]&&s.scale>150);
 assert(s.cy-s.scale*.52>s.by);
}
const state={birth:0,bass:0,mid:0,high:0,amplitude:0,waveAge:5,flow:0,hit:0,snow:.24,portrait:true,w:390,scale:387,time:0,M:0,S:0,angle:0,pitch:.02,zoom:1,lod:1,glow:1,opening:0};
const stub={state,environment(){},gift:{snow:true,flakes:24},photos:[],document:{hidden:false},frameId:0,requestAnimationFrame:()=>101,eng:{draw:()=>1},drawPhotos:()=>{},drawOrbits:()=>{},loaded:true,
 measure:()=>{},min:Math.min,max:Math.max,exp:Math.exp,abs:Math.abs,stopMotion:false,paused:false,dragging:false,userTracking:false,
 clamp:(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),hydrating:false,greeting(){},celestial:{render(){},wave(){},streak(){},launch(){}},$:()=>({hidden:true,parentElement:{classList:{add(){},remove(){}}}}),
 intro:0,last:0,mode:0,theta:0,speed:0,scaleTo:1,tilt:0,lodTo:1,ratio:1,nextD:1,remaining:0,particles:0};
function attachWork(env){
 env.hasVisiblePhotos=()=>env.photos.length>0;env.persistSoon=()=>{};
 env.tickStill=null;env.limitNext=0;env.awakeUntil=0;env.document.body={classList:{toggle(){}}};
 env.waitingGift=()=>false;env.isRecording=()=>false;env.afterPaint=()=>{};env.ceremony=null;env.wake=()=>{};
 env.clearTimeout=()=>{};env.setTimeout=()=>0;env.openSecret=()=>false;env.hydrating=false;env.meter={hidden:true};
 env.sin=Math.sin;env.cos=Math.cos;
 env.work={get mode(){return env.mode},get photos(){return env.photos},profile:{breadth:106,stature:100,force:83,windSky:90,stream:100,speed:100,density:100,luma:100,shine:100,ribbon:100,snow:true,flakes:24}};
 return env
}
const run=app.slice(app.indexOf('function groundTree('),app.indexOf('const state='))+'\n'+read('src/physics.js','utf8')+';'+read('src/arrival.js','utf8')+'\n'+read('src/pulse.js','utf8')+'\n'+read('src/celestial.js','utf8').split('function observatory(')[0]+'\n'+app.slice(app.indexOf('let renderHalted=false;'),app.indexOf('let userTracking=false;'));
for(const photos of [[],[{}]]){
 const env={...stub,photos,state:{...state},mode:2,stopMotion:true,intro:1};
 const tick=vm.runInNewContext(run+';animate',attachWork(env));tick(120);
 assert(Math.abs(env.state.zoom-(photos.length?1:390*.624/387))<.0001);
}
for(const hz of [30,60,90,120,144,240]){
 const env={...stub,document:{hidden:false},state:{...state}},tick=vm.runInNewContext(run+';animate',attachWork(env));
 for(let i=0;i<=2*hz;i++)tick(100+i*1000/hz);
 assert(Math.abs(env.theta-.21)<1e-6);assert(Math.abs(env.state.time-2)<1e-6);
 assert(Math.abs(env.state.birth-2)<1e-6);
 env.mode=1;
 for(let i=1;i<=hz;i++)tick(2100+i*1000/hz);
 assert(Math.abs(env.state.S-(1-Math.exp(-3.04)))<1e-6);
 env.document.hidden=true;const clock=env.state.time;tick(4100);assert.equal(env.state.time,clock);
 console.log(hz+' Hz simulated timestamp input. 2 s yaw target 0.210 rad, 1 s morph',env.state.S.toFixed(5),'hidden clock paused');
}

for(const hz of [30,60,90,120,144,240]){
 const events=[],env={...stub,document:{hidden:false},state:{...state},celestial:{wave(){events.push('wave')},streak(){events.push('meteor')},launch(){events.push('firework')},render(){}}};
 const tick=vm.runInNewContext(run+';animate',attachWork(env));
 for(let i=0;i<=9*hz;i++)tick(100+i*1000/hz);
 assert.deepEqual(events,['wave','meteor','firework']);assert.equal(env.state.birth,8);assert.equal(env.intro,1);
}
console.log('8s entry event order passed at all 6 simulated cadences');
// Synthetic motion landmarks only. This does not test real image recognition.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const test={...stub,overlay:{hidden:true},activeCard:null,label(){},clamp};
test.changeMode=i=>{test.mode=i};
test.viewer=()=>{test.activeCard=true};
test.dismiss=()=>{test.activeCard=null};
test.zoom=v=>{test.scaleTo=v};
const identify=vm.runInNewContext(app.slice(app.indexOf('function identify('),app.indexOf('async function startHands'))+';identify',attachWork(test));
function hand(type,x=.55){
 const h=Array.from({length:21},()=>({x,y:.46}));
 h[0]={x,y:.74};h[9]={x,y:.52};
 for(const tip of [8,12,16,20]){h[tip]={x,y:type==='fist'?.62:.22}}
 h[4]=type==='pinch'?{x:x+.03,y:.22}:{x:x-.2,y:.58};
 return h
}
const a={aspect:1,seen:0};
identify(a,[hand('open')],0);identify(a,[hand('open')],110);assert.equal(test.mode,0);
identify(a,[hand('open')],280);assert.equal(test.mode,1);
identify(a,[hand('fist')],320);identify(a,[hand('fist')],602);assert.equal(test.mode,0);
identify(a,[hand('pinch')],650);identify(a,[hand('pinch')],800);assert.equal(test.mode,2);
identify(a,[hand('pinch')],960);assert.equal(test.activeCard,null);
identify(a,[],1490);identify(a,[hand('pinch')],1550);identify(a,[hand('pinch')],1685);assert(test.activeCard);
test.dismiss();
identify(a,[hand('open',.47)],1800);identify(a,[hand('open',.40)],1880);assert(test.theta>0);
identify(a,[hand('open',.28),hand('open',.68)],1920);
identify(a,[hand('open',.22),hand('open',.78)],2000);assert(test.scaleTo>1);
console.log('Synthetic landmarks passed dwell, open, fist, pinch, horizontal, dual-hand zoom');
const input={...stub,photoHit:()=>-1,state:{scale:460},overlay:{hidden:true},clamp,touch:{addEventListener(){},setPointerCapture(){}},isClean:()=>false};
vm.runInNewContext(read('src/physics.js','utf8')+';'+app.slice(app.indexOf('function zoom(z)'),app.indexOf('function toggleMeter()')),attachWork(input));
const point=(id,x,y,timeStamp)=>({pointerId:id,button:0,clientX:x,clientY:y,timeStamp});
input.touch.onpointerdown(point(1,20,320,100));
input.touch.onpointermove(point(1,131,310,145));assert(input.theta>0&&input.speed>0);
input.touch.onpointerdown(point(2,280,310,160));input.touch.onpointermove(point(2,335,310,230));assert(input.scaleTo>1.2);
input.touch.onpointerup(point(2,335,310,240));input.touch.onpointerup(point(1,131,310,260));
assert.equal(input.dragging,false);
let streaks=0;
Object.assign(input.state,{w:390,h:844,cx:195,cy:453,zoom:1,birth:8,pitch:.02,S:0,M:0,time:9});
input.work.profile.meteors=true;input.celestial={streak(){streaks++}};
input.touch.onpointerdown(point(1,57,188,300));input.touch.onpointerup(point(1,57,188,320));assert.equal(streaks,1);
input.touch.onpointerdown(point(1,190,456,330));input.touch.onpointerup(point(1,190,456,340));assert.equal(streaks,1);
console.log('Simulated sky and tree hit test, single pointer drag and two-pointer pinch passed');



const modelAsset=await import('../dist/vision/model.js'),wasmAsset=await import('../dist/vision/runtime.js');
assert(WebAssembly.validate(await wasmAsset.bytes()));
assert.equal(createHash('sha256').update(await modelAsset.bytes()).digest('hex'),'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1');
console.log('Gesture model and WebAssembly integrity passed');
