'use strict';
// The same polar coordinates feed the GPU and the software rasterizer.
// One world unit is approximately one tree height. Positive Z faces the viewer.
const Cosmos=(()=>{
const pi=Math.PI,tau=pi*2,{sin,cos,sqrt,pow,abs,min,max,floor}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(b,x));
function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
const palettes=[
 ['经典圣诞','#197759','#38c69a','#b4ffe4','#ffc56a','#fff2c8',0],
 ['冰蓝星河','#355a9e','#589eee','#a3d7ff','#7bbbff','#edf6ff',47],
 ['浪漫星夜','#834d92','#df9bff','#ffe6fb','#ffacb1','#ffe4cf',145],
 ['奢华金色','#755021','#e2a64b','#ffe7a6','#ffa62f','#fff1bd',-95],
 ['极光之境','#1c8998','#46f5cd','#a7ffff','#b790ff','#ffd3ff',22]
];
function tint(i){
 const p=palettes[i];
 return new Float32Array([p[1],p[2],p[3],p[4],p[5],i===1?'#b9aff8':p[2],'#ffffff']
  .reduce((rgb,hex)=>{for(const n of [1,3,5])rgb.push(parseInt(hex.slice(n,n+2),16)/255);return rgb},[]))
}
function dimensions(w,h,top,bottom){
 const portrait=w<=760&&h>=w,short=h<=550&&w>h,tablet=w>760&&w<1120;
 let title,ty;
 if(portrait){
  title=min(w*.128,h*.062);ty=top+55+(h-top-bottom)*.066;
 }else if(short){
  title=min(h*.085,w*.052);ty=top+max(w<765?60:25,h*.087)
 }else{
  title=min(h*.071,w*.058);ty=top+(tablet?max(100,h*.103):h*.076)
 }
 const by=ty+title*.92;
 const tip=by+max(short?23:33,h*(portrait?.076:.072));
 const floorY=portrait?h-bottom-147:short?h-65-bottom:h-max(94,h*.119)-bottom;
 const maxHeight=(floorY-tip)/1.116;
 const scale=max(55,min(maxHeight,w*(portrait?.995:.90)));
 const cy=(floorY+tip)*.5-.064*scale;
 return {w,h,portrait,short,title,ty,by,scale,cy,base:cy+.619*scale}
}
function build(){
 const r=random(351257),s=()=>r()-.5,n=()=>s()+s()+s();
 // Counting-sort by visibility rank. A quality change moves the end
 // of one draw range. The line mesh has independent quality levels.
 const stride=16,N=96000,src=new Float32Array(N*stride),hist=new Uint32Array(1024);
 let count=0;
 function add(a,rad,y,id,size,energy,kind=0,rank=r(),seed=r()){
  const i=(count++)*stride;
  src[i]=a;src[i+1]=rad;src[i+2]=y;
  // Two more positions, one in each destination, for every mote.
  const R=pow(r(),.68)*1.7,ang=R*4.56+floor(r()*4)*pi/2+n()*(.15+.07*R);
  const X=R*cos(ang)+n()*.074,Y=R*sin(ang),Z=n()*(.066+.118*R),Y1=Y*.42-Z*.91;
  src[i+3]=X*.91-Y1*.414;src[i+4]=Y1*.91+X*.414;src[i+5]=Y*.91+Z*.42;
  if(r()<.27){src[i+3]=s()*3.74;src[i+4]=s()*2.34;src[i+5]=s()*3.4}
  const t=r()*tau,mx=cos(t)*(.73+n()*.065);
  src[i+6]=mx;src[i+7]=.179*sin(t)+.159*mx*(r()<.5?1:-1)+n()*.02;src[i+8]=.64*sin(t);
  if(r()<.46){
   src[i+6]=.603*pow(sin(t),3)+n()*.014;
   src[i+7]=(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))*.032+n()*.014+.073;
   src[i+8]=-.12+n()*.19
  }
  if(r()<.24){src[i+6]=s()*2;src[i+7]=s()*1.3;src[i+8]=s()*1.6}
  src[i+9]=id;src[i+10]=size;src[i+11]=energy;src[i+12]=seed;
  src[i+13]=kind;src[i+14]=rank;src[i+15]=r();
  hist[min(1023,src[i+14]*1024|0)]++
 }
 const radius=t=>.003+.413*pow(max(.0001,t),1.07);
 const ripple=(a,t)=>1+.024*sin(a*3-t*8)+.026*sin(a*2+12*t)+.018*cos(a*5+7*t);
 const color=()=>r()<.105?5:r()<.17?3:r()<.37?2:1;
 const mesh=[],ends=[];
 // Swept light streams separate and gather around a deforming envelope.
 // The side streams are short open arcs, not closed horizontal loops.
 function filament(family,layer,group){
  const hero=family===0,crossing=family===1;
  const t0=hero?.006:crossing?.04+r()*.28:r()*.885+.046;
  const dt=hero?.99:crossing?.96-t0:min(1-t0,.075+r()*.29);
  const a0=hero?1.0:crossing?2.05+layer*.75:r()*tau;
  const turns=hero?3.12:crossing?-2.05*dt:(.21+r()*.86)*(r()<.21?-1:1);
  const phase=r()*tau;
  const lane=hero?(layer%2?1:-1)*Math.ceil(layer/2):0;
  const lead=hero&&lane===0;
  const spread=hero?lane*.007:crossing?s()*.063:s()*.101;
  const flux=lead?.67:hero?.35/(1+.17*abs(lane)):crossing?.13+r()*.10:.11+r()*.21;
  const hue=lead?4:hero?(layer%4===0?5:layer%3===0?1:layer%2?2:3):color();
  const steps=Math.ceil(abs(turns)*(hero?168:110)*(hero?1:(.44+t0*.87)))+16;
  const inclination=crossing?.045:hero?.024:.029;
  const first=mesh.length/7;
  for(let j=0;j<=steps;j++){
   const u=j/steps,v=t0+dt*u;
   const wave=hero?sin(v*17.7+.2):sin(u*6.2+phase);
   const a=a0+tau*turns*u+(hero?.39*sin(11.7*v)+.18*cos(24*v):.2*wave)+spread*3.3*wave;
   const bend=sin(a*1.34+v*5+(hero?.6:phase));
   const t=clamp(v+inclination*(.24+v)*sin(pi*u)*bend+spread*sin(v*21+phase)*sin(pi*u)*.37,.002,1.028);
   const rr=radius(t)*(ripple(a,t)+(hero?-.135:crossing?-.215:-.28)+spread*(1+wave)+.077*bend);
   const y=.488-t*.91+spread*(.29+.32*wave)*sin(pi*u);
   const taper=pow(max(0,sin(pi*u)),hero?.46:.91);
   const fire=flux*taper*(hero?.76+.24*sin(v*48+phase):.74+.25*sin(phase+7*u));
   mesh.push(a,rr,y,fire,phase,hue,40*(family+1)+u*abs(turns)*tau);
   const grains=hero?(lead?4:1):r()<.54?1:0;
   for(let k=0;k<grains;k++){
    const p=r(),st=.0018+.017*p**4+.006*(1-taper);
    const h=r()<.13?5:r()<.38?hue:color();
    add(a+s()*.055,rr+n()*st,y+n()*st,h,.66+r()**2*1.53,(.17+.54*r())*(.63+fire)*(.61+.39*taper),0,r()*(lead?.75:1))
   }
   if(r()<(lead?.19:hero?.035:.024)*(.36+v)*taper){
    const hot=r()>.941;
    add(a,rr+n()*.002,y+n()*.002,r()<.32?4:color(),hot?3.6+r()*2.1:1.85+r()*1.9,.69+.53*r(),hot?2:1,r()*.38)
   }
  }
  ends.push([first,mesh.length/7,group])
 }
 for(let group=0;group<3;group++){
  for(let l=group===0?0:group===1?5:9;l<[5,9,13][group];l++)filament(0,l,group);
  for(let l=0;l<2;l++)filament(1,l+group*2,group);
  for(let l=0;l<[9,13,16][group];l++)filament(2,l,group)
 }
 // A drooping leader with overlapping fans of finer sprays. Store each
 // sample in cylindrical coordinates so that all modes use the same cloud.
 const boughs=[];
 function bough(az,base,tip,R,small=false){
  const bend=s()*.42,fall=base-tip,hook=(.013+R*(.128+r()*.12))*(small?.55:1);
  const hue=r()<.22?3:r()<.55?1:2;
  const light=(small?.65:1)*(.895+.38*r())*(.68+.47*min(1,R/.184)),phase=r()*tau;
  const reach=R/.4,scale=.47+.53*reach;
  const axis=u=>az+bend*u+.027*sin(u*6.8+phase);
  const height=u=>base-fall*(u*(1.57-.57*u))+hook*(u**4.5-u)+.007*sin(u*6+phase)*u;
  // Scattered, dimmer grains in the core, cool white highlights at the ends.
  function needle(a,rad,y,u,power=1,mist=1){
   const v=r(),hot=v<.0028,lit=v<.025,bright=(.21+.87*u)*(.91+.16*sin(phase+u*14)+.082*cos(u*29+az));
   const snow=r()<.38?(u>.95?4:u<.62?0:hue):color(),fuzz=(.00255+r()**3*.015)*scale*mist;
   const w=lit?hot?3.32+r()*2.3:1.84+r()**2*2.21:.79+r()**2.65*1.96;
   const l=light*power*bright*(lit?.68+r()*.66:.29+r()*.71);
   add(a+n()*fuzz/max(.015,rad),rad+n()*fuzz,y+n()*fuzz,snow,w,l,hot?2:lit?1:0,r()*(lit?.405:1))
  }
  if(!small){
   const first=mesh.length/7;
   for(let j=0;j<=34;j++){
    const u=.068+.93*j/34;
    mesh.push(axis(u),R*u,height(u),light*.34*sin(pi*u)*(.25+u),phase,hue,u*8)
   }
   boughs.push([first,mesh.length/7,0])
  }
  const count=Math.round(76*scale*(small?.52:1));
  for(let j=0;j<count;j++){
   const u=.045+.955*r();
   needle(axis(u),R*u,height(u),u,.88,.8)
  }
  // Secondary sprays open to either side, narrowing towards the tip.
  const twigs=Math.round((small?13:23)*scale);
  for(let j=0;j<twigs;j++){
   const side=j%2?1:-1;
   const start=.134+.808*(j+r())/twigs;
   const length=(.238+.12*r())*(1.2-.83*start)*min(1,(1.07-start)*5.6);
   const reachY=(.009+r()*.047)*scale*(r()<.225?-.76:1);
   const wide=length*(.47+.57*r()),wave=s()*.035*scale;
   const gleam=.57+r()*.8;
   const nPts=Math.round((20+reach*12)*(small?.61:1));
   if(!small && (j%4===0||j%4===3)){
    const first=mesh.length/7;
    for(let k=0;k<=12;k++){
     const v=k/12,u=start+length*v,x=R*u,z=R*side*wide*v*(.77+.23*v);
     const y=height(min(1,u))+reachY*v*(.43+.57*v)+wave*sin(pi*v);
     const a=axis(start+(u-start)*.64)+Math.atan2(z,x);
     mesh.push(a,sqrt(x*x+z*z),y,light*gleam*.323*sin(pi*v),phase+j,hue,1+v*2.6)
    }
    // Interleave frost detail through the three draw prefixes.
    const group=(Math.floor(phase*10)+Math.floor(j/4)+(j%4?1:0))%3;
    boughs.push([first,mesh.length/7,group])
   }
   for(let k=0;k<nPts;k++){
    const v=(k+r())/nPts,fan=v*.77+.23*v*v;
    const tuft=k%4===0?0:s()*(1-v)*.56;
    const u=start+length*(v+abs(tuft)*.36);
    const x=R*u,z=R*side*wide*(fan+tuft);
    const y=height(min(1,u)) +reachY*(.43*v+.57*v*v)+wave*sin(pi*v)+abs(tuft)*scale*.049;
    needle(axis(start+(u-start)*.64)+Math.atan2(z,x),sqrt(x*x+z*z),y,min(1,.19+u*.68+.32*v),gleam,.84)
   }
  }
  if(!small){
   const tipY=height(1),a=axis(1);
   for(let k=0;k<14;k++)needle(a,R,tipY,1,.75,1.15);
   const flash=r()<.25;
   add(a,R,tipY,r()<.75?4:2,flash?4.6:2.98,.78+.44*r(),flash?2:1,r()*.144)
  }
 }
 // Irregular fans of different lengths. Small, recessed boughs bridge gaps
 // near the trunk without filling in the silhouette between the long tips.
 const fans=[
  [.48,.419,.052,6],[.43,.35,.108,7],[.364,.249,.166,8],
  [.254,.132,.226,9],[.164,.023,.278,10],[.054,-.104,.329,11],
  [-.064,-.245,.382,12],[-.202,-.408,.437,13]
 ];
 for(let i=0;i<fans.length;i++){
  const [base,tip,extent,number]=fans[i],start=i*2.399963+.43*r();
  for(let j=0;j<number;j++){
   const a=start+(j+s()*.35)*tau/number;
   const d=extent/.42,yr=s()*(.025+.025*d)+.009*sin(a*3+i);
   const length=extent*(.915+.146*r()+.049*sin(2*a-i*.7));
   bough(a,base+s()*.037,tip+yr,length);
   if(j%2===0)bough(a+pi/number,base-.046,tip-.053+s()*.067,extent*(.51+.29*r()),true)
  }
 }
 ends.push(...boughs);
 ends.sort((a,b)=>a[2]-b[2]);
 for(let i=0;i<1550;i++){
  const y=.493-r()*.833,a=r()*tau;
  add(a,(.48-y)*(.066+n()*.062)+.005,y,color(),.91+r()*1.3,.14+.33*r())
 }
 for(let i=0;i<1500;i++){
  const a=r()*tau,rr=pow(r(),.82)*.39;
  add(a,rr,-.612+n()*.009,color(),.83+r()**4*1.9,(.13+.43*r())*(1-rr*2.3),3,r())
 }
 for(let i=0;i<1050;i++){
  const t=r(),a=r()*tau,rr=radius(t)+.027+pow(r(),2.15)*.39;
  add(a,rr,.54-1.15*t,color(),.71+r()**3*2.9,.23+r()*.57,4,r()*.87)
 }
 for(let i=0;i<720;i++){
  const d=r()**3;
  add(r(),r(),d,i%12?2:5,.88+1.2*r()+d*3,(.11+r()*.42)*(1-.59*d),5,r()*.67)
 }
 // Travelling highlights carry a tapered tail along the primary strand.
 // The tail is parameterized by elapsed time so that it crosses the far
 // side at the same altitude and radius in both renderers.
 for(let k=0;k<27;k++){
  const birth=r(),v=.044+.039*r(),lane=s()*.013,rank=r()*.11,hue=k%5===0?5:k%2===0?2:3;
  for(let j=0;j<23;j++){
   const q=j/23;
   add(birth,v,q,hue,j===0?4.2:1.7-.69*q,(j===0?1.52:.51)*(1-q)**2,6,rank+q*.24,lane+.5)
  }
 }
 // Short, tapered trunk. Negative travel runs from the roots into the
 // canopy. Keep these fine strands in the lowest LOD prefix as well.
 const trunks=[];
 for(let j=0;j<18;j++){
  const first=mesh.length/7,phi=j*2.399963,phase=phi%tau;
  const hue=j%5===0?4:j%3===0?2:j%2===0?3:1;
  const depth=.54+.45*r(),twist=(j%4===0?-1:1)*(.7+1.07*r());
  const root=.024+.066*r(),fork=.031+.072*r();
  for(let k=0;k<=80;k++){
   const u=k/80,tip=u**4,foot=(1-u)**8;
   const a=phi+twist*u+.15*sin(phase+u*4);
   const rr=depth*(.033-.006*u+.003*sin(phase+7*u))+root*foot+fork*tip;
   const y=-.616+.274*u-.009*foot;
   const core=1+(.24+.26*(1-depth))*sin(Math.PI*u);
   const b=core*(.255+.09*sin(phi+u*7))*clamp(u*18)*clamp((1-u)*3.16);
   mesh.push(a,rr,y,b,phase,hue,-11.1+9.6*u);
   for(let k=0;k<2;k++){
    const dust=r()<.64,off=dust?.008:.018;
    add(a+n()*.16,rr+n()*off,y+n()*.006,
     r()<.65?hue:color(),dust?.81+r()*.94:1.13+r()**3*2.24,
     (.38+r()*.74)*b*2.4,7,r()*(dust?.88:.57))
   }
  }
  trunks.push([first,mesh.length/7,0])
 }
 ends.unshift(...trunks);
 // Secondary icy tips, derived from the actual sweeps. No solid cone
 // underneath. At low quality keep the leaders and drop this fine frost.
 for(const [a,b] of boughs){
  if(b-a!==35||abs(mesh[a*7+6]-.544)>.00001)continue;
  for(let k=0;k<74;k++){
   const u=1-r()**1.42*.88,i=(a+floor(u*(b-a-1)))*7;
   const spread=.002+mesh[i+1]*.041*(1.25-u);
   add(mesh[i]+n()*.075,mesh[i+1]+n()*spread,mesh[i+2]+n()*spread+.003,
       k%17===0?4:k%7===0?5:2,.73+r()*.91,(.15+u*.36)*(.42+r()),0,.33+r()*.67)
  }
 }
 // Interleaved tertiary tufts, clustered on actual parent boughs. The
 // attenuated cores and discontinuous tips leave pockets of sky between fans.
 for(const [first,end] of boughs){
  if(end-first!==35)continue;
  for(let m=0;m<7;m++){
   const i=(first+12+floor(r()*19))*7,a=mesh[i],rr=mesh[i+1],y=mesh[i+2];
   const side=m%2?-1:1,d=.023+.083*rr,span=.034+r()*.094,fade=.62+r()*.63;
   for(let k=0;k<21;k++){
    const v=r(),spray=.002+n()*.005,outer=v>.78;
    add(a+side*v*span+n()*.021,rr+v*d*.83+spray,y+d*(v*.57-.34*sin(v*pi))+n()*.004,
        outer?2:k%4===0?5:1,.81+r()**2*1.44,(.18+.42*v)*fade,0,r()*.96)
   }
  }
 }
 for(let j=0;j<840;j++){
  const a=r()*tau,rr=.145*r()**1.85;
  add(a,rr,-.618+.017*expRoot(rr)+n()*.004,j%5===0?4:2,.87+r(),(.12+.44*r())*(1-rr*5),3,r()*.76)
 }
 function expRoot(r){return 1/(1+37*r)}
 if(count>N)throw Error('Point budget exceeded: '+count);
 let sum=0;
 for(let i=0;i<hist.length;i++){let n=hist[i];hist[i]=sum;sum+=n}
 const data=new Float32Array(sum*stride);
 for(let i=0;i<sum*stride;i+=stride){
  const dst=hist[min(1023,src[i+14]*1024|0)]++*stride;
  for(let j=0;j<stride;j++)data[dst+j]=src[i+j]
 }
 return {data,hist,lines:new Float32Array(mesh),ends}
}

