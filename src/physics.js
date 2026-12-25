// Four compact world-space impulses. Spring displacement is integrated once
// per field centre, then sampled at each vertex with a compact radial kernel.
const wells=Array.from({length:4},()=>({active:false,x:0,y:0,z:0,age:0,v:0,d:0,dest:0,hold:false}));
const vectors=new Float32Array(16);
let pointerMode='',pull=null,holdJob=0,lastBurst=-9,traceAt=0,twice=null;
function tipY(f){return f.cy-f.scale*f.zoom*(1.118*((f.art?.stature??100)*.01)-.619)}
function onStar(x,y){
 return work.mode===0&&Math.hypot(x-state.cx,y-tipY(state))<clamp(state.scale*state.zoom*.061,22,54)
}
function projectTouch(f,px,py){
 const sc=f.scale*f.zoom;
 if(!sc||f.birth<4.52||work.mode!==0||f.M+f.S>.18)return null;
 const sx=(px-f.cx)/sc,sy=(f.cy-py)/sc,tilt=f.pitch-.105;
 let z=0,x=sx,y=sy;
 // Intersect the camera ray and an approximation of the visible crown.
 for(let i=0;i<3;i++){
  const local=(y+.619)*100/work.profile.stature-.619;
  const radius=(local<-.437?.052:max(.025,(.5-local)*.421))*work.profile.breadth*.01;
  z=Math.sqrt(max(0,radius*radius-x*x))*.65;
  x=sx*(1-z/4.6);y=sy*(1-z/4.6)-z*tilt
 }
 const h=(y+.619)*100/work.profile.stature-.619;
 if(h>.57||h<-.67||abs(x)>(h<-.46?.102:.051+(.5-h)*.485*work.profile.breadth*.01))return null;
 return {x,y,z}
}
function impulse(p,amount,grab=false){
 const k=work.profile.force*.01;
 if(!p||stopMotion||paused||!k)return null;
 let node=null;
 for(const w of wells){if(!w.active){node=w;break}if(!w.hold&&(!node||w.age>node.age))node=w}
 if(!node)return null;
 Object.assign(node,p,{age:0,v:amount*k,d:0,active:true,hold:grab,dest:grab?-.146*k:0});
 return node
}
function endPull(){
 clearTimeout(holdJob);
 if(pull){pull.hold=false;pull.dest=0;pull.age=0;pull=null}
}
function beginGesture(e){
 const point=projectTouch(state,e.clientX,e.clientY);
 endPull();pointerMode=point?'test':'turn';
 if(point){
  impulse(point,1.86);
  holdJob=setTimeout(()=>{
   if(points.size!==1||moved||pointerMode!=='test'||paused||stopMotion)return;
   pull=impulse(point,-.35,true);if(pull)pointerMode='pull'
  },435)
 }
}
function brush(e){
 if(!moved)return false;
 if(pointerMode==='test'){
  endPull();
  pointerMode=(e.shiftKey||abs(e.clientY-y0)>abs(e.clientX-x0)*.86)?'brush':'turn'
 }
 if(pointerMode==='brush'||pointerMode==='pull'){
  const p=projectTouch(state,e.clientX,e.clientY);
  if(pull&&p){pull.x=p.x;pull.y=p.y;pull.z=p.z}
  else if(p&&e.timeStamp-traceAt>68){impulse(p,1.75);traceAt=e.timeStamp}
  return true
 }
 return false
}
function tapStar(e){
 const x=e.clientX,y=e.clientY;
 if(onStar(x,y)){
  state.spark=1;
  if(openSecret())return true
 }
 const p=projectTouch(state,x,y);
 if(!p)return false;
 if(twice&&e.timeStamp-twice.t<330&&Math.hypot(x-twice.x,y-twice.y)<33){
  if(state.time-lastBurst>.37){
   impulse(p,3.5);lastBurst=state.time;state.spark=.72;
   celestial.wave(state,.61)
  }
  twice=null
 }else twice={x,y,t:e.timeStamp};
 return true
}
function advanceField(f,dt){
 const p=f.art=work.profile,still=stopMotion||paused;
 f.streamClock=(f.streamClock||0)+(still?0:dt*(1+.63*f.mid)*p.stream*.01);
 f.skyClock=(f.skyClock||0)+(still?0:dt*p.windSky*.01);
 f.spark=still?0:(f.spark||0)*exp(-dt*2.97);
 f.illume=still?0:(f.illume||0)*exp(-dt*3.5);
 f.flashSide=f.flashSide||0;
 let count=0;
 for(const w of wells){
  if(!w.active)continue;
  if(still||work.mode!==0||!p.force){w.active=false;continue}
  let t=min(dt,.126);
  while(t>.000001){
   const h=min(1/120,t);
   const a=(w.dest-w.d)*137-w.v*10.9;
   w.v+=h*a;w.d=clamp(w.d+w.v*h,-.21,.243);t-=h
  }
  w.age+=dt;
  if(!w.hold&&w.age>1.36){w.active=false;continue}
  const k=count++*4;
  vectors[k]=w.x;vectors[k+1]=w.y;vectors[k+2]=w.z;vectors[k+3]=w.d
 }
 f.contacts=count;f.forceField=vectors;
 f.fxCost=min(1,count*.17+(p.reflect?.24:0)+(f.amplitude||0)*.32+(f.birth<6?.4:0)+(f.illume||0));
}
function causticRipples(c,f,col,scale){
 for(const w of wells){
  if(!w.active)continue;
  const d=scale*4.6/(4.6-w.z),x=f.cx+d*w.x,y=f.cy-d*(w.y+(f.pitch-.105)*w.z);
  const t=min(1,w.age),u=w.hold?1-t%1:t;
  const radius=d*.188*(w.hold?.31+.06*sin(f.time*4):u*(1.7-.7*u));
  const alpha=w.hold?.52:(1-t)**2;
  if(alpha<.004)continue;
  c.globalAlpha=.46*alpha;c.strokeStyle=col[3];c.lineWidth=.96;c.beginPath();c.arc(x,y,radius,0,2*PI);c.stroke();
  aura(c,x,y,.088*d,.088*d,col[3],.24*alpha);
  const n=tier>1?46:22;
  c.fillStyle=col[5];
  for(let j=0;j<n;j++){
   const angle=j*2.39996+f.time*(w.hold?-1.3:.19),r=radius*(.45+.69*(j%13)/13);
   c.globalAlpha=alpha*(.53+.42*sin(angle*11));
   c.fillRect(x+r*cos(angle),y+r*sin(angle),j%5?1.1:2,1.42)
  }
 }
}
