// Memories in Starlight · Carbon × Silicon
// Tangent planes share the cone, camera, posture and continuous S/M weights
// used by Cosmos.warp/project. Canvas keeps the same projection on CPU fallback.
let photoPos=0,hits=[],lastM=0,selection=0;
const textures=new WeakMap(),exportPlanes=[],slots=Array.from({length:12},()=>({})),printSlots=slots.map(()=>({}));
const phases=[[],[.12],[-.81,.78],[.46,-1.17,.95],[.26,-1.06,.65]];
const rowsByCount=[[],[1],[1,1],[1,1,1],[1,1,2],[1,2,2],[1,1,2,2],[1,2,2,2],[1,2,2,3],[1,2,3,3],[1,1,2,3,3],[1,2,2,3,3],[1,2,2,3,4]];
const modPhoto=(i,n)=>(i%n+n)%n;
function hasVisiblePhotos(){
 if(work.showAlbum===false)return false;
 for(let i=0;i<work.photos.length;i++)if(work.album[i]?.on!==false)return true;
 return false
}
function updateNav(){
 const ids=photoIds();
 if(ids.length&&!ids.includes(photoIndex)){photoIndex=ids[0];photoPos=0}
 nav.hidden=work.mode!==2||!ids.length;
 nav.firstElementChild.hidden=nav.lastElementChild.hidden=ids.length<2
}
function turnPhoto(delta){
 const ids=photoIds(),n=ids.length;
 if(n>1){
  const j=modPhoto(max(0,ids.indexOf(photoIndex))+delta,n);
  photoIndex=ids[j];activeCard?.(delta);persistSoon();wake(900)
 }
}
function currentPhoto(){return work.photos[photoIndex]||null}
function dropTexture(img){
 const old=textures.get(img);
 if(old){for(const layer of Object.values(old))if(layer?.canvas)layer.canvas.width=layer.canvas.height=1}
 textures.delete(img)
}
function releaseAlbum(){
 selection=0;previousCard=null;
 for(const img of work.photos)freePhoto(img);
 hits.length=0;memories.width=memories.height=1;lastM=0;
 $('#keptPhoto').removeAttribute('src');$('#keptPhoto').hidden=true
}
function freePhoto(img){
 dropTexture(img);fileThumbs.delete(img);
 const cropped=cutCache.get(img)?.canvas;
 if(cropped){fileThumbs.delete(cropped);cropped.width=cropped.height=1}
 cutCache.delete(img);img.width=img.height=1
}
function paperTexture(i,size,light){
 const image=work.photos[i],m=work.album[i],label=m.title||m.date.replace(/-/g,' · ')||caption();
 let store=textures.get(image);
 if(!store){store={};textures.set(image,store)}
 const key=size>240?'large':'small',hit=store[key];
 if(hit&&hit.w===size&&hit.x===m.x&&hit.y===m.y&&hit.z===m.z&&hit.full===m.full&&hit.label===label)return hit.canvas;
 const canvas=hit?.canvas||scratch(size,size*1.177);
 canvas.width=size;canvas.height=Math.round(size*1.177);
 const c=canvas.getContext('2d'),w=size,h=canvas.height;
 const gradient=c.createLinearGradient(0,0,w*.84,h);
 gradient.addColorStop(0,'#fffef5');gradient.addColorStop(.58,'#f7f3e9');gradient.addColorStop(1,'#e6dfd5');
 c.fillStyle=gradient;c.fillRect(0,0,w,h);
 if(light){
  const rng=random(9837+i);
  for(let j=0;j<w*3;j++){c.fillStyle=j%2?'#6f503411':'#ffffff88';c.fillRect(rng()*w,rng()*h,1,1)}
 }
 const b=w*.06;
 c.save();c.translate(b,b*1.12);c.beginPath();c.rect(0,0,w-2*b,w-2*b);c.clip();
 paintWindow(c,image,m,w-2*b);c.restore();
 c.lineWidth=max(.6,w*.003);c.strokeStyle='#493e292e';c.strokeRect(b,b*1.12,w-2*b,w-2*b);
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#64553f';
 const hand=!m.title&&!m.date&&/^[\x20-\x7e]+$/.test(label);
 c.font=w*(hand?.091:.072)+'px '+(hand?scriptFamily:letterFamily);
 const glyphs=Array.from(label);
 c.fillText(glyphs.length>12&&!hand?glyphs.slice(0,11).join('')+'…':label,w*.5,w*1.052,w*.86);
 c.lineWidth=1;c.strokeStyle='#ffffffef';c.strokeRect(.5,.5,w-1,h-1);
 store[key]={canvas,w:size,x:m.x,y:m.y,z:m.z,full:m.full,label};return canvas
}
function arrangePlanes(f,list,count,ids){
 const {M,S,w,h,time,scale,cx,cy,zoom,portrait}=f,T=clamp(1-M-S),p=work.profile;
 const sc=scale*zoom,tall=p.stature*.01,wide=p.breadth*.01;
 const pitch=f.pitch-(.105+.308*f.opening)*T,tiers=rowsByCount[count],N=tiers.length;
 const cols=min(count,portrait?(count>8?3:count>4?3:2):count>6?4:3),rows=Math.ceil(count/cols);
 const span=min(w*(portrait?.908:.54),scale*(portrait?1.11:1.47));
 const gap=min(span/cols,scale*.98/rows/1.21,h*.62/rows/1.21);
 const floatSize=min(gap*.766,scale*(count<3?.29:.245))*clamp(.85+.15*zoom,.9,1.06);
 const hero=min(scale*(portrait?.44:.35),w*(portrait?.495:.17),h*.33)*clamp(zoom,.72,1.39);
 const base=clamp(.189-.0077*count,.098,.17)*min(1,tall**.68)*min(1,wide**.47);
 const pool=list===hits?slots:printSlots;
 list.length=0;
 for(let j=0,k=0,slot=0;j<count;j++,slot++){
  if(slot>=tiers[k]){k++;slot=0}
  const i=ids[j],a=pool[j],seed=2.39996*j+.61,ring=tiers[k];
  const v=count===1?.544:(N===2?.35:N===3?.298:.251)+k*((N===2?.781:.927)-(N===2?.35:N===3?.298:.251))/(N-1);
  const az=1.95+(count<5?phases[count][k]:((k%2?1:-1)*(.29+.09*k))+(ring===2?.45:ring===4?.18:0))+slot*PI*2/ring;
  const phi=az-f.angle-1.04*f.opening+.066*sin((.488-v*.91)*8-time*.47)+(.488-v*.91)*.18*sin(time*.71);
  const r=(.021+.394*v**1.07)*wide*(1+.018*f.bass+.007*sin(time*.43)),u=cos(phi),front=sin(phi),z=r*front;
  const x=r*u,y=(1.107-v*.91+.011*sin(seed)+.0026*sin(time*.82+seed))*tall-.619;
  const pe=4.6/(4.6-z),px=cx+sc*pe*x,py=cy-sc*pe*(y+pitch*z);
  const sw=(stopMotion?0:sin(time*(.68+.043*(j%4))+seed)*.032);
  // Camera-facing double-sided leaves swing on a short hanger. The
  // derivative of the perspective divide supplies the foreshortening.
  const face=.81*u+sw,dx=cos(face),dz=-sin(face)*front;
  const tx=dx+x*dz/(4.6-z),ty=-(pitch+(y+pitch*z)/(4.6-z))*dz;
  const roll=.126*sin(seed+1.08)+sw,treeSize=sc*base*pe;
  const row=Math.floor(j/cols),col=j%cols,across=min(cols,count-row*cols);
  const fx=cx+(col-(across-1)*.5)*gap+gap*(.052*sin(seed+time*.38)+.022*sin(.63*f.angle+seed));
  const fy=cy+(.057*scale)+(row-(rows-1)*.5)*gap*1.215+gap*.055*cos(seed+time*.45);
  let shift=modPhoto(j-photoPos+count*.5,count)-count*.5;
  if(count===2)shift=abs(shift);
  if(count===1)shift=0;
  const d=abs(shift),gallerySize=hero*(1-.23*min(d,1));
  const gx=cx+(count===2?(shift*(portrait?.97:1.2)-(portrait?.45:.57)):shift*(portrait?.84:1.13))*hero;
  const gy=cy-(portrait?18:8)+hero*.087*d+sin(time*.77+i*1.92)*4;
  const hanging=work.hang!==false;
  const reveal=rise(f.birth,4.15+v*.65,5.65+v*.84);
  const alpha=(hanging?T*(.52+.48*rise(front,-.73,.2))+S:0)+M*clamp(1.71-d);
  a.alpha=alpha*reveal;
  if(a.alpha<.012)continue;
  const arched=T*S*.14*sin(seed)*scale;
  a.i=i;a.x=T*px+S*fx+M*gx+arched;
  a.y=T*py+S*fy+M*gy-T*(1-T)*scale*.13;
  a.size=treeSize*T+floatSize*S*(1+.07*sin(seed+time*.49))+gallerySize*M;
  a.depth=T*z+S*.07*sin(seed+time*.49)-M*d;
  a.angle=T*roll+S*(.128*sin(seed)+sw)+M*(shift*.131+sw);
  a.tx=T*tx+S*(.974+.022*sin(time*.47+seed))+M*(1-.15*min(1,d));
  a.ty=T*ty+S*.024*sin(time*.47+seed);a.light=T*front+S*.65+M;
  a.anchor=T*T;a.back=front<0&&T>.55;
  list.push(a)
 }
 list.sort(byDepth);
 // Suppress line-of-sight collisions smoothly, back-to-front. No re-slotting
 // when a pair crosses the horizon, and no permanent state tied to the camera.
 for(let j=list.length-2;j>=0;j--){
  const a=list[j];
  for(let k=j+1;k<list.length;k++){
   const b=list[k],delta=max(abs(a.x-b.x)/(.5*(a.size*a.tx+b.size*b.tx)),abs(a.y-b.y)/(.59*(a.size+b.size)));
   if(delta<1.16){
    const mix=rise(b.alpha,.08,.54)*(1-rise(delta,.80,1.16))*(1-M);
    a.alpha*=1-.998*mix;
    a.size*=1-.089*mix
   }
  }
 }
 return list
}
function byDepth(a,b){return a.depth-b.depth}
const sceneIDs=[];
function paintKeepsakes(c,f,list,interactive){
 sceneIDs.length=0;
 if(work.showAlbum)for(let i=0;i<work.photos.length;i++)if(work.album[i]?.on!==false)sceneIDs.push(i);
 const fine=!interactive||tier>=2;
 arrangePlanes(f,list,sceneIDs.length,sceneIDs);
 for(const a of list){
  if(a.alpha<.02)continue;
  const s=a.size,h=s*1.177,dx=-s*.5,dy=-h*.5,glint=.52+.41*a.light+.06*f.high;
  // No large textures for satellites outside the gallery focal plane.
  const texture=paperTexture(a.i,s>134||f.M>.48&&a.depth>-.65?(fine?512:320):fine?224:128,fine);
  c.save();c.globalAlpha=a.alpha;c.translate(a.x,a.y);c.rotate(a.angle);
  c.transform(a.tx,a.ty,0,1,0,0);
  if(a.anchor>.02){
   c.globalAlpha=a.alpha*a.anchor;c.lineWidth=clamp(s*.013,.74,1.4);
   c.strokeStyle='#eed6a4';c.beginPath();c.moveTo(0,dy+s*.045);c.quadraticCurveTo(-s*.012,dy-s*.115,s*(.029-a.angle),dy-s*.227);c.stroke();
   c.fillStyle='#ffebc3';c.beginPath();c.arc(s*(.029-a.angle),dy-s*.227,max(1,s*.024),0,PI*2);c.fill();
   c.globalAlpha=a.alpha
  }
  if(fine){
   c.fillStyle='#02091a28';c.fillRect(dx-s*.038,dy+s*.018,s*1.075,h+s*.063);
   c.fillStyle='#03091f4a';c.fillRect(dx-s*.01,dy+s*.034,s*1.03,h+s*.009)
  }
  c.fillStyle=a.back?'#9e9a97':'#b1a79a';c.fillRect(dx+max(.53,s*.009),dy+max(.94,s*.015),s,h);
  c.drawImage(texture,dx,dy,s,h);
  c.fillStyle='#172c54';c.globalAlpha=a.alpha*clamp(.216-.205*glint,0,.33);c.fillRect(dx,dy,s,h);
  c.fillStyle='#fff4de';c.globalAlpha=a.alpha*(.47+.45*glint);c.fillRect(dx,dy,s,max(.65,.008*s));
  if(a.anchor>.02){
   c.globalAlpha=a.alpha*a.anchor;c.fillStyle='#896331';c.fillRect(-s*.054,dy-s*.047,s*.113,s*.098);
   c.fillStyle='#e6c186';c.fillRect(-s*.052,dy-s*.05,s*.097,s*.089);
   c.fillStyle='#fff0c7';c.fillRect(-s*.042,dy-s*.045,s*.064,s*.022)
  }
  c.restore()
 }
}
// The photo overlay is otherwise transparent. Clear only the union occupied
// by the previous frame, with enough margin for the cord, penumbra and roll.
const dirtyPhoto={x:0,y:0,w:0,h:0};
function prepareLayer(f,d){
 const W=Math.round(f.w*d),H=Math.round(f.h*d);
 const c=memories.getContext('2d'),r=dirtyPhoto;
 if(memories.width!==W||memories.height!==H){
  memories.width=W;memories.height=H
 }else{
  c.setTransform(1,0,0,1,0,0);
  if(r.w>0)c.clearRect(r.x,r.y,r.w,r.h)
 }
 c.setTransform(d,0,0,d,0,0);return c
}
function drawPhotos(dt){
 if(!work.photos.length||!work.showAlbum||!work.hang&&state.M<.002||!hasVisiblePhotos()){
  if(lastM){memories.width=memories.height=1;hits.length=lastM=0}
  return
 }
 const f=state,d=min(devicePixelRatio,tier<2?1:1.75,(tier<2?1300:2400)/max(f.w,f.h));
 lastM=1;
 const count=work.photos.length;
 let active=0,visible=0;
 for(let i=0;i<count;i++)if(photoVisible(i)){if(i===photoIndex)active=visible;visible++}
 const offset=modPhoto(active-photoPos+visible*.5,visible)-visible*.5;
 photoPos+=offset*(stopMotion?1:1-exp(-10*dt));
 if(abs(offset)<.0002)photoPos=active;
 paintKeepsakes(prepareLayer(f,d),f,hits,true);
 let x0=f.w,y0=f.h,x1=0,y1=0;
 for(const a of hits){
  if(a.alpha<.02)continue;
  const r=a.size*1.07+3;x0=min(x0,a.x-r);y0=min(y0,a.y-r);x1=max(x1,a.x+r);y1=max(y1,a.y+r)
 }
 dirtyPhoto.x=Math.floor(x0*d);dirtyPhoto.y=Math.floor(y0*d);
 dirtyPhoto.w=Math.ceil((x1-x0)*d)+2;dirtyPhoto.h=Math.ceil((y1-y0)*d)+2
}
function photoHit(x,y){
 for(let j=hits.length-1;j>=0;j--){
  const a=hits[j];if(a.alpha<.22)continue;
  const X=x-a.x,Y=y-a.y,C=cos(a.angle),S=sin(a.angle),u=(X*C+Y*S)/a.tx,v=Y*C-X*S-u*a.ty;
  if(abs(u)<max(16,a.size*.52)&&abs(v)<max(16,a.size*.61))return a.i
 }
 return -1
}