// Additive linear-light accumulation, downsampled bloom, and a soft
// highlight shoulder. All geometry is uploaded only during initialization.
const projection=`
precision highp float;
uniform vec2 viewport,spin,mixState;
uniform vec3 colors[7];
uniform vec4 touchField[4],canopy,cord,optics;
uniform float touchCount;
uniform float birth,echoLag,bass,midBand,treble,rippleAge,flow;
uniform float clock,scale,center,lod,glow,pitch,opening,yaw,originX,snow,lights,threadLight;
varying mediump vec3 rgb;
float T() {return 1.-mixState.x-mixState.y;}
float zoomFactor(){return clamp(scale/540.,.5,3.3);}
float azimuth(vec3 p){
 return p.x-yaw-opening*1.04+.066*sin(p.z*8.-clock*.47)+.18*p.z*sin(clock*.71);
}
vec3 warp(vec3 p,float a,float kind){
 float r=p.y*(1.+.018*bass+.0072*sin(clock*.43)+.013*sin(p.x*2.+p.z*13.+clock*.7)+.09*opening);
 float h=p.z+.0035*midBand*sin(17.*p.z-clock*3.+p.x)+(kind==3.?.002:.009+p.y*.009)*sin(p.x*2.+p.z*9.+clock*.78);
 if(kind<3.||kind==7.)h=mix(h,-.104+.34*r,opening);
 r*=canopy.x;
 h=(h+.619)*canopy.y-.619;
 return vec3(cos(a)*r,h,sin(a)*r);
}
float perspective(float z){return 4.6/max(1.,4.6-z);}
vec2 project(vec3 v){
 float tilt=pitch-(.105+.308*opening)*T();
 return vec2(originX,center)+scale*perspective(v.z)*vec2(v.x,-v.y-v.z*tilt);
}
vec4 ndc(vec2 xy){return vec4(xy/viewport*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}
`;
const pointVertex=projection+`
attribute vec3 pine,star,memory,flags;
// Each field value is a spring displacement integrated with a fixed time step.
// Solve spatial response in world space, before the perspective divide.
vec3 displaced(vec3 v,float seed,inout float shine){
 vec3 outPos=v;
 for(int i=0;i<4;i++){
  if(float(i)>=touchCount)break;
  vec4 tap=touchField[i];
  vec3 delta=v-tap.xyz;
  float d2=dot(delta,delta);
  if(d2<.081){
   float k=1.-d2/.081;
   vec3 direction=(delta+.013*vec3(sin(seed),cos(seed),.6))*inversesqrt(.0006+d2);
   outPos+=k*k*tap.w*(direction+.19*vec3(-direction.y,direction.x,0.));
   shine+=abs(tap.w)*k*3.5;
  }
 }
 return outPos;
}
attribute vec4 attr;
varying mediump vec4 shape;
varying mediump float energy;
void main(){
 float q=attr.w,kind=flags.x,j=flags.z;
 float k=q*138.4+clock*(.58+j*1.16),flare=.5+.5*sin(k*1.67);
 float b=attr.z*clamp((lod-flags.y)/(lod*.15),0.,1.),d=attr.y,id=attr.x;
 float S=mixState.x,M=mixState.y,tr=S+M;
 float halo=(kind==1.||kind==2.)?1.:0.,glint=kind==2.?1.:0.;
 vec2 pix;
 if(kind==5.){
  b*=smoothstep(j*.94,j*.94+.06,snow);
  pix=vec2(fract(pine.x+sin(clock*.32+q*56.)*.012+clock*.002)*viewport.x,
     fract(pine.y+clock*(.007+pine.z*.038))*(viewport.y+42.)-21.);
  d*=clamp(viewport.y/890.,.68,1.7);b*=(.42+.58*flare)*(1.-.62*S);
 }else{
  vec3 polar=pine;
  if(kind==6.){
   float u=fract(pine.x-cord.z*pine.y+pine.z*.024);
   float v=.006+.99*u,az=1.+19.60353816*u+.39*sin(11.7*v)+.18*cos(24.*v);
   float bend=sin(az*1.34+v*5.+.6);
   float t=clamp(v+.024*(.24+v)*sin(3.14159265*u)*bend,.002,1.028);
   float w=1.+.024*sin(az*3.-t*8.)+.026*sin(az*2.+12.*t)+.018*cos(az*5.+7.*t);
   float R=(.003+.413*pow(t,1.07))*(w-.135+.077*bend);
   polar=vec3(az+cord.y*.31*sin(az*.57),R+q-.5,.488-t*.91+cord.y*.021*cos(az*1.57));
   b*=cord.x<.5?0.:threadLight;
   b*=smoothstep(0.,.08,min(u,1.-u));
   halo=1.-step(.01,pine.z);glint=halo*.44;
  }
  float a=azimuth(polar)+(kind==4.?.16*sin(k*.22):0.);
  vec3 pos=warp(polar,a,kind==6.?1.:kind);
  if(kind<3.){
   float density=clamp(polar.y/(.052+.37*(.5-polar.z)),0.,1.);
   pos.y+=canopy.z*.019*density*density;
   b*=mix(.69,.99+.26*density,density)+.15*canopy.z*(density-.45);
  }
  if(kind==7.)b*=1.-opening;
  if(kind<3.)pos.y+=.0022*sin(k*.71+q*6.28)*(.42+j);
  float wake=1.;
  if(birth<5.7){
   // Three inclined streams. Phase, radius, pitch and settling time
   // vary independently. The last derivative at the join is zero.
   float t=birth-echoLag,arm=floor(j*3.),u=fract(j*3.);
   float lag=q*.8+.54*(.5-polar.z)+.34*u;
   float p=clamp((t-.72-lag)/2.99,0.,1.),h=p*p*(3.-2.*p);
   float disperse=1.-smoothstep(.35,2.5,t);
   float phi=arm*2.0943951+q*.92+(.5-u)*.41+6.4*h+.33*t-.4*yaw;
   float rr=.82+.38*q+.32*h+.075*sin(phi*3.+u*5.);
   vec3 arc=vec3(cos(phi)*rr,.53*sin(phi*1.44+arm*2.2)+.42*(.5-q),sin(phi)*rr);
   arc.y+=.16*cos(2.*phi+arm*1.6)+.064*(u-.5);
   arc+=star*(.024+.83*disperse);
   float tail=1.-h;
   pos=pos*(h-.085*sin(6.283185*p)*tail)+arc*tail
       +vec3(sin(phi),cos(2.*phi),-cos(phi))*(.21*h*tail*sin(12.*p));
   wake=smoothstep(q*.95,q*.95+.84,t)*(.18+.82*smoothstep(.15+.42*u,2.92,t));
   wake*=mix(.42+.58*step(.68,u),1.,h);
   if(echoLag>0.)wake*=3.9*h*tail*.35*(1.-echoLag*5.);
   if(kind==3.||kind==7.)wake*=smoothstep(2.18,4.48,t);
  }
  if(kind==4.)pos.y+=.045*sin(k*.36);
  float spread=max(0.,1.-T()*T()-M*M-S*S);
  vec3 other=star*S+memory*M+spread*vec3((q-.5)*.59,(j-.5)*.49,(fract(q*731.)-.5)*.73);
  other.y+=tr*.014*sin(k*.4);
  other.xz=mat2(spin.x,-spin.y,spin.y,spin.x)*other.xz;
  vec3 v=T()*pos+other;
  float shimmer=0.;
  if(touchCount>0.&&kind!=3.&&T()>.03)v=displaced(v,k,shimmer);
  b*=1.+shimmer+optics.y*(.29+.5*cos(a-optics.z));
  pix=project(v);
  float face=.5+.5*sin(a),dens=min(3.3,inversesqrt(lod));
  b*=kind==3.?.44+.46*flare:kind==4.?.3+.64*flare:(.28+.90*face)*(.54+.54*flare);
  if(halo<.5)b*=dens*(kind==0.?1.18:.79);
  else b*=(.65+1.42*pow(flare,4.))*min(dens,1.55);
  float morph=smoothstep(.12,.88,tr);
  d=mix(d,1.13+2.2*pow(j,6.)+(j>.968?1.4:0.),morph);
  b=mix(b,min(2.6,dens)*(.24+.48*flare)*(.66+.64*j)*clamp(.74+v.z*.57,.19,1.26),morph);
  float change=smoothstep(.22+.39*q,.43+.39*q,tr);
  float otherId=j>.97?4.:q<.24?3.:q<.56?1.:2.;
  halo=mix(halo,step(.966,j),change);
  glint=mix(glint,step(.994,j),change);
  rgb=mix(colors[int(id)],colors[int(otherId)],change);
  float occlusion=mix(.55+.45*smoothstep(-.78,.36,sin(a)),1.,tr);
  b*=wake*(1.-.69*spread)*mix(occlusion,1.,step(3.,kind));
  b*=1.+treble*(.11+.37*flare*flare)+midBand*.12*(1.-j);
  if(rippleAge<1.38&&kind<3.){
   float front=abs(pos.y+.59-rippleAge*1.04);
   b*=1.+.45*(1.-smoothstep(.0,.095,front))*bass;
  }
  float coc=optics.x*smoothstep(.21,.66,abs(v.z-.11));
  d*=perspective(v.z)*zoomFactor()*canopy.w*(1.+.49*coc);
  b*=1.-.43*coc;
  halo=max(halo,coc*.68);
 }
 if(kind==5.){
  rgb=colors[int(id)];
  if(echoLag>0.)b=0.;
  if(pine.z>.71){halo=.93;d*=1.18;b*=.7;}
 }
 if(birth<5.7&&b<.003){gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=1.;return;}
 float extent=max(2.,ceil(d*(1.52+halo*4.14*glow+glint*2.61)));
 gl_PointSize=extent;
 shape=vec4(extent/max(.68,d),d,halo,glint);
 energy=b*.41*(kind==5.?1.:lights);
 gl_Position=ndc(pix);
}
`;
const pointFragment=`
precision mediump float;
varying vec3 rgb;
varying vec4 shape;
varying float energy;
void main(){
 vec2 v=(gl_PointCoord-.5)*shape.x;
 float r=dot(v,v);
 float light=max(0.,exp2(-9.65*r)-.024);
 vec3 c=rgb*light;
 if(shape.z>.003){
  float d=r/(7.73+4.87*shape.w);
  float halo=.183*exp2(-8.65*d)*max(0.,1.-d);
  c+=shape.z*(rgb*halo*(1.+.3*shape.w)+.38*exp2(-45.*r));
  if(shape.w>.003){
   vec2 l=abs(v);
   float ray=max(0.,1.-min(l.x,l.y)*shape.y*1.21);
   float decay=max(0.,1.-max(l.x*1.1,l.y)*.246);
   c+=rgb*shape.w*ray*decay*decay*decay*.58;
  }
 }
 gl_FragColor=vec4(c*energy,0.);
}
`;
const filamentVertex=projection+`
attribute vec3 pine,other;
attribute vec4 profile;
attribute vec2 edge;
varying mediump float distanceToSpine;
void main(){
 float tag=floor(max(0.,profile.w)/40.);
 vec3 one=pine,two=other;
 if(tag>.5){
  one.x+=cord.y*.31*sin(pine.x*.57);two.x+=cord.y*.31*sin(other.x*.57);
  one.z+=cord.y*.021*cos(pine.x*1.57);two.z+=cord.y*.021*cos(other.x*1.57);
 }
 float a=azimuth(one);
 vec2 p=project(warp(one,a,0.));
 vec2 q=project(warp(two,azimuth(two),0.));
 vec2 normal=vec2(p.y-q.y,q.x-p.x);
 normal*=inversesqrt(max(.000001,dot(normal,normal)));
 float phase=profile.y;
 float wave=.5+.5*cos(profile.w-tag*40.-cord.z*(1.23+.36*sin(phase*4.1))+phase);
 float b=profile.x*(.7+.44*sin(a))*(.62+.22*sin(phase+clock*.87)+.93*pow(wave,4.));
 b*=T()*T()*(1.22+.13*sin(clock*.71))*clamp((lod-edge.y)*12.,0.,1.);
 if(profile.w<0.)b*=1.-opening;
 float reveal=profile.w<0.?2.95:3.58-.48*pine.z+.05*phase;
 b*=smoothstep(reveal,reveal+.88,birth)*(.38+.62*smoothstep(-.82,.27,sin(a)))*(1.+.56*midBand);
 float thick=clamp(zoomFactor(),.81,2.4);
 float radius=1.+.43*midBand+.28*max(0.,thick-1.);
 distanceToSpine=edge.x;
 if(tag>cord.x)b=0.;
 vec3 tint=tag<.5?colors[int(profile.z)]:mix(colors[int(profile.z)],colors[4],.1+.23*wave);
 rgb=tint*(b*.41*thick/radius)*lights*(tag<.5?1.:threadLight);
 gl_Position=ndc(p+edge.x*radius*normal);
}
`;
const filamentFragment=`
precision mediump float;
varying vec3 rgb;
varying float distanceToSpine;
void main(){gl_FragColor=vec4(rgb*(1.-abs(distanceToSpine)),0.);}
`;
const plane=`
attribute vec2 corner;
varying mediump vec2 uv;
void main(){uv=.5+.5*corner;gl_Position=vec4(corner,0.,1.);}
`;
const downsample=`
precision mediump float;
varying vec2 uv;
uniform sampler2D source;
uniform vec2 offset;
vec3 extract(vec2 v){
 vec3 c=texture2D(source,v).rgb;
 float peak=max(c.r,max(c.g,c.b));
 return c*smoothstep(.026,.18,peak);
}
void main(){
 vec2 a=offset,b=vec2(offset.x,-offset.y);
 gl_FragColor=vec4(.25*(extract(uv-a)+extract(uv+a)+extract(uv-b)+extract(uv+b)),1.);
}
`;
const blur=`
precision mediump float;
varying vec2 uv;
uniform sampler2D source;
uniform vec2 offset;
void main(){
 vec3 sum=texture2D(source,uv).rgb*.227027;
 vec2 p=offset*1.384615,q=offset*3.230769;
 sum+=.316216*(texture2D(source,uv+p).rgb+texture2D(source,uv-p).rgb);
 sum+=.070270*(texture2D(source,uv+q).rgb+texture2D(source,uv-q).rgb);
 gl_FragColor=vec4(sum,1.);
}
`;
const composite=`
precision mediump float;
varying vec2 uv;
uniform sampler2D source,bloom;
uniform float power;
void main(){
 vec3 c=(texture2D(source,uv).rgb+power*texture2D(bloom,uv).rgb)*2.43902;
 float v=max(c.r,max(c.g,c.b)),l=max(0.,v-.60);
 float top=min(.60,v)+.4*l/(.4+l);
 float hot=max(0.,v-1.);
 c=mix(c*(top/max(.0001,v)),vec3(1.),hot/(hot+2.75));
 gl_FragColor=vec4(c,min(1.,v));
}
`;
// Expand the tangent only once. Repeated vertices join strips without
// connecting their endpoints. Each level is a prefix of a single strip.
function makeStrips(cloud){
 const a=cloud.lines,endpoints=cloud.ends;
 const data=new Float32Array((a.length/7*2+endpoints.length*2)*12);
 let k=0;const sizes=[0,0,0];
 for(const [start,end,group] of endpoints){
  for(let j=start;j<end;j++){
   const i=j*7,from=max(start,j-1)*7,to=min(end-1,j+1)*7;
   const first=j===start?-2:-1,last=j===end-1?2:1;
   for(let side=first;side<=last;side++){
    if(!side)continue;
    for(let v=0;v<3;v++)data[k++]=a[i+v];
    for(let v=0;v<3;v++)data[k++]=a[i+v]+(a[to+v]-a[from+v])*.25;
    for(let v=3;v<7;v++)data[k++]=a[i+v];
    data[k++]=side<0?-1:1;data[k++]=group===0?-.1:group===1?.125:.285
   }
  }
  sizes[group]=k/12
 }
 return {data,sizes}
}
function gpu(canvas,cloud){
 const g=canvas.getContext('webgl',{alpha:true,antialias:false,stencil:false,depth:false,premultipliedAlpha:true,preserveDrawingBuffer:false});
 if(!g)throw Error('WebGL unavailable');
 function program(vs,fs,attributes,uniforms){
  const p=g.createProgram();
  for(const [type,src] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){
   const s=g.createShader(type);
   g.shaderSource(s,src);g.compileShader(s);
   if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));
   g.attachShader(p,s);g.deleteShader(s)
  }
  attributes.forEach((name,i)=>g.bindAttribLocation(p,i,name));
  g.linkProgram(p);
  if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
  const u={p};
  for(const name of uniforms.split(' '))u[name]=g.getUniformLocation(p,name==='colors'||name==='touchField'?name+'[0]':name);
  return u
 }
 const uniforms='viewport spin mixState clock scale center lod glow pitch opening yaw colors originX snow lights threadLight birth echoLag bass midBand treble rippleAge flow touchCount touchField canopy cord optics';
 const stars=program(pointVertex,pointFragment,['pine','star','memory','attr','flags'],uniforms);
 const trails=program(filamentVertex,filamentFragment,['pine','other','profile','edge'],uniforms);
 const gather=program(plane,downsample,['corner'],'source offset');
 const smooth=program(plane,blur,['corner'],'source offset');
 const finish=program(plane,composite,['corner'],'source bloom power');
 function buffer(data,stride,layout){
  const buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW);
  return ()=>{
   g.bindBuffer(g.ARRAY_BUFFER,buf);
   for(let i=0,off=0;i<layout.length;i++){
    g.enableVertexAttribArray(i);g.vertexAttribPointer(i,layout[i],g.FLOAT,false,stride*4,off*4);off+=layout[i]
   }
   for(let i=layout.length;i<5;i++)g.disableVertexAttribArray(i)
  }
 }
 const strips=makeStrips(cloud);
 const points=buffer(cloud.data,16,[3,3,3,4,3]);
 const curves=buffer(strips.data,12,[3,3,4,2]);
 const screen=buffer(new Float32Array([-1,-1,3,-1,-1,3]),2,[2]);
 function target(){
  let tex=g.createTexture(),fb=g.createFramebuffer();
  g.bindTexture(g.TEXTURE_2D,tex);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
  return {tex,fb,w:0,h:0}
 }
 const base=target(),small=target(),ping=target();
 function resize(t,w,h){
  if(t.w===w&&t.h===h)return;
  t.w=w;t.h=h;
  g.bindTexture(g.TEXTURE_2D,t.tex);
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null);
  g.bindFramebuffer(g.FRAMEBUFFER,t.fb);
  g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t.tex,0);
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer unavailable')
 }
 function bind(u,f,d){
  g.useProgram(u.p);g.uniform2f(u.viewport,base.w,base.h);
  g.uniform2f(u.spin,cos(f.angle),sin(f.angle));g.uniform2f(u.mixState,f.S,f.M);
  const a=f.art;
  g.uniform4f(u.canopy,(a?.breadth??106)*.01,(a?.stature??100)*.01,((a?.strata??78)-50)/50,(a?.grain??100)*.01);
  g.uniform4f(u.cord,a?.bands??2,(a?.weave??1)-1,f.streamClock??f.time+(f.flow||0),0);
  g.uniform4f(u.optics,a?.depth===false?0:clamp((f.lod-.17)*2.7),f.illume||0,f.flashSide||0,0);
  g.uniform1f(u.touchCount,f.contacts||0);
  if(f.contacts&&u.touchField!=null)g.uniform4fv(u.touchField,f.forceField);
  g.uniform1f(u.birth,f.birth??8);g.uniform1f(u.echoLag,0);
  g.uniform1f(u.bass,f.bass||0);g.uniform1f(u.midBand,f.mid||0);g.uniform1f(u.treble,f.high||0);
  g.uniform1f(u.rippleAge,f.waveAge??4);g.uniform1f(u.flow,f.flow||0);
  g.uniform1f(u.clock,f.time);g.uniform1f(u.yaw,f.angle);
  g.uniform1f(u.scale,f.scale*d*f.zoom);g.uniform1f(u.center,f.cy*d);
  g.uniform1f(u.pitch,f.pitch);g.uniform1f(u.opening,f.opening);
  g.uniform1f(u.lights,f.lights??1);g.uniform1f(u.threadLight,f.threadLight??1);
  g.uniform1f(u.originX,(f.cx??f.w/2)*d);g.uniform1f(u.snow,f.snow??1);g.uniform1f(u.lod,f.lod);g.uniform1f(u.glow,f.glow)
 }
 function filter(u,input,output,x,y){
  g.useProgram(u.p);g.bindFramebuffer(g.FRAMEBUFFER,output.fb);
  g.viewport(0,0,output.w,output.h);g.bindTexture(g.TEXTURE_2D,input.tex);
  g.uniform2f(u.offset,x,y);g.drawArrays(g.TRIANGLES,0,3)
 }
 g.disable(g.DEPTH_TEST);g.disable(g.DITHER);
 g.useProgram(finish.p);g.uniform1i(finish.bloom,1);
 g.blendFunc(g.ONE,g.ONE);
 return {
  set(rgb){
   for(const u of [stars,trails]){g.useProgram(u.p);g.uniform3fv(u.colors,rgb)}
  },
  draw(f,count){
   const w=canvas.width,h=canvas.height,d=h/f.h;
   const div=f.lod<.43?5:4,W=max(1,w/div|0),H=max(1,h/div|0);
   resize(base,w,h);resize(small,W,H);resize(ping,W,H);
   g.bindFramebuffer(g.FRAMEBUFFER,base.fb);g.viewport(0,0,w,h);
   g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
   g.enable(g.BLEND);
   if(f.S+f.M<.99&&(f.birth??8)>2.95){
    curves();bind(trails,f,d);
    g.drawArrays(g.TRIANGLE_STRIP,0,strips.sizes[f.lod<.125?0:f.lod<.285?1:2])
   }
   points();bind(stars,f,d);g.drawArrays(g.POINTS,0,count);
   if(f.birth>1.02&&f.birth<5.5&&f.lod>.28){
    // Shutter samples use the existing rank-sorted vertex range.
    for(let i=1;i<=(f.lod>.65?3:1);i++){
     g.uniform1f(stars.echoLag,i*.029);
     g.drawArrays(g.POINTS,0,Math.floor(count*.21))
    }
   }
   g.disable(g.BLEND);screen();
   filter(gather,base,small,.25/W,.25/H);
   const k=clamp(f.scale*d/590,.82,1.9);
   filter(smooth,small,ping,k/W,0);filter(smooth,ping,small,0,k/H);
   g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,w,h);
   g.useProgram(finish.p);
   g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,small.tex);
   g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,base.tex);
   g.uniform1f(finish.power,(.45+.33*f.lod)*(1-.4*f.S-.47*f.M)*(f.bloom??1));
   g.drawArrays(g.TRIANGLES,0,3)
  }
 }
}

