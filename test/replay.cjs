const fs=require('fs'),dir='../src/'
const api=eval(fs.readFileSync(dir+'universe.js','utf8').replace('return {renderer,dimensions,palettes,random,clamp};','return {gpu,build,dimensions,tint,makeStrips};')+';Cosmos');
const [W=1200,H=900,level=.81,d=1,time=4,opening=0,angle=.76,M=0,S=0,theme=1,pitch=.02,birth=8,bass=0,mid=0,high=0,force=0]=process.argv.slice(2).map(Number);
let idx=0;const calls=[],constants={};
const gl=new Proxy({},{
get(target,key){
 if(key==='checkFramebufferStatus')return ()=>'GL_FRAMEBUFFER_COMPLETE'
 if(key==='getShaderParameter'||key==='getProgramParameter')return ()=>true;
 if(key==='getParameter')return ()=>128;
 if(key===key.toUpperCase())return 'GL_'+key
 return (...args)=>{
  let ret=null;if(key.startsWith('create')||key==='getUniformLocation')ret='id'+idx++;
  if(key==='bufferData'){let name='buf'+idx+'.bin';fs.writeFileSync(name,new Uint8Array(args[1].buffer));args[1]=name}
  if(key==='uniform3fv'||key==='uniform4fv')args[1]=[...args[1]];
  calls.push([key,ret,args]);return ret
 }
}
})
const c={width:Math.round(W*d),height:Math.round(H*d),getContext:()=>gl};
const cloud=api.build(),eng=api.gpu(c,cloud);
eng.set(api.tint(theme));
const layout=api.dimensions(W,H,0,0);
const f={contacts:force?1:0,forceField:Float32Array.of(.015,-.06,.13,force,...Array(12).fill(0)),...layout,cx:W*.36,snow:.49,lod:level,glow:.73+.27*level,opening,angle,pitch,time,M,S,zoom:1,birth,bass,mid,high};
let n=0;while(n*16<cloud.data.length&&cloud.data[n*16+14]<level)n++;
eng.draw(f,n);
fs.writeFileSync('trace.json',JSON.stringify({w:c.width,h:c.height,calls}))
console.log('submitted',n,'/',cloud.data.length/16,'points;',cloud.lines.length/7,'nodes in',cloud.ends.length,'strands')
