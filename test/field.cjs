const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=n=>fs.readFileSync('src/'+n+'.js','utf8');
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),{cos,sin,max,min,exp,abs,PI}=Math;
const env={sin,cos,clamp,min,max,exp,abs,PI,stopMotion:false,paused:false,work:{profile:{force:100,breadth:106,stature:100,windSky:100,stream:100},mode:0}};
const field=vm.runInNewContext(read('physics')+';({advanceField,projectTouch,impulse,wells,endPull})',env);
const f={cx:210,cy:319,scale:350,zoom:1,pitch:.02,time:11,mid:0,S:0,M:0,birth:8};
assert.equal(field.projectTouch(f,1,2),null);
const hit=field.projectTouch(f,247,369);assert(hit&&hit.z>0);
const k=4.6*350/(4.6-hit.z);
assert(abs(f.cx+hit.x*k-247)<.5);assert(abs(f.cy-(hit.y+hit.z*(f.pitch-.105))*k-369)<.5);
const high=[];
for(const hz of [30,60,90,120,144]){
 let peak=0,bounce=0;
 const push=field.impulse(hit,1.86);
 for(let i=0;i<hz*2;i++){
  field.advanceField(f,1/hz);
  peak=max(peak,push.d);bounce=min(bounce,push.d)
 }
 assert(peak>.07&&peak<.13&&bounce<0);assert(!push.active);
 high.push(peak)
}
assert(max(...high)-min(...high)<.005);
const attract=field.impulse(hit,-.35,true);
for(let i=0;i<240;i++)field.advanceField(f,1/120);
assert(attract.d<-.14);
attract.hold=false;attract.dest=0;attract.age=0;
for(let i=0;i<300;i++){field.impulse(hit,1.9);field.advanceField(f,.015);assert(f.contacts<=4&&f.forceField.every(Number.isFinite))}
env.stopMotion=true;field.advanceField(f,.016);assert.equal(f.contacts,0);
console.log('3D projection, damped impulse, attraction, release, multi-contact bound. Peak displacement',high.map(x=>x.toFixed(4)));
const bindings={...env,location:new URL('https://example.org'),document:{documentElement:{hasAttribute:()=>false},addEventListener(){}},window:{addEventListener(){}},defaultWish:'test',cleanText:(s,n)=>Array.from(s).slice(0,n).join(''),TextDecoder,TextEncoder,btoa,atob,Blob};
const {safeProfile,safeLetter,readEmbeddedCard,unpack,artData}=vm.runInNewContext([read('store'),read('gift'),read('creator'),read('restore'),';({safeProfile,safeLetter,readEmbeddedCard,unpack,artData})'].join('\n'),bindings);
const options=safeProfile({force:900,stature:-6,beacon:'a',grain:Infinity,profile:null,bands:8,tintSky:'invalid',stream:-30});
assert.equal(options.force,150);assert.equal(options.bands,3);assert.equal(options.stature,70);assert.equal(options.stream,0);assert.equal(options.tintSky,'');assert.equal(options.grain,100);
const text=safeLetter({subject:'<b>ignored</b>',body:'云'.repeat(9999),egg:23,date:'xxx',photo:42,color:'#eee;'});
assert.equal(text.body.length,1500);assert.equal(text.color,'');assert.equal(text.date,'');assert.equal(text.photo,-1);for(let i=0;i<12;i++)assert.equal(safeLetter({photo:i}).photo,i);
const style=artData();assert(!style.profile.nick&&!style.profile.letter&&!style.profile.photo&&!style.profile.track);
assert.throws(()=>unpack('#s4x'));assert.throws(()=>unpack('#p4'));
if(process.argv[2]){
 const {a,b,cards,v,options}=unpack(readEmbeddedCard(fs.readFileSync(process.argv[2],'utf8')));
 assert(a&&v.v===4&&v.fx===5);assert.equal(options.volume,v.g.volume);assert.equal(options.luma,v.g.luma);assert.equal(options.reflect,v.g.reflect);
 console.log('Private v5 file parsed without execution. Avatar present. Options preserved.')
}
console.log('Bounded option schema, preset privacy and length checks passed.')