// Accumulate point light only where it falls. Reuse the same arrays for
// each frame. The filmic shoulder corresponds to the GPU composite pass.
function canvas2D(canvas,cloud){
 // Polar projection on the software renderer. One table per renderer, linear
 // interpolation (worst-case sine error under 1.1e-7 over a full turn).
 const phase=new Float32Array(8193),step=8192/tau;
 for(let i=0;i<=8192;i++)phase[i]=sin(i/step);
 function waveSin(x){
  const t=x*step,j=floor(t),i=j&8191;
  return phase[i]+(phase[i+1]-phase[i])*(t-j)
 }
 function waveCos(x){return waveSin(x+pi*.5)}
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),p=cloud.data,L=cloud.lines;
 let surface,out,w,h,lit,acc,used=0,colors;
 const radial=new Float32Array(1024),mist=new Float32Array(1024);
 for(let i=0;i<1024;i++){
  const u=i/1023;
  radial[i]=Math.exp(-3.75*u)-.0235;
  mist[i]=Math.exp(-6*u)*.155*(1-u)
 }
 function add(i,c,b){
  if(b<.001)return;
  if(!acc[i])lit[used++]=i;
  acc[i]+=colors[c]*b;acc[i+1]+=colors[c+1]*b;acc[i+2]+=colors[c+2]*b
 }
 function dot(x,y,c,b){
  let X=x|0,Y=y|0,i=(Y*w+X)*4;const u=x-X,v=y-Y;
  add(i,c,(1-u)*(1-v)*b);add(i+4,c,u*(1-v)*b);i+=w*4;
  add(i,c,(1-u)*v*b);add(i+4,c,u*v*b)
 }
 function paint(x,y,c,r,b,weights){
  const x0=max(0,floor(x-r)),x1=min(w-1,floor(x+r)),y0=max(0,floor(y-r)),y1=min(h-1,floor(y+r)),scale=1023/(r*r);
  for(let py=y0;py<=y1;py++){
   const k=(py-y)*(py-y)*scale;
   for(let px=x0;px<=x1;px++){
    const q=(px-x)*(px-x)*scale+k;
    if(q<1024)add((py*w+px)*4,c,weights[q|0]*b)
   }
  }
 }
 function star(x,y,c,r,b){
  const m=floor(r*4.1);
  if(x<m||y<m||x>=w-m-2||y>=h-m-2)return;
  for(let i=1;i<=m;i++){
   const a=(1-i/(m+1))**3*b*.68;
   dot(x,y-i,c,a);dot(x,y+i,c,a);dot(x-i*.82,y,c,a*.73);dot(x+i*.82,y,c,a*.73)
  }
 }
 function expose(){
  for(let k=0;k<used;k++){
   const i=lit[k],R=acc[i],G=acc[i+1],B=acc[i+2],v=max(R,G,B);
   const l=max(0,v-.60),alpha=min(1,v),gain=(min(.60,v)+.4*l/(.4+l))/max(.0001,v);
   const white=max(0,v-1),t=white/(white+2.75),m=(1-t)*gain*255/alpha,s=t*255;
   out[i]=R*m+s;out[i+1]=G*m+s;out[i+2]=B*m+s;out[i+3]=alpha*255;
   acc[i]=acc[i+1]=acc[i+2]=0
  }
  used=0;ctx.putImageData(surface,0,0)
 }
 function line(x0,y0,x1,y1,c,v0,v1,gain){
  const dx=x1-x0,dy=y1-y0,d=max(abs(dx),abs(dy));
  if(d<.001||d>w*.15+20)return;
  const step=1/d,b=gain*sqrt(dx*dx+dy*dy)*step;
  let i=abs(dx)>abs(dy)?(dx>0?Math.ceil(x0)-x0:x0-floor(x0)):(dy>0?Math.ceil(y0)-y0:y0-floor(y0));
  for(;i<d;i++){
   const u=i*step,X=x0+u*dx,Y=y0+u*dy;
   if(X>=0&&Y>=0&&X<w-1&&Y<h-1)dot(X,Y,c,b*(v0+u*(v1-v0)))
  }
 }
 return {
  set(rgb){colors=rgb},
  draw(f,count){
   if(!surface||h!==canvas.height||w!==canvas.width){
    w=canvas.width;h=canvas.height;surface=ctx.createImageData(w,h);out=surface.data;
    acc=new Float32Array(w*h*4);lit=new Uint32Array(w*h)
   }else out.fill(0);
   const {angle,S,M,lod,time,opening:o}=f,T=1-M-S,sc=f.scale*f.zoom*h/f.h;
   const spread=max(0,1-T*T-M*M-S*S),transition=1-T;
   const cx=(f.cx??f.w/2)*w/f.w-.5,cy=f.cy*h/f.h-.5;
   const ratio=clamp(sc/540,.5,3.3),dens=min(3.3,1/sqrt(lod));
   const tilt=f.pitch-.105*T-.308*o*T;
   const sec=f.birth??8,mid=f.mid||0,low=f.bass||0,high=f.high||0,flow=f.flow||0;
   const S3=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
   const scatter=sec>=2.5?0:1-S3((sec-.35)/2.15);
   const spin=angle+o*1.04,C=waveCos(angle),D=waveSin(angle);
   const art=f.art,wide=(art?.breadth??106)*.01,tall=(art?.stature??100)*.01,tiers=((art?.strata??78)-50)/50;
   const grainSize=(art?.grain??100)*.01,groups=art?.bands??2,curve=(art?.weave??1)-1;
   const stream=f.streamClock??time+flow,focus=art?.depth!==false?clamp((lod-.096)*4):0;
   const field=f.forceField,contacts=(f.contacts||0)*4;
   const breathe=waveSin(time*.71),drift=.0024*waveSin(time*.43);
   const level=lod<.125?0:lod<.285?1:2;
   const lighting=f.lights??1,starGain=min(2.6,dens),haloGain=min(dens,1.55);
   const g=clamp((transition-.12)/.76),mix=g*g*(3-2*g);
   const mixSpark=1-.69*spread,allSky=T<.000001;
   const sparkScale=.18*breathe,flutter=time*.47,roll=time*.7,wind=time*.78;
   if(T>.01&&sec>2.95)for(const [first,end,group] of cloud.ends){
    if(group>level)break;
    const tag=floor(max(0,L[first*7+6])/40);
    if(tag>groups)continue;
    const q=L[first*7+4],c=L[first*7+5]*3,rate=1.23+.36*waveSin(q*4.1);
    const energy=(1.08+.62*mid)*(f.lights??1)*(L[first*7+6]<0?1-o:tag?(f.threadLight??1):1)*clamp(ratio,.81,2.4)*T*T*(1.22+.13*breathe)*(group===0?1:clamp((lod-(group===1?.125:.285))*12));
    if(!energy)continue;
    const pulse=.62+.22*waveSin(q+time*.87),tick=stream*rate+tag*40;
    let x0=0,y0=0,v0=0;
    // Sub-pixel strands are oversampled in the GL strips. The CPU
    // connects every second/third vertex but always includes both ends.
    const skip=sc<420?3:sc<680?2:1;
    for(let i=first*7;i<end*7;i=(i===(end-1)*7?end*7:min(i+skip*7,(end-1)*7))){
     let az=L[i],R=L[i+1],Y=L[i+2];
     if(tag&&curve){Y+=curve*.021*waveCos(az*1.57);az+=curve*.31*waveSin(az*.57)}
     const a=az-spin+.066*waveSin(Y*8-flutter)+Y*sparkScale;
     const radius=wide*R*(1+.018*low+drift*3+.013*waveSin(az*2+Y*13+roll)+.09*o);
     const sa=waveSin(a),X=waveCos(a)*radius,z=sa*radius;
     const y=Y+(mid?.0035*mid*waveSin(17*Y-time*3+az):0)+(.009+R*.009)*waveSin(az*2+Y*9+wind);
     const H=(y+.619+o*(-.104+.34*radius-y))*tall-.619;
     const proj=sc*4.6/(4.6-z),x1=cx+X*proj,y1=cy-(H+tilt*z)*proj;
     const wave=.5+.5*waveCos(L[i+6]-tick+q),w2=wave*wave;
     let v1=L[i+3]*(.7+.44*sa)*(pulse+.93*w2*w2)*(.38+.62*S3((sa+.82)/1.09));
     if(sec<5.7)v1*=S3((sec-(L[i+6]<0?2.95:3.58-.48*Y+.05*q))/.88);
     if(i>first*7)line(x0,y0,x1,y1,c,v0,v1,energy);
     x0=x1;y0=y1;v0=v1
    }
   }
   for(let i=0;i<count*16;i+=16){
    let az=p[i],R=p[i+1],Y=p[i+2];
    const q=p[i+12],kind=p[i+13],j=p[i+15];
    let id=p[i+9],d=p[i+10],b=p[i+11],x,y;
    const k=q*138.4+time*(.58+j*1.16),flare=.5+.5*waveSin(k*1.67);
    b*=clamp((lod-p[i+14])/(lod*.15));
    let glint=kind===2,halo=kind===1||glint;
    if(kind===5){
     if(j*.94>=(f.snow??1))continue;b*=clamp(((f.snow??1)-j*.94)/.06);
     x=((az+waveSin(time*.32+q*56)*.012+time*.002+1)%1)*w;
     y=(R+time*(.007+Y*.038))%1*(h+42)-21;
     if(Y>.71){halo=true;d*=1.18;b*=.7}d*=clamp(h/890,.68,1.7);b*=(.42+.58*flare)*(1-.62*S)
    }else if(allSky){
     // Once the transition is complete, skip the tree projection entirely.
     const xx=p[i+3]*S+p[i+6]*M,zz=p[i+5]*S+p[i+8]*M;
     const Z=zz*C-xx*D,pers=4.6/(4.6-Z);
     x=cx+(xx*C+zz*D)*sc*pers;
     y=cy-sc*(p[i+4]*S+p[i+7]*M+.014*waveSin(k*.4)+Z*tilt)*pers;
     if(x<0||y<0||x>=w-1||y>=h-1)continue;
     const j3=j*j*j;
     d=(1.13+2.2*j3*j3+(j>.968?1.4:0))*pers*ratio;
     b=starGain*(.24+.48*flare)*(.66+.64*j)*clamp(.74+Z*.57,.19,1.26)*mixSpark;
     id=j>.97?4:q<.24?3:q<.56?1:2;halo=j>.966;glint=j>.994
    }else{
     if(kind===6){
      if(!groups)continue;b*=f.threadLight??1;
      const at=az-stream*R+Y*.024,u=at-floor(at),v=.006+.99*u;
      halo=Y===0;
      az=1+tau*3.12*u+.39*waveSin(11.7*v)+.18*waveCos(24*v);
      const bend=waveSin(az*1.34+v*5+.6),t=clamp(v+.024*(.24+v)*waveSin(pi*u)*bend,.002,1.028);
      const wave=1+.024*waveSin(az*3-t*8)+.026*waveSin(az*2+12*t)+.018*waveCos(az*5+7*t);
      R=(.003+.413*pow(t,1.07))*(wave-.135+.077*bend)+q-.5;Y=.488-t*.91;if(curve){Y+=curve*.021*waveCos(az*1.57);az+=curve*.31*waveSin(az*.57)}
      const edge=clamp(min(u,1-u)/.08);
      b*=edge*edge*(3-2*edge)
     }
     if(kind===7)b*=1-o;
     const loose=kind===4,ground=kind===3;
     const a=az-spin+.066*waveSin(Y*8-flutter)+Y*sparkScale+(loose?.16*waveSin(k*.22):0);
     const r=wide*R*(1+.018*low+drift*3+.013*waveSin(az*2+Y*13+roll)+.09*o);
     const H=Y+(mid?.0035*mid*waveSin(17*Y-time*3+az):0)+(kind<3?.0022*waveSin(k*.71+q*6.28)*(.42+j):0)+(ground?.002:.009+R*.009)*waveSin(az*2+Y*9+wind)+(loose?.045*waveSin(k*.36):0);
     const HH=ground||loose?H:H+o*(-.104+.34*r-H);
     const sa=waveSin(a);
     let X=waveCos(a)*r*T,Z=sa*r*T,B=((HH+.619)*tall-.619)*T;
     if(kind<3){
      const density=clamp(R/(.052+.37*(.5-Y)));
      B+=tiers*.019*density*density*T;
      b*=.69+density*(.30+.26*density)+.15*tiers*(density-.45)
     }
     if(sec<5.7){
      const arm=floor(j*3),u=j*3-arm,t=clamp((sec-.72-q*.8-.54*(.5-Y)-.34*u)/2.99);
      const h=S3(t),v=1-h;
      b*=S3((sec-q*.95)/.84)*(.18+.82*S3((sec-.15-.42*u)/2.77))*(u>=.68?1:.42+.58*h);
      if(ground||kind===7)b*=S3((sec-2.18)/2.30);
      if(b<.002)continue;
      const phi=arm*2.0943951+q*.92+(.5-u)*.41+6.4*h+.33*sec-.4*angle;
      const rr=.82+.38*q+.32*h+.075*waveSin(phi*3+u*5);
      const s=waveSin(phi),c=waveCos(phi),grain=.024+.83*scatter,eddy=.21*h*v*waveSin(12*t),join=h-.085*waveSin(tau*t)*v;
      X=X*join+(c*rr+p[i+3]*grain)*v+s*eddy;Z=Z*join+(s*rr+p[i+5]*grain)*v-c*eddy;
      B=B*join+(.53*waveSin(phi*1.44+arm*2.2)+.42*(.5-q)+.16*waveCos(2*phi+arm*1.6)+.064*(u-.5)+p[i+4]*grain)*v+waveCos(2*phi)*eddy
     }
     if(kind<3){
      if(sa<.36)b*=1-(.45-.45*S3((sa+.78)/1.14))*T;
      if(f.waveAge<1.38)b*=1+.45*(1-S3(abs(HH+.59-f.waveAge*1.04)/.095))*low
     }
     if(transition>.00005){
      const xx=p[i+3]*S+p[i+6]*M+spread*(q-.5)*.59,
       zz=p[i+5]*S+p[i+8]*M+spread*((q*731)%1-.5)*.73;
      X+=xx*C+zz*D;Z+=zz*C-xx*D;B+=p[i+4]*S+p[i+7]*M+spread*(j-.5)*.49+transition*.014*waveSin(k*.4)
     }
     if(contacts&&!ground&&T>.03){
      const ox=X,oy=B,oz=Z;
      for(let m=0;m<contacts;m+=4){
       const dx=ox-field[m],dy=oy-field[m+1],dz=oz-field[m+2],l2=dx*dx+dy*dy+dz*dz;
       if(l2>=.081)continue;
       const v=1-l2/.081,u=field[m+3],strength=u*v*v/sqrt(.0006+l2);
       const nx=dx+.013*waveSin(k),ny=dy+.013*waveCos(k);
       X+=strength*(nx-.19*ny);B+=strength*(ny+.19*nx);Z+=strength*(dz+.0078);
       b*=1+abs(u)*v*3.5
      }
     }
     if(f.illume)b*=1+f.illume*(.29+.5*waveCos(a-f.flashSide));
     if(focus&&abs(Z-.11)>.21){
      const c=focus*S3((abs(Z-.11)-.21)/.45);
      d*=1+.49*c;b*=1-.43*c
     }
     const pers=4.6/(4.6-Z);
     x=cx+X*sc*pers;y=cy-sc*(B+Z*tilt)*pers;
     if(x<0||y<0||x>=w-1||y>=h-1)continue;
     const face=.5+.5*sa;
     b*=ground?.44+.46*flare:loose?.3+.64*flare:(.28+.9*face)*(.54+.54*flare);
     if(!halo)b*=dens*(kind===0?(lod<.27?1.39:1.14):.79);
     else {const f2=flare*flare;b*=(.65+1.42*f2*f2)*haloGain}
     if(transition>.00005){
      const j3=j*j*j;
      d+=(1.13+2.2*j3*j3+(j>.968?1.4:0)-d)*mix;
      b+=(starGain*(.24+.48*flare)*(.66+.64*j)*clamp(.74+Z*.57,.19,1.26)-b)*mix;
      if(transition>.31+.39*q){id=j>.97?4:q<.24?3:q<.56?1:2;halo=j>.966;glint=j>.994}
      b*=mixSpark
     }
     d*=pers*ratio;
     if(kind===0&&lod<.27)d*=1.06;
    }
    if(kind!==5)d*=grainSize;
    if(kind!==5)b*=lighting*(1+high*(.11+.37*flare*flare)+mid*.12*(1-j));
    if(b<.005||x<0||y<0||x>=w-1||y>=h-1)continue;
    const c=id*3;
    if(halo){
     paint(x,y,c,d*(glint?3.55:2.78)*f.glow,b*(glint?1.67:1.26)*(f.bloom??1),mist);
     if(glint)star(x,y,c,d,b);
     if(d>1.4)paint(x,y,18,d*.34,b*.36,radial)
    }
    if(d<1.98)dot(x,y,c,b*min(1.34,.63*d*d));
    else paint(x,y,c,d*.736,b,radial)
   }
   expose()
  }
 }
}
function renderer(canvas,onLoss,lite=false){
 const cloud=build();
 let target,art,cpu=false;
 function fallback(){
  if(cpu)return;
  cpu=true;const old=canvas;canvas=old.cloneNode();old.replaceWith(canvas);target=canvas2D(canvas,cloud);
  if(art)target.set(art)
 }
 if(lite)fallback();else try{target=gpu(canvas,cloud)}catch{fallback()}
 if(!cpu){
  const source=canvas;
  source.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!cpu){fallback();onLoss()}});
  source.addEventListener('webglcontextrestored',()=>{
   if(!cpu)return;
   try{
    source.width=canvas.width;source.height=canvas.height;
    const next=gpu(source,cloud);if(art)next.set(art);
    canvas.replaceWith(source);canvas=source;cpu=false;target=next;onLoss(true)
   }catch{/* The live fallback stays mounted if recompilation fails. */}
  })
 }
 return {
  get cpu(){return cpu},get canvas(){return canvas},
  theme(i){art=tint(i);target.set(art)},
  draw(f){
   const count=cloud.hist[min(1023,f.lod*1024|0)];
   try{target.draw(f,count)}catch(e){
    if(cpu)throw e;
    fallback();onLoss();target.draw(f,count)
   }
   return count
  }
 }
}
return {renderer,dimensions,palettes,random,clamp};
})();
