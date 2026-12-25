// The glassy curtains have a different sampling budget from the tree.
// Their slowly drifting, one-dimensional noise field is sampled per ray.
// The GPU integrates the vertical light profiles. Canvas uses the same field.
let lastSky=-1,skyPower=0,fadeUntil=0,skyRedraw=true,baseImage=null;
const sky=$('#sky'),skyDriver=skyLayer(sky);
const scratch=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
function skyLayer(canvas){
 const rand=random(5447),grid=Float32Array.from({length:8192},rand);
 function noise(t){
  const i=Math.floor(t),x=t-i,a=grid[i&8191],b=grid[(i+1)&8191];
  return a+(b-a)*x*x*(3-2*x)
 }
 const frag=`precision highp float;
 uniform sampler2D rays;
 uniform vec2 res;
 uniform float skyEnd;
 uniform vec4 customTint;
 uniform float flow;
 uniform float aspect;
 float gauss(float y){return exp2(-1.442695*y*y);}
 vec3 curtain(vec2 p,float layer){
  float x=p.x+(.4-p.x)*(.16-p.y)*.055+(.32-p.y)*(.035+layer*.011)/aspect + .014*sin(p.x*11.+p.y*8.+layer)*(.61-p.y)+.022*p.y*p.y;
  x=x*.91+.045;
  vec4 field=texture2D(rays,vec2(x,(layer+.5)/3.));
  float y=(field.x*.64-p.y);
  float edge=field.w*.026+.012;
  float weight=.128*gauss(y/.15)+.22*gauss(y/(edge*.77))
       +smoothstep(-.024,.048,y)*(.56*gauss(y/(.076+.07*field.w))+.16*gauss(y/.236));
  vec3 color=mix(vec3(.12,.88,.70),vec3(.08,.40,.85),smoothstep(.16,.68,field.z));
  color=mix(color,vec3(.46,.26,.84),smoothstep(.55,1.,field.z+max(0.,y)*.9));
  return weight*color*field.y;
 }
 void main(){
  vec2 p=vec2(gl_FragCoord.x/res.x,(1.-gl_FragCoord.y/res.y)*skyEnd);
  vec3 c=curtain(p,0.)+curtain(p,1.)+curtain(p,2.);
  float luminance=dot(c,vec3(.23,.60,.17));
  c=mix(c,customTint.rgb*luminance*1.6,customTint.a);
  c*=1.-smoothstep(.44,.64,p.y);
  float d=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  gl_FragColor=vec4(max(vec3(0.),c*flow+(d-.5)*.006),1.);
 }`;
 const vert='attribute vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }';
 let gpu=null;
 function init(){
  if(window.starBoot?.lite)return null;
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true});
  if(!gl)return null;
  const prog=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(prog,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('sky');
  gl.useProgram(prog);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const p=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for(const a of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.LINEAR);
  for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE);
  const u=name=>gl.getUniformLocation(prog,name),tint=u('customTint'),size=u('res'),power=u('flow'),ratio=u('aspect');
  gl.uniform1f(u('skyEnd'),.64);gl.uniform1i(u('rays'),0);
  let prev=0;
  return (w,h,columns,data,intensity,aspect)=>{
   gl.viewport(0,0,w,h);
   if(prev===columns)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,columns,3,gl.RGBA,gl.UNSIGNED_BYTE,data);
   else{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,columns,3,0,gl.RGBA,gl.UNSIGNED_BYTE,data);prev=columns}
   gl.uniform4f(tint,swatch[0],swatch[1],swatch[2],swatch[3]);gl.uniform2f(size,w,h);gl.uniform1f(power,intensity);gl.uniform1f(ratio,aspect);gl.drawArrays(gl.TRIANGLES,0,3)
  }
 }
 const recover=()=>{const next=canvas.cloneNode();canvas.replaceWith(next);canvas=next;gpu=null;skyRedraw=true};
 try{
  gpu=init();
  if(gpu){
   const source=canvas;
   source.addEventListener('webglcontextlost',e=>{e.preventDefault();if(gpu)recover()});
   source.addEventListener('webglcontextrestored',()=>{
    const backup=canvas;
    try{
     canvas=source;gpu=init();if(!gpu)throw Error('sky');
     backup.replaceWith(source);skyRedraw=true
    }catch{canvas=backup;gpu=null}
   })
  }
 }catch{recover()}
 const lut=new Float32Array(4096);
 for(let i=0;i<4096;i++){
  const y=(i-2048)/2500;
  lut[i]=.128*exp(-((y/.15)**2))+.22*exp(-((y/.017)**2))+clamp((y+.024)/.072)*(.56*exp(-((y/.108)**2))+.16*exp(-((y/.236)**2)))
 }
 let data,src;
 const swatch=new Float32Array(4);
 let tone='';
 function mixTint(next){
  if(next===tone)return;
  tone=next;
  swatch[3]=tone?.length===7?.68:0;
  if(swatch[3])for(let i=0;i<3;i++)swatch[i]=parseInt(tone.slice(1+2*i,3+2*i),16)/255
 }
 function field(n,time,aspect,portrait){
  if(!data||data.length!==n*12)data=new Uint8Array(n*12);
  const travel=(time+13)*.039;
  for(let sheet=0;sheet<3;sheet++){
   const s=sheet*390.7,t=travel*[.88,-.62,1.17][sheet];
   let j=sheet*n*4;
   for(let i=0;i<n;i++,j+=4){
    const x=((i+.5)/n-.045)/.91;
    const a=(x-.5)*clamp(aspect*.64,.85,1.6)+.5;
    const tide=noise(s+2.45*a+t*.49);
    const wave=a+.127*(tide-.5)+.036*(noise(46+s+a*6.7-t*.32+tide)-.5);

    const u=wave*5.84+t*.46+.048*sin(t*1.9+wave*3.6);
    const fold=.069*sin(1.53*u+sheet*3.96-1.28)+.045*sin(u*2.92+sheet*1.34+.97+t*.23)+.024*sin(4.77*u+sheet*2.6-t*.11);
    const curtain=.305+.021*noise(31+wave*2.3+t*1.28)+fold*(sheet===0?1:sheet===1?.68:.46)+.057*noise(80+s+wave*8-t*.21)-.059*sheet;
    const edge=curtain+.006*(noise(8+s+a*32+t*.38)-.4)+.002*(noise(s+a*102+t)-.5);
    const slow=noise(s+u*1.23),fine=noise(s+wave*128+t*2),high=noise(s+a*464+t*3.3);
    const filament=.694+.125*fine+.03*high+.181*noise(s+wave*22+t*1.07);
    const side=sin(x*10.7+.4+sheet*2.5+t*.35);
    let gain=(.36+.39*slow+.16*side+.096*sin(u*2.82+3*sheet))*filament;
    gain*=(.939+.14*noise(s+wave*6.4-1.8*t))*[1.06,.71,.54][sheet]*(portrait?.94:1);
    const blend=.42+.34*sin(u*.93+sheet*3.75-2.25)+.24*(noise(321+s+wave*7-t*.28)-.5)+.149*sheet-(sheet===0?.1:0);
    data[j]=clamp((edge+(portrait?.062:0))/.64)*255;
    data[j+1]=clamp(gain)*255;data[j+2]=clamp(blend)*255;data[j+3]=slow*255
   }
  }
 }
 function render(w,h,time,intensity,lvl,portrait){
  mixTint(work.profile.tintSky||'');
  const aspect=w/h,d=gpu?[.41,.52,.60,.72,.87][lvl]:[.265,.38,.46,.52,.58][lvl];
  const W=Math.round(min(w*d, gpu?1560:754)),H=Math.round(min(h*.64*d,gpu?860:336));
  const columns=gpu?min(1900,W*2):W;
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  field(columns,time,aspect,portrait);
  if(gpu){try{gpu(W,H,columns,data,intensity,aspect);return}catch{recover();return render(w,h,time,intensity,lvl,portrait)}}
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!src||src.width!==W||src.height!==H)src=ctx.createImageData(W,H);
  const px=src.data;
  for(let y=0,ind=0;y<H;y++){
   const v=(y+.5)/H*.64,lim=clamp((.64-v)/.20)*intensity;
   const bend0=(.16-v)*.055,warp=.014*(.61-v),rise=v*v*.022;
   for(let x=0;x<W;x++,ind+=4){
    let r=0,g=0,b=0;
    for(let k=0;k<3;k++){
     const bend=warp*sin(11*x/W+v*8+k)+rise;
     const column=clamp(((x+(.4*W-x)*bend0+W*((.32-v)*(.035+k*.011)/aspect+bend))*.91+W*.045)|0,0,W-1);
     const p=(k*W+column)*4,dy=data[p]*(.64/255)-v;
     const val=lut[(2048+2500*dy)|0]*data[p+1];
     const color=data[p+2]/255,blue=clamp((color-.16)*1.92),purple=clamp((color-.55+max(0,dy)*.9)*2.22);
     r+=val*(.12-.04*blue+.38*purple);g+=val*(.88-.48*blue-.14*purple);b+=val*(.70+.15*blue)
    }
    if(swatch[3]){
     const val=(r*.23+g*.60+b*.17)*1.6*swatch[3];
     r=.32*r+val*swatch[0];g=.32*g+val*swatch[1];b=.32*b+val*swatch[2]
    }
    px[ind]=r*lim;px[ind+1]=g*lim;px[ind+2]=b*lim;px[ind+3]=255
   }
  }
  ctx.putImageData(src,0,0)
 }
 return {render,get element(){return canvas},get gpu(){return !!gpu}}
}
function coverRect(img,w,h,zoom=1,x=0,y=0){
 const ratio=max(w/img.width,h/img.height)*zoom;
 const W=img.width*ratio,H=img.height*ratio;
 return [(w-W)*(.5+x/200),(h-H)*(.5+y/200),W,H]
}
function photoBackground(c,w,h,img){
 const blur=work.profile.blur*.01*min(w,h)*.095;
 const rect=coverRect(img,w,h,work.profile.backZ/100,work.profile.backX,work.profile.backY);
 if(blur>=.8){
  // Multi-pass separable downsampling also works on iOS Canvas without ctx.filter.
  let n=max(20,Math.floor(max(w,h)/max(1,blur*.72)));
  const tmp=scratch(w*n/max(w,h),h*n/max(w,h)),a=tmp.getContext('2d');
  a.drawImage(img,rect[0]*tmp.width/w,rect[1]*tmp.height/h,rect[2]*tmp.width/w,rect[3]*tmp.height/h);
  c.imageSmoothingEnabled=true;c.drawImage(tmp,0,0,w,h);
  c.globalAlpha=.32;
  for(const v of [1,-1]){
   c.drawImage(tmp,-blur*.33*(1+v),-blur*.33*(1-v),w+blur*.66,h+blur*.66)
  }
  c.globalAlpha=1
 }else c.drawImage(img,...rect);
 c.fillStyle='rgba(2,5,14,'+(1-work.profile.light/100)+')';c.fillRect(0,0,w,h);
 const vign=c.createLinearGradient(0,0,0,h);vign.addColorStop(0,'#02061342');vign.addColorStop(.5,'#0306180a');vign.addColorStop(1,'#01030eda');
 c.fillStyle=vign;c.fillRect(0,0,w,h)
}
const colorBanks=[
 ['#02091b','#0b1d42','#22618b','#030a18'],
 ['#01030d','#0b1130','#101d3c','#020514'],
 ['#060e24','#273f69','#79accf','#060d1d'],
 ['#140815','#421c25','#cd743b','#110915'],
 ['#010206','#050811','#080e19','#01030a']
];
let lakeGrade=null,gradeKey=-1;
function mountain(c,w,h,kind,horizon){
 if(!lake.naturalWidth)return;
 if(kind!==gradeKey){
  gradeKey=kind;lakeGrade=scratch(lake.naturalWidth,lake.naturalHeight);
  const a=lakeGrade.getContext('2d');a.drawImage(lake,0,0);
  let img;try{img=a.getImageData(0,0,lakeGrade.width,lakeGrade.height)}catch{img=null}
  if(img){const p=img.data;
  for(let i=0;i<p.length;i+=4){
   const v=p[i+1],golden=p[i]>p[i+1]*1.03&&p[i]>40;
   if(golden)continue;
   if(kind===3){p[i]=v*1.83;p[i+1]=v*1.01;p[i+2]=v*.73+6}
   else if(kind===2){p[i]=v*1.48;p[i+1]=v*1.82;p[i+2]=v*2.08+13}
   else{p[i]=v*.43;p[i+1]=v*.92;p[i+2]=v*1.49+10}
  }
  a.putImageData(img,0,0)}
 }
 const height=horizon/.83,width=max(w,height*1.32);
 c.save();c.globalAlpha=kind===2?.84:.90;
 const rr=lakeGrade.width,hh=lakeGrade.height;
 c.drawImage(lakeGrade,0,0,rr,hh*.83,(w-width)/2,0,width,horizon+.6);
 c.drawImage(lakeGrade,0,hh*.83,rr,hh*.17,(w-width)/2,horizon,width,h-horizon);
 c.restore();
}
function night(c,w,h,scale,model=state){
 const kind=work.profile.bg,X=model.cx,H=model.base,rand=random(732),mist=()=>rand()+rand()+rand()-1.5;
 if(kind===5&&work.media.back){photoBackground(c,w,h,work.media.back);return}
 const colors=colorBanks[kind]||colorBanks[0],warm=kind===3;
 const g=c.createLinearGradient(0,0,0,h);
 for(const [i,a] of [0,.35,.71,1].entries())g.addColorStop(a,colors[i]);
 c.fillStyle=g;c.fillRect(0,0,w,h);
 if(kind===0||kind===2||warm){
  const horizon=H-.051*scale;
  mountain(c,w,h,kind,horizon);
  const shade=c.createLinearGradient(0,0,0,h);
  shade.addColorStop(0,warm?'#17061999':'#030c2085');shade.addColorStop(.56,'#09103000');shade.addColorStop(1,'#020412ba');
  c.fillStyle=shade;c.fillRect(0,0,w,h);
  aura(c,X,H,scale*.83,scale*.36,warm?'#d58137':'#295799',.24);
  aura(c,X,horizon,w*.77,h*.22,warm?'#dd813b':'#309dad',.12)
 }
 c.save();c.globalCompositeOperation='lighter';
 if(kind===1){
  for(let i=0;i<450;i++){
   const x=rand()*w,v=rand(),y=.5*h+mist()*.23*h-(x/w-.5)*h*.6;
   aura(c,x,y,v*scale*.24,v*scale*.13,rand()>.47?'#3643aa':'#926fda',.025*rand())
  }
 }
 for(let i=0;i<(kind===4?85:kind===1?4100:620);i++){
  const x=rand()*w,y=kind===1&&i>1150?.5*h+mist()*.23*h-(x/w-.5)*h*.6:rand()*h*.72;
  if(y<0||y>h)continue;
  const v=rand()**8,r=.26+v*.79;
  c.globalAlpha=(.22+v*.62)*rand();c.fillStyle=warm?'#ffe6ac':'#bddaff';c.fillRect(x,y,r,r);
  if(v>.81&&i<880){aura(c,x,y,3+v*4,3+v*4,warm?'#ffba64':'#7dbcff',.20*rand());if(v>.93){c.globalAlpha=.34;c.fillRect(x-2.5,y,6,.62);c.fillRect(x,y-2.5,.62,6)}}
 }
 c.globalAlpha=1;
 const blue=warm?'#ed9054':'#7fb9ff';
 if(kind!==4){
  aura(c,X,H-scale*.37,scale*.49,scale*.55,blue,.083);
  aura(c,X,H-scale*.038,scale*.86,scale*.064,blue,.063)
 }
 aura(c,X,H,scale*.43,scale*.073,blue,.14);
 aura(c,X,H,scale*.235,scale*.014,blue,.49);
 aura(c,X,H,scale*.15,scale*.0038,warm?'#fff6c4':'#a7d8ff',.78);
 for(let i=0;i<330;i++){
  const v=rand()**2,x=X+mist()*(.28-.16*v)*scale;
  c.fillStyle=blue;c.globalAlpha=rand()*(1-v)*.53;
  c.fillRect(x,H+v*h*.147,rand()**3*scale*.035+.58,.41+rand()*.96)
 }
 c.restore()
}
let shiftX=0,shiftY=0;
function parallax(){
 const q=state.angle;
 const dx=Math.round(sin(q-.38)*min(13,state.w*.015)*3)/3,dy=Math.round((state.pitch-.02)*22);
 if(dx===shiftX&&dy===shiftY)return;
 shiftX=dx;shiftY=dy;
 land.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale(1.036)';
 skyDriver.element.style.transform='translate3d('+(-dx*.45)+'px,'+dy*.4+'px,0) scale(1.023)'
}
let transitionImage=null;
function landscape(fade=false){
 const {w,h,scale}=state;if(!scale)return;
 const r=min(1.8,devicePixelRatio,2400/max(w,h)),W=Math.round(w*r),H=Math.round(h*r);
 if(fade&&baseImage&&!stopMotion){
  transitionImage=scratch(W,H);transitionImage.getContext('2d').drawImage(land,0,0,W,H);fadeUntil=performance.now()+750
 }else{fadeUntil=0;transitionImage=null}
 if(!baseImage||baseImage.width!==W||baseImage.height!==H)baseImage=scratch(W,H);
 const a=baseImage.getContext('2d');a.setTransform(r,0,0,r,0,0);
 night(a,w,h,scale);
 if(land.width!==W||land.height!==H){land.width=W;land.height=H}
 const c=land.getContext('2d');c.drawImage(transitionImage||baseImage,0,0);
 skyRedraw=true;
}
function environment(t){
 parallax();
 if(transitionImage){
  const a=clamp(1-(fadeUntil-t)/750),c=land.getContext('2d');
  c.drawImage(transitionImage,0,0);c.globalAlpha=a*a*(3-2*a);
  c.drawImage(baseImage,0,0);c.globalAlpha=1;
  if(a===1)transitionImage=null
 }
 const {w,h,time,portrait}=state,amount=work.profile.aurora?work.profile.lightSky/100:0;
 if(!skyRedraw&&lastSky>=0&&t-lastSky<(skyDriver.gpu?[51,40,32,24,16]:[91,75,60,49,42])[tier])return;
 if(!skyRedraw&&amount===skyPower&&(!amount||paused||stopMotion))return;
 const elapsed=lastSky<0?3000:max(t-lastSky,0);
 skyPower+= (amount-skyPower)*(stopMotion?1:1-exp(-elapsed/235));
 if(abs(skyPower-amount)<.004)skyPower=amount;
 lastSky=t;skyRedraw=false;
 skyDriver.element.hidden=!skyPower;
 if(skyPower)skyDriver.render(w,h,state.skyClock??time,skyPower*(.62+.38*rise(state.birth??8,1.4,6.7)),tier,portrait)
}
function paintBackground(ctx,w,h){
 ctx.drawImage(land,(shiftX/state.w-.018)*w,(shiftY/state.h-.018)*h,w*1.036,h*1.036);
 if(skyPower){
  ctx.save();ctx.globalCompositeOperation='screen';ctx.drawImage(skyDriver.element,0,0,w,h*.64);ctx.restore()
 }
 ctx.drawImage(fxCanvas,0,0,w,h)
}
