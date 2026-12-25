// Explicit event simulation at the renderer boundary. This does not lose a physical GPU.
const fs=require('node:fs'),assert=require('node:assert/strict'),{createCanvas}=require('@napi-rs/canvas');
const cosmos=Function(fs.readFileSync('src/universe.js','utf8')+';return Cosmos')();
const events={},changes=[];
const gl=new Proxy({},{
 get(target,k){
  if(k==='getShaderParameter'||k==='getProgramParameter')return ()=>true;
  if(k==='checkFramebufferStatus')return ()=>'FRAMEBUFFER_COMPLETE';
  if(k===k.toUpperCase())return k;
  return ()=>({})
 }
});
const source={width:320,height:568,getContext:()=>gl,addEventListener:(k,f)=>events[k]=f,
 cloneNode(){const c=createCanvas(320,568);c.replaceWith=a=>assert.equal(a,source);return c},replaceWith(){}};
const eng=cosmos.renderer(source,flag=>changes.push(!!flag)),f={...cosmos.dimensions(320,568,0,20),
 M:0,S:0,pitch:.02,time:4.4,angle:.48,zoom:1,lod:.096,glow:.75,opening:0,birth:4.4};
eng.theme(1);let prevented=0;const n=eng.draw(f);assert(n>4000);
for(let i=0;i<3;i++){
 events.webglcontextlost({preventDefault(){prevented++}});
 assert(eng.cpu);assert.notEqual(eng.canvas,source);assert.equal(eng.draw(f),n);eng.theme((i+2)%5);
 events.webglcontextrestored();
 assert(!eng.cpu);assert.equal(eng.canvas,source);assert.equal(eng.draw(f),n)
}
assert.deepEqual(changes,[false,true,false,true,false,true]);assert.equal(prevented,3);
console.log('Simulated loss and recovery passed 3 times. Software frames drawn between stub WebGL calls.')
