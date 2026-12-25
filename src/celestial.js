// A bounded layer behind the particle cloud. Coordinates are independent of DPR.
// All launches and decay use the simulation clock. No setInterval or hidden timers.
const rise=(x,from,to)=>{const u=clamp((x-from)/(to-from));return u*u*(3-2*u)};
function observatory(surface,r=Math.random){
 const journey=typeof makeJourney==='function'?makeJourney():null;
 const pool=n=>Array.from({length:n},()=>({until:-1}));
 const meteors=pool(5),blooms=pool(3),rings=pool(5);
 for(const b of blooms)b.seeds=new Float32Array(216*6);
 const active=(set,t,limit)=>{for(let i=0;i<limit;i++)if(set[i].until<=t)return set[i];return null};
 let train=0,nextTrain=0,showerX=.6,lastBeat=-99,lastBlaze=-99,lastStreak=-99,cometAt=12,flowerAt=20,stamp=-1,clear=true,resting=false,frozenKey="";
 const budget=()=>eng.cpu?min(tier,1):tier;
 function streak(f,x,y,weight=1){
  const p=work.profile,t=f.time;
  if(!p.meteors||!p.shimmer||t-lastStreak<.47)return false;
  const m=active(meteors,t,2+(budget()>>1));if(!m)return false;
  const depth=r(),life=.94+.63*r()+.3*depth,dir=x==null?(r()<.7?-1:1):(x>.5?-1:1);
  m.x=x??(.17+.66*r());m.y=y??(.09+.25*r());
  m.weight=weight;m.depth=depth;m.dx=(.32+.34*r())*dir;m.dy=.095+.22*r();m.len=.16+r()*.19;
  m.born=t;m.until=t+life;m.life=life;lastStreak=t;
  cometAt=t+(5.8+r()*9.6)*.51/max(.025,p.frequency*.01);
  return true
 }
 function launch(f,manual=false,weight=1){
  const t=f.time,p=work.profile,level=budget();
  if(!p.fireworks||t-lastBlaze<(manual?.86:3.4))return false;
  const b=active(blooms,t,level<1?1:level>2?3:2);if(!b)return false;
  const shape=p.figure||1+Math.floor(r()*6),willow=shape===3;
  b.flared=false;b.born=t;b.until=t+(willow?3.97:3.15);b.shape=shape;b.weight=weight;
  b.shrink=.8+.26*r();b.side=r()<.48;b.lean=(r()-.5)*.095;b.shift=r();b.hue=r();
  b.rise=.69+.21*r();b.count=[62,89,128,174,216][level];
  const tilt=.31+r()*.45,rot=(r()-.5)*.72;
  for(let i=0;i<b.count;i++){
   const a=2*PI*(i/b.count+r()*.004),j=i*6,seeds=b.seeds;
   let x,y,z=0,k=.88+.18*r();
   if(shape===1){
    z=2*r()-1;const m=Math.sqrt(1-z*z);
    x=cos(a)*m;y=sin(a)*m;k*=.65+.42*r()
   }else if(shape===2){
    x=cos(a)*cos(rot)-sin(a)*tilt*sin(rot);
    y=cos(a)*sin(rot)+sin(a)*tilt*cos(rot);
    z=sin(a)*Math.sqrt(1-tilt*tilt);k=.97+r()*.065
   }else if(willow){
    x=cos(a)*(.28+.67*r());y=-.11-.93*r();z=sin(a)
   }else if(shape===5){
    const m=i/b.count*10,j=Math.floor(m),v=m-j,one=j*PI/5-PI/2,other=one+PI/5,ra=j%2?.46:1,rb=j%2?1:.46;
    x=cos(one)*ra*(1-v)+cos(other)*rb*v;
    y=sin(one)*ra*(1-v)+sin(other)*rb*v;
    k=.93+.11*r();z=(r()-.5)*.05
   }else if(shape===6){
    const axis=sin(a)*cos(a*3),inner=i%3===0;
    x=cos(a);y=sin(a);k=inner?.49+.06*r():.82+.17*axis+.09*r();z=inner?-.28:.25*cos(a*4)
   }else{
    x=sin(a)**3;y=-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/16-.12;
    k=.92+.1*r();z=(r()-.5)*.13
   }
   seeds[j]=x*k;seeds[j+1]=y*k;seeds[j+2]=z;seeds[j+3]=1.28+r()*.95+(willow?.84:0);
   seeds[j+4]=r();seeds[j+5]=r()*6.28
  }
  lastBlaze=t;flowerAt=t+18+26*r();
  return true
 }
 function wave(f,strength,ritual=false){
  if(!work.profile.rings||strength<.01)return;
  const t=f.time,b=active(rings,t,5);
  if(b){b.born=t;b.duration=ritual?2.71:1.85;b.until=t+b.duration;b.strength=strength;b.ritual=ritual}
 }
 function beat(f,climax){
  const t=f.time,p=work.profile;
  if(t-lastBeat>.38){
   wave(f,(.24+.62*f.bass+.42*f.hit)*p.response*.01);
   lastBeat=t
  }
  if(!climax||f.birth<7.8)return;
  if(p.musicFire&&t-lastBlaze>13.5)launch(f,false,p.response*.01);
  else if(t-lastStreak>6.9)streak(f,undefined,undefined,p.response*.01)
 }
 function comet(c,m,f,p,col,unit){
  const u=clamp((f.time-m.born)/m.life),k=u*(1.21-.21*u);
  const fade=rise(u,0,.22)*(1-rise(u,.59,1))*(.46+.54*m.depth)*m.weight*p.shimmer*.01;
  const dx=m.dx*unit,dy=m.dy*unit;
  const x=m.x*f.w+dx*(k-.26),y=m.y*f.h+dy*(k-.26),len=min(m.len,k);
  const x0=x-dx*len,y0=y-dy*len;
  const g=c.createLinearGradient(x0,y0,x,y);
  if(budget()>0){
   for(let j=1;j<15;j++){
    const trail=len*j*.072;
    c.globalAlpha=fade*(1-j/15)*.58;c.fillStyle=col[3];
    c.fillRect(x-dx*trail+sin(j*21)*j*.13,y-dy*trail+j*.13*cos(j*11),1.15,.86)
   }
  }
  g.addColorStop(0,col[2]+'00');g.addColorStop(.65,col[3]+'70');g.addColorStop(1,'#fffdfb');
  c.beginPath();c.moveTo(x0,y0);c.lineTo(x,y);c.strokeStyle=g;
  c.globalAlpha=fade*.19;c.lineWidth=3.4;c.stroke();
  c.globalAlpha=fade;c.lineWidth=.56+m.depth;c.stroke();
  aura(c,x,y,6+m.depth*6,5+m.depth*4,col[3],fade*.66);
  c.globalAlpha=fade;c.fillStyle='#fff';c.fillRect(x-1,y-1,2,2)
 }
 function flower(c,b,f,col,unit){
  const age=f.time-b.born-b.rise,t=max(0,age),willow=b.shape===3;
  const radius=min(unit*.118,f.scale*.194)*b.shrink;
  // Leave the greeting and the memory carousel unobstructed.
  const left=b.side||f.ty-f.title*.71<radius*2.9+f.h*.12;
  const x=f.portrait?f.w*(b.side?.165:.835):f.w*(left?.125:.813);
  const y=f.portrait?max(f.textY+f.line*f.rows.length+radius*1.32,f.cy-f.scale*(.45-.09*b.shift)):
    left?f.h*(.289+.048*b.shift):min(f.ty-f.title*.75-radius*1.32,f.h*(.171+b.shift*.053));
  const color=b.hue<.4?col[5]:b.hue<.82?col[3]:work.theme===1?'#d5bcff':col[4];
  const alpha=(1-.62*f.M)*b.weight;
  if(age>=0&&!b.flared){
   b.flared=true;f.illume=.46*b.weight;f.flashSide=x<f.cx?PI:0
  }
  if(age>=0&&age<2){
   const a=.18*exp(-t*2.8)*alpha;
   aura(c,x,y,radius*2.4,radius*1.81,color,a);
   if(work.profile.reflect&&f.base<f.h){
    const reflection=a*work.profile.glass*.014;
    aura(c,x,f.base+f.scale*.078,radius*.96,radius*.47,color,reflection);
    for(let j=0;j<18;j++){
     c.fillStyle=color;c.globalAlpha=reflection*(1-j/18);
     c.fillRect(x+sin(j*67+f.time)*radius*.54,f.base+j*radius*.066,radius*(.17+.11*sin(j*3)),.7)
    }
   }
  }
  if(age<0){
   const u=1+age/b.rise,top=max(0,f.base-y)*.69;
   c.strokeStyle=color;
   for(let j=0;j<14;j++){
    const q=u-.013*j;if(q<0)break;
    const xx=x+b.lean*unit*(1-q),yy=y+top*(1-q)**1.62;
    c.globalAlpha=(1-j/14)**2*alpha*rise(u,0,.26);
    c.fillStyle=j<2?'#fff7e9':color;c.fillRect(xx-.7,yy-.9,1.45,2.2);
    if(j===0)aura(c,xx,yy,6,6,color,c.globalAlpha*.65)
   }
   return
  }
  const drag=willow?1.28:1.9,gravity=willow?.30:.145;
  const drift=(1-exp(-t*drag))*radius,fall=gravity*t*t*radius;
  const fade=1-rise(t,.54,willow?3:2.18);
  if(fade<.003)return;
  aura(c,x,y,radius*.89,radius*.75,color,.19*exp(-t*4)*alpha);
  const length=willow?.178:.082,u=max(0,t-length),back=(1-exp(-u*drag))*radius;
  const a=b.seeds;
  c.lineWidth=willow?.64:.76;c.strokeStyle=color;
  for(let i=0;i<b.count*6;i+=6){
   if(t>a[i+3])continue;
   const depth=.87+.21*a[i+2],k=depth*(.55+.45*a[i+4])*alpha;
   const opacity=k*fade*(1-rise(t,.6,a[i+3]))*(.83+.16*sin(t*12+a[i+5]));
   const X=a[i]*depth,Y=a[i+1]*depth;
   const sx=x+X*drift+b.lean*t*radius,sy=y+Y*drift+fall;
   if(opacity<.015)continue;
   if(i%12===0||willow||t<.5){
    c.globalAlpha=opacity*.49;c.beginPath();c.moveTo(x+X*back+b.lean*u*radius,y+Y*back+gravity*u*u*radius);c.lineTo(sx,sy);c.stroke()
   }
   const size=(.96+a[i+4])*(1-.17*t);
   c.globalAlpha=min(1,opacity*1.35);c.fillStyle=t>a[i+3]*.68?col[4]:b.shape===6&&i%18===0?col[5]:i%24?color:col[5];
   c.fillRect(sx-size*.5,sy-size*.5,size,size);
   if(budget()>1&&i%18===0){c.globalAlpha=opacity*.11;c.fillRect(sx-size*1.5,sy-size*1.5,size*3,size*3)}
  }
 }
 function halo(c,f,col,x,y,s,alpha){
  const low=f.bass,hit=f.hit,depth=clamp(.158-f.pitch*.46,.086,.263);
  const n=budget()<2?72:128;
  c.lineCap='round';
  const intro=1-rise(f.birth,5.6,7.9),power=alpha*min(1,.82*low+.48*f.amplitude+.67*hit+.76*intro);
  if(power>.003){
   aura(c,x,y,s*(.34+.12*low),s*.081,col[2],power*.39);
   for(let j=0;j<3;j++){
    const radius=.215+j*.086+.031*low;
    c.beginPath();
    for(let i=0;i<=n;i++){
     const a=2*PI*i/n,v=sin(a),index=(.5+.5*cos(a*2+.27*j))*22.998,k=index|0;
     const spec=f.spectrum[k]+(f.spectrum[k+1]-f.spectrum[k])*(index-k);
     const R=radius+.042*spec+.003*intro*sin(a*7+2*f.time+j);
     const d=R*s*4.6/(4.6-R*v);
     c.lineTo(x+cos(a)*d,y+depth*v*d)
    }
    c.closePath();c.strokeStyle=col[4-j];
    c.globalAlpha=power*.13;c.lineWidth=4.7-j*.61;c.stroke();
    c.globalAlpha=power*(.84-.12*j);c.lineWidth=.84+.47*low;c.stroke()
   }
  }
  for(const b of rings){
   if(b.until<=f.time)continue;
   const u=(f.time-b.born)/b.duration,R=.053+(.812*u*(1.5-.5*u));
   const perspective=1/(1-(R/4.6)**2),width=s*R*Math.sqrt(perspective);
   const strength=clamp(b.strength)*alpha*rise(u,0,.13)*(1-rise(u,.29,1));
   c.beginPath();c.ellipse(x,y+depth*R*R*s*perspective/4.6,width,depth*s*R*perspective,0,0,2*PI);
   c.strokeStyle=b.ritual?col[3]:col[4];
   c.globalAlpha=strength*.16;c.lineWidth=5*(1-u)+1;c.stroke();
   c.globalAlpha=strength*.76;c.lineWidth=.6+(1-u)*.78;c.stroke()
  }
 }
 // Small mirrored strips use the just-rendered frame. The readback is opt-in,
 // limited to a small texture at 16–25 Hz, never gl.readPixels on the CPU.
 let mirror,mirrorTime=-1,mistMap,mirrorPose;
 function reflection(c,f,x,y,s,alpha){
  const sourceY=f.cy+s*.619; // sample the tree, but place every reflected strip on the lake
  if(y>=f.h||y<.30*f.h||s<55)return;
  c.save();c.beginPath();c.rect(0,y,f.w,Math.max(0,f.h-y));c.clip();
  if(!mirror){mirror=scratch(232,140);mistMap=scratch(196,48)}
  const pose=[x,sourceY,s,f.w,f.h];
  const moved=!mirrorPose||pose.some((v,i)=>Math.abs(v-mirrorPose[i])>1);
  if(moved||f.time-mirrorTime>(budget()? .055:.116)||mirrorTime<0||paused||stopMotion){
   const q=mirror.getContext('2d'),src=eng.canvas,d=src.height/f.h;
   q.clearRect(0,0,232,140);
   q.drawImage(src,(x-s*.5)*d,(sourceY-s*.78)*d,s*d,s*.78*d,0,0,232,140);
   if(typeof skyDriver!=='undefined'&&skyPower>.006){
    const m=mistMap.getContext('2d');m.drawImage(skyDriver.element,0,0,196,48)
   }
   mirrorTime=f.time;mirrorPose=pose
  }
  const steps=budget()<2?12:25,dh=.36*s/steps;
  const hue=palettes[work.theme][3];
  aura(c,x,y,.30*s,.023*s,hue,alpha*.29);
  for(let j=0;j<steps*2;j++){
   const u=j/steps*.5,dx=sin(j*8.3+f.time*.22);
   c.globalAlpha=alpha*(1-u)**2*.52;c.fillStyle=hue;
   c.fillRect(x+dx*s*(.08+.32*u),y+u*.23*s,1+s*(.026+.019*sin(j*84)),.5)
  }
  for(let i=0;i<steps&&y+i*dh<f.h;i++){
   const u=i/steps,d=1+u*.24;
   if(typeof skyPower!=='undefined'&&skyPower>.003){
    c.globalAlpha=alpha*.31*(1-u)**2*skyPower;
    c.drawImage(mistMap,0,36*(1-u),196,2.7,-8+sin(i+f.time)*5,y+i*dh,f.w+16,dh+.6)
   }
   c.globalAlpha=alpha*.64*(1-u)**1.6;
   c.drawImage(mirror,0,140*(1-u-1/steps),232,140/steps,x-s*d/2+sin(i*13+f.time*1.8)*(.002+u*.024)*s,y+i*dh,s*d,dh+.7)
  }
  c.restore();
 }
 function reset(){
  if(journey)journey.reset(state.time);
  for(const set of [meteors,blooms,rings])for(const it of set)it.until=-1;
  lastBlaze=lastStreak=lastBeat=-99;cometAt=state.time+11+r()*8;flowerAt=state.time+19+r()*13;
  train=0;mirrorTime=stamp=-1
 }
 function restKey(f,p){return [f.w,f.h,work.theme,f.S.toFixed(3),f.M.toFixed(3),f.zoom.toFixed(3),f.angle.toFixed(3),f.pitch.toFixed(3),f.base,f.cy,p.rings,p.reflect,p.journey,p.glass,p.meteors,p.fireworks,p.shimmer,f.birth].join(",")}
 function render(f,force=false){
  const p=work.profile,t=f.time,b=f.birth;
  const still=(paused||stopMotion)&&f.amplitude+f.hit<.002;
  if(!force&&still&&resting&&frozenKey===restKey(f,p))return;
  resting=still;if(still)frozenKey=restKey(f,p);
  if(!force&&t!==stamp&&t-stamp<(budget()<1?.031:budget()<3?.015:.006))return;
  stamp=t;
  const show=f.S+f.M<.985&&b>4.75,swirl=b>1.18&&b<4.53;
  if(!paused&&!stopMotion){
   if(b>=8&&p.meteors&&p.frequency>0){
    if(train&&t>nextTrain&&p.shower){
     streak(f,clamp(showerX+(r()-.5)*.26,.14,.86),.061+r()*.205,.68);
     train--;nextTrain=t+.54+r()*.47
    }else if(t>=cometAt){
     if(p.shower&&budget()>0&&r()<.135){train=2;showerX=r()<.5?.23:.78;nextTrain=t+.68}
     streak(f)
    }
   }
   if(b>=8&&p.fireworks&&p.autoFire&&t>=flowerAt)launch(f)
  }
  const lake=show&&(p.reflect||p.rings&&(f.amplitude+f.hit>.006||b<7.9||rings.some(q=>q.until>t)));
  const shooting=p.meteors&&meteors.some(m=>m.until>t),burst=p.fireworks&&blooms.some(m=>m.until>t);
  const flight=journey&&journey.update(t,p.journey&&b>=8&&!paused&&!stopMotion&&work.mode!==2&&
    overlay.hidden&&!activeCard&&!waitingGift()&&!ceremony&&!document.hidden,work.quality===5?0:budget());
  if(!flight&&!swirl&&!shooting&&!burst&&!lake&&!f.contacts&&b>=2.5){
   if(!clear){surface.getContext('2d').clearRect(0,0,surface.width*3,surface.height*3);clear=true}
   return
  }
  clear=false;
  const {w,h,cx:x,scale}=f,s=scale*f.zoom,y=f.base,unit=min(w,h);
  const d=min(max(1,devicePixelRatio),budget()<1?1:1.63,Math.sqrt(1780000/(w*h)));
  const c=ctxFor(surface,d),col=palettes[work.theme];
  c.save();
  if(b<2.5){c.globalAlpha=.68*(1-rise(b,0,2.5));c.fillStyle='#020615';c.fillRect(0,0,w,h)}
  c.globalCompositeOperation='lighter';
  if(b<1.7){
   const fade=1-rise(b,.68,1.7);
   for(let i=1;i<158;i++){
    const u=(i*.61803+.018*sin(t*.12+i))%1,v=(i*.218159+.013*sin(t*.23+i*13))%1;
    c.fillStyle=col[3];c.globalAlpha=fade*(.19+.28*(1+sin(t*.74+i*2.4)));
    const z=.55+(i%8)*.147;c.fillRect(w*u,h*v,z,z);
    if(i%21===0)aura(c,w*u,h*v,6,6,col[4],fade*.31)
   }
  }
  if(lake){
   const alpha=clamp(1-f.S-f.M)**2*rise(b,4.75,5.1);
   if(p.reflect&&p.glass)reflection(c,f,x,y,s,alpha*p.glass*.012);
   if(p.rings)halo(c,f,col,x,y,s,alpha)
  }
  if(f.contacts)causticRipples(c,f,col,s);
  if(flight)journey.draw(c,f);
  if(swirl)leaders(c,f,s,col);
  if(shooting)for(const m of meteors)if(m.until>t)comet(c,m,f,p,col,unit);
  if(burst)for(const q of blooms)if(q.until>t)flower(c,q,f,col,unit);
  c.restore()
 }
 function leaders(c,f,s,col){
  // A narrow leading edge follows the same inclined orbits as the GPU dust.
  const sec=f.birth,gain=rise(sec,1.18,1.98)*(1-rise(sec,3.36,4.53));
  for(let arm=0;arm<3;arm++){
   const color=arm===0?col[5]:arm===1?col[3]:work.theme===1?'#d1baff':col[4];
   c.fillStyle=color;
   let previous=0;
   for(let i=0;i<(budget()?138:68);i++){
    const lag=i/(budget()?138:68),t=sec-lag*.67,q=.28+arm*.14;
    const h=rise(t,.72+q*.8+.38,3.71+q*.8+.38);
    const a=arm*2.0943951+q*.92+6.4*h+.33*t-.4*f.angle;
    const radius=(.82+.38*q+.32*h+.075*sin(a*3+2.5))*(1-h);
    const z=radius*sin(a),d=s*4.6/(4.6-z);
    const y=(.53*sin(a*1.44+arm*2.2)+.42*(.5-q)+.16*cos(2*a+arm*1.6))*(1-h);
    const x=f.cx+d*radius*cos(a),Y=f.cy-d*(y+z*(f.pitch-.105)+h*(.08*arm-.09));
    if(!i){
     aura(c,x,Y,s*.05,s*.05,color,gain*.83);
     c.globalAlpha=gain*.94;c.fillRect(x-1,Y-1,2.5,2.5);c.fillRect(x-9,Y-.4,18,.8);c.fillRect(x-.4,Y-9,.8,18)
    }else{
     const spread=s*(.001+.017*lag);
     c.globalAlpha=gain*(1-lag)**1.8;c.fillRect(x+spread*sin(i*7.3),Y+spread*cos(i*5.46),1.1,1.1);
     if(i<26){c.globalAlpha*=.23;c.fillRect(x, Y,clamp(previous-x,-4,4),.83)}
    }
    previous=x
   }
  }
 }
 return {streak,launch,beat,wave,reset,render,preview(f){journey?.preview(f.time)},retune(f){cometAt=f.time+3.1/max(.02,work.profile.frequency*.01)}}
}
const fxCanvas=$('#celestial'),celestial=observatory(fxCanvas);
