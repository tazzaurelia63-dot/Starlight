'use strict';
(()=>{
const boot=window.starBoot;boot.step('engine');
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),{renderer,dimensions,palettes,clamp,random}=Cosmos;
const {min,max,cos,sin,abs,exp,PI}=Math;
const icons={
 mail:'M3 5h18v14H3z M3 6l9 7 9-7 M3 19l6-6 M21 19l-6-6',
 edit:'M15 5l4 4M4 16L16.8 3.2a1.7 1.7 0 0 1 2.4 0l1.6 1.6a1.7 1.7 0 0 1 0 2.4L8 20l-5 1 1-5Z',
 music:'M9 17V5l11-2v12M9 17c0 4-7 5-7 1s7-5 7-1ZM20 15c0 4-7 5-7 1s7-5 7-1ZM9 9l11-2',
 playing:'M3 9v6m4-10v14m5-17v20m5-16v12m4-9v6',
 hand:'M7 12V5a1.75 1.75 0 0 1 3.5 0v6-8a1.75 1.75 0 0 1 3.5 0v8-6.4a1.75 1.75 0 0 1 3.5 0V12 8a1.75 1.75 0 0 1 3.5 0v6a8 8 0 0 1-8 8c-3.4 0-5.5-1.7-7-4L2.5 12a1.8 1.8 0 0 1 3-2L7 12Z',
 settings:'M4 7h5m4 0h7M4 17h9m4 0h3M13 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM17 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
 eye:'M2 12Q12-4 22 12Q12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
 full:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
 exit:'M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5',
 tree:'M12 2 6.7 9H9l-5 5h3l-4 5h18l-4-5h3l-5-5h2.3L12 2ZM12 19v3',
 stars:'M10 3q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9Zm9-2v6m-3-3h6m-3 12v5m-2.5-2.5h5',
 photo:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2Zm-2 13 5-5 3.5 3.5L16 11l5 5M10 8.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z',
 gift:'M3 8h18v4H3ZM5 12v9h14v-9M12 8v13m0-13C1 8 6-3 10 4l2 4Zm0 0c11 0 6-11 2-4Z',
 share:'M5 10H3v10q0 1 1 1h16q1 0 1-1V10h-2M12 15V2m-4 4 4-4 4 4',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 5 2.1Q12 12 12 14m0 3v.1',
 camera:'M3 7h4l2-3h6l2 3h4q1 0 1 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 1-2ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
 prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',close:'M6 6l12 12M18 6 6 18',plus:'M5 12h14m-7-7v14',minus:'M5 12h14',link:'M10 14l4-4m-6 2-2 2a3 3 0 0 0 4 4l3-3m-2-6 3-3a3 3 0 0 1 4 4l-2 2',
 check:'M4 13l5 5L20 6',save:'M3 15v5h18v-5m-9-1V3m-4 7 4 4 4-4'
};
const icon=i=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>';
for(const el of all('[data-i]')){el.insertAdjacentHTML('afterbegin',icon(el.dataset.i));if(el.ariaLabel)el.title=el.ariaLabel}
const land=$('#land'),orbits=$('#orbits'),words=$('#words'),memories=$('#memories'),touch=$('#touch'),meter=$('#meter'),lake=new Image();
const names=['圣诞树','星空','记忆'],levels=['自动','极致','均衡','流畅','高画质','省电'],defaultWish='愿你岁岁欢喜，年年有光';
const cleanText=(s,n)=>Array.from((s||'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim()).slice(0,n).join('');
// The card lives in an inert template so a multi-megabyte photo payload
// never becomes part of a script or its content policy.
const packedGift=$('#packedGift');
let seed=window.postcardInput;
if(packedGift){
 const text=(packedGift.content||packedGift).textContent;
 if(text.indexOf('#gift')>=0)try{seed=readEmbeddedCard(text)}catch{seed='#invalid'}
 packedGift.remove()
}
const originalHash=normalizeCardInput(seed);seed=null;delete window.postcardInput;

//%store%
let photoIndex=0,activeCard=null,dragging=false,playing=false,paused=false,stopMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
// The lake plane is a layout coordinate, not a camera/zoom coordinate.
function groundTree(f){
 const mix=clamp(1-f.S-f.M);
 if(Number.isFinite(f.base))f.cy=f.base-.619*f.scale*(1+(f.zoom-1)*mix)
}
const state={snow:.42,time:0,M:+(work.mode===2),S:+(work.mode===1),angle:.38,pitch:.02,zoom:1,lod:1,glow:1,birth:stopMotion?8:0,bass:0,mid:0,high:0,hit:0,amplitude:0,flow:0,waveAge:9,opening:0};
let theta=state.angle,tilt=.02,speed=0,scaleTo=1;
let statusTimer;
function note(s,ms=2600){const el=$('#status');clearTimeout(statusTimer);el.textContent=s;el.classList.add('show');statusTimer=setTimeout(()=>el.classList.remove('show'),ms)}
function ctxFor(c,d){
 const {w,h}=state,W=Math.round(w*d),H=Math.round(h*d);
 if(c.width!==W||c.height!==H){c.width=W;c.height=H}
 const ctx=c.getContext('2d');ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);return ctx
}
function aura(c,x,y,rx,ry,color,alpha){
 c.save();c.translate(x,y);c.scale(rx,ry);
 const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,color);g.addColorStop(.45,color+'77');g.addColorStop(1,color+'00');
 c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
//%scene%
//%pulse%
//%journey%
//%celestial%
// Cache a lens profile at a high sample rate. Only its small dirty
// rectangle moves. The same optical layer is included in exported gifts.
var lens,apexTheme=-1;
function makeLens(){
 const image=document.createElement('canvas');image.width=image.height=768;
 const c=image.getContext('2d'),[,low,blue,ice,accent,white]=palettes[work.theme];
 c.translate(384,384);c.scale(384,384);
 c.globalCompositeOperation='lighter';
 function halo(radius,alpha,color,stretch=1){
  c.save();c.scale(1,stretch);
  const g=c.createRadialGradient(0,0,0,0,0,radius);
  for(const [p,a] of [[0,255],[.2,169],[.43,76],[.74,17],[1,0]])g.addColorStop(p,color+a.toString(16).padStart(2,'0'));
  c.fillStyle=g;c.globalAlpha=alpha;c.fillRect(-1,-1,2,2);c.restore()
 }
 function ray(angle,length,width,power,color){
  c.save();c.rotate(angle);
  const g=c.createLinearGradient(0,0,length,0);
  g.addColorStop(0,'#ffffff');g.addColorStop(.12,white);g.addColorStop(.43,color+'9d');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.globalAlpha=power;
  c.beginPath();c.moveTo(0,-width);c.bezierCurveTo(length*.13,-width*.07,length*.23,-.003,length,0);
  c.bezierCurveTo(length*.23,.003,length*.13,width*.07,0,width);c.fill();c.restore()
 }
 halo(.97,.30,accent);halo(.44,.59,blue);halo(.24,.87,accent);
 halo(.98,.36,accent,.036);halo(.63,.23,ice,.012);
 const rand=random(96);
 for(let j=0;j<72;j++)ray(rand()*2*PI,.10+rand()**2*.33,.006,.18+.35*rand(),accent);
 for(let j=0;j<8;j++){
  let len=j%2?.37:j%4===0?.76:j===6?.91:.74;
  ray(j*PI/4,len,j%2?.034:.074,j%2?.95:1,ice);
  ray(j*PI/4+.008,len*1.1,.011,.9,white)
 }
 halo(.143,.87,'#ffffff');halo(.09,1,'#ffffff');
 return image
}
function drawOrbits(f,target=orbits,exportScale=0){
 const {w,h,time,cy,opening}=f,d=exportScale||min(eng.cpu&&tier===0?.98:max(devicePixelRatio,1.25),2,Math.sqrt(2600000/(w*h)));
 const W=Math.round(w*d),H=Math.round(h*d);
 if(target.width!==W||target.height!==H){target.width=W;target.height=H}
 const c=target.getContext('2d');c.setTransform(d,0,0,d,0,0);
 if(target.oldBox){const [s,y,x]=target.oldBox;c.clearRect(x-s-2,y-s-2,s*2+4,s*2+4);target.oldBox=null}
 const a=clamp(1-f.M-f.S)**2*rise(f.birth,4.78,5.69)*(1-opening)**2;
 if(a<.003)return;
 if(work.theme!==apexTheme){lens=makeLens();apexTheme=work.theme}
 const sc=f.scale*f.zoom,s=sc*.134*(1+.41*(f.spark||0)+.13*(f.illume||0)+.23*f.high+.35*Math.exp(-(((f.birth-5.53)/.44)**2)))*(.983+.042*sin(time*1.66)+.021*cos(time*2.92));
 const y=tipY(f)+sc*.603*opening;
 c.globalAlpha=Math.min(1,a*(f.lights??1)*(.5+.5*(f.bloom??1)));c.globalCompositeOperation='source-over';
 c.save();c.translate(f.cx,y);
 const style=work.profile.beacon;
 if(style===1)c.rotate(.785+.044*sin(time*.6));
 if(style===2){c.globalAlpha*=.85;c.scale(.80,.80)}
 c.drawImage(lens,-s,-s,s*2,s*2);
 const tint=palettes[work.theme];c.globalCompositeOperation='lighter';
 if(style===2){
  c.rotate(-.33);c.strokeStyle=tint[3];c.globalAlpha=.62*a;c.lineWidth=.8;
  c.beginPath();c.ellipse(0,0,s*.47,s*.134,0,0,2*PI);c.stroke()
 }
 c.fillStyle=tint[5];
 for(let j=0;j<(tier>0?41:16);j++){
  const q=j*2.4+time*(.19+.17*sin(j)),r=s*(.21+.38*(j%9)/9);
  c.globalAlpha=a*(.36+.31*sin(q*3+time));c.fillRect(r*cos(q),r*sin(q)*.71,1.28,1.28)
 }
 c.restore();c.globalAlpha=1;
 target.oldBox=[s,y,f.cx]
}
//%identity%
// The navigation is fixed. Only the cards move, and only while the memory scene is visible.
//%mementos%
const nav=$('#photoNav');
function changeMode(i){
 wake(1100);
 work.mode=i;updateNav();
 all('#modes button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
 $('#spoken').textContent=describeCard();
 scaleTo=1;tilt=.02;speed=0;
 if(i!==0)theta=Math.round(theta/(2*PI))*PI*2;
 if(stopMotion)state.angle=theta; if(loaded)persistSoon()
}
all('#modes button').forEach((b,i)=>b.onclick=()=>{
 const again=i===0&&work.mode===0&&state.M+state.S<.01;
 changeMode(i);
 if(again){if(intro<1)finishEntry();else replayBirth()}
});
$('#photoNav button').onclick=()=>turnPhoto(-1);
$('#photoNav button:last-child').onclick=()=>turnPhoto(1);
$('#viewPhoto').onclick=()=>viewer();
const eng=renderer($('#space'),back=>{preset();wake(700);note(back?'已恢复 WebGL 渲染':'已切换为 Canvas 兼容渲染')},boot.lite);
eng.theme(work.theme);document.body.dataset.theme=String(work.theme);
const small=matchMedia('(pointer:coarse)').matches||innerWidth<760;
const weak=navigator.deviceMemory<=3||navigator.hardwareConcurrency<4;
// Smooth density separately from resolution, so changing tiers never re-seeds a scene.
let tier=3,lodTo=1,nextD=1,ratio=1,adaptTimer=0,good=0,bad=0,ceiling=60;
const timing=new Float32Array(240);
const cadence=new Float32Array(8);
let countWindows=0,stableStep=16.6667,median=0,slowRate=0,limitNext=0;
let n=0,elapsed=0,last=0,frameId=0,particles=0,fps=0,avg=0,p95=0,stalls=0,maxFPS=0,loaded=false;
function configure(level,instant=false){
 tier=clamp(level,0,4);
 const {w,h}=state;
 const pixels=(eng.cpu?[.52,.91,1.34,2.12,3.36]:[.72,1.06,1.5,2.2,3.6])[tier]*1e6*(small?.79:1);
 nextD=min(max(1,devicePixelRatio),[.84,1.04,1.32,1.7,2.12][tier],sqrtCap(pixels/(w*h)));
 lodTo=eng.cpu?[.083,.146,.204,.285,.46][tier]:[.225,.365,.56,.81,1][tier];
 if(work.quality===5){nextD=min(.75,nextD);lodTo*=.85}
 if(instant){state.lod=lodTo*work.profile.density/100;ratio=nextD;bufferSize()}
 adaptTimer=0;good=bad=0
}
function sqrtCap(x){return max(.44,Math.sqrt(x))}
function bufferSize(){
 const c=eng.canvas,W=Math.round(state.w*ratio),H=Math.round(state.h*ratio);
 if(c.width!==W||c.height!==H){c.width=W;c.height=H}
}
function preset(){
 const q=boot.lite?0:work.quality===0?(eng.cpu||weak?1:small?2:3):[0,4,2,0,3,0][work.quality];configure(q,true);
 adaptTimer=0;resetMeter()
}
function resetMeter(){n=elapsed=0;last=limitNext=0}
function measure(t,ms){
 if(ms<=0)return;
 timing[n++]=ms;elapsed+=ms;
 if(n<timing.length&&elapsed<1050)return;
 avg=elapsed/n;fps=1000/avg;
 const sample=timing.slice(0,n).sort();p95=sample[Math.ceil(.95*n)-1];
 stalls=sample.reduce((a,v)=>a+(v>50),0);
 // Recent windows only. Estimate the display interval separately from
 // overdraw stalls. A single fast frame cannot pin the governor to 120 Hz.
 median=sample[Math.floor(n*.5)];
 cadence[countWindows++%8]=sample[Math.floor(n*.18)]||16.67;
 const history=cadence.slice(0,min(countWindows,8)).sort();
 stableStep=history[Math.floor(history.length*.34)];
 const hz=1000/max(4,stableStep);
 ceiling=hz>=176?Math.round(hz):hz>=134?144:hz>=105?120:hz>=78?90:hz>=46?60:30;
 const reference=1000/ceiling;
 slowRate=sample.reduce((sum,val)=>sum+(val>reference*1.43),0)/n;
 if(!meter.hidden){
  meter.value=(eng.cpu?'Canvas':'WebGL')+' · '+levels[work.quality]+' / L'+(tier+1)+'\n'+fps.toFixed(1)+' FPS  '+ms.toFixed(1)+' ms\n均值 '+avg.toFixed(1)+'  P95 '+p95.toFixed(1)+' ms\n'+'中位 '+median.toFixed(1)+'  慢帧 '+Math.round(100*slowRate)+'%\n'+particles+' 粒子 · '+stalls+' 超 50ms\n'+eng.canvas.width+' × '+eng.canvas.height+(playing?'\n'+(prism?'低 '+Math.round(state.bass*100)+'   中 '+Math.round(state.mid*100)+'   高 '+Math.round(state.high*100):'音频分析不可用'):'')
 }
 adaptTimer+=elapsed;
 if(!boot.lite&&work.quality===0&&!stopMotion&&!paused){
  const goal=1000/ceiling;
  const heavy=(state.fxCost||0)>.64||state.lod>.7||eng.canvas.width*eng.canvas.height>1800000;
  const strained=median>goal*1.22||slowRate>.17||p95>goal*2.1||avg>goal*1.22||avg>38||(ceiling===30&&tier>1);
  bad=strained?bad+1:max(0,bad-1);
  good=!strained&&ceiling>=60&&avg<goal*1.061&&p95<goal*1.31&&slowRate<.035?good+1:0;
  if(tier>0&&bad>=2&&adaptTimer>=3350)configure(tier-1);
  else if(tier<(eng.cpu?2:small||weak?3:4)&&good>=8&&adaptTimer>=(heavy?14200:10800))configure(tier+1)
 }
 elapsed=0;n=0
}
//%wake%
function layout(){
 wake(400);
 const ed=document.body.classList.contains('editing');
 const w=$('#world').clientWidth||innerWidth,h=$('#world').clientHeight||innerHeight;
 const top=ed?0:parseFloat(getComputedStyle($('header')).paddingTop)||0;
 const bot=ed?0:h-$('.dock').getBoundingClientRect().top;state.padTop=top;state.padBottom=bot;
 Object.assign(state,dimensions(w,h,top,0));
 Object.assign(state,composition(w,h,top,bot));
 greeting();
 if(!loaded&&state.M===1&&!hasVisiblePhotos())state.zoom=min(1,w*.624/state.scale);
 if(!loaded)preset();else configure(tier,true);
 landscape()
}
let resizeJob;
window.addEventListener('resize',()=>{cancelAnimationFrame(resizeJob);resizeJob=requestAnimationFrame(layout)});
lake.onload=()=>{try{landscape(true)}catch{lakeGrade=null;gradeKey=-1}};
lake.src=lakeSource;
try{if(typeof document.fonts?.load==='function')document.fonts.load('60px Vibes','Merry Christmas').then(()=>{if(loaded)layout()}).catch(()=>{})}catch{}
let tickStill=null,remaining=0,intro=state.birth/8;
//%arrival%
// A permanently broken canvas must not start an exception loop.
let renderHalted=false;
function animate(t){
 if(renderHalted)return;
 try{drawFrame(t)}catch{
  renderHalted=true;cancelAnimationFrame(frameId);frameId=0;
  boot.fail('画面绘制失败 · frame。请尝试兼容模式。');
  try{stopHands()}catch{}
 }
}
function drawFrame(t){
 if(document.hidden)return;
 frameId=0;
 const still=stopMotion||paused;if(tickStill!==still){tickStill=still;document.body.classList.toggle('reduced6',still)}
 if(!still||t<awakeUntil||dragging||hydrating||state.capturePreview||isRecording())frameId=requestAnimationFrame(animate);
 if(work.quality===5&&!dragging&&!state.capturePreview&&!still){
  if(t+.7<limitNext)return;
  limitNext=(limitNext&&t-limitNext<33?limitNext:t)+1000/30
 }
 const ms=last?t-last:0;last=t;if(!still)measure(t,ms);
 const dt=min(.23,ms*.001),f=state;
 if(!frameId){last=0;limitNext=0;if(!meter.hidden)meter.value='已静止 · 按需绘制'}
 const ease=k=>1-exp(-dt*k);
 if(!paused&&!stopMotion){
  f.time+=dt;
  if(!dragging&&!userTracking)theta+=dt*(work.profile.speed/100)*(work.mode===0?.105:work.mode===1?.038:.026);
  if(!dragging){theta+=speed*(1-exp(-4.4*dt))/4.4;speed*=exp(-4.4*dt)}
 }
 arrival(f,dt);
 if(waitingGift())f.birth=0;
 updateAudio(f,dt);
 advanceField(f,dt);
 f.angle+=(theta-f.angle)*(stopMotion?1:ease(dragging?32:9));
 f.pitch+=(tilt-f.pitch)*(stopMotion?1:ease(13));

 const step=stopMotion?1:ease(3.04);
 const targetMode=ceremony||waitingGift()?0:work.mode;
 f.S+=(+(targetMode===1)-f.S)*step;
 f.M+=(+(targetMode===2)-f.M)*step;
 // Fit the unframed heart on narrow displays, retaining manual pinch zoom.
 const fit=hasVisiblePhotos()?1:min(1,(f.portrait?.624:.40)*f.w/f.scale);
 f.zoom+=(scaleTo*(1+(fit-1)*f.M)*(.864+.136*rise(f.birth,.77,7.12))-f.zoom)*(stopMotion?1:ease(13));
 groundTree(f);
 const targetDensity=lodTo*work.profile.density/100;
 f.lod+=(targetDensity-f.lod)*ease(3.75);
 f.lights=work.profile.luma/100*(1+.106*f.amplitude+.082*f.bass);f.threadLight=work.profile.ribbon/100;f.bloom=work.profile.shine/100*(1+.15*f.bass+.06*f.high);
 f.glow+=((.73+.27*f.lod)*(.52+.48*f.bloom)-f.glow)*ease(3);
 if(abs(ratio-nextD)>.001&&t>remaining){
  ratio+=clamp(nextD-ratio,-.16,.16);remaining=t+270;bufferSize()
 }
 f.snow+=((work.profile.snow?work.profile.flakes/100:0)-f.snow)*ease(6);environment(t);drawOrbits(f);particles=eng.draw(f);celestial.render(f);drawPhotos(dt);afterPaint(f,t);
 if(f.capturePreview){const canvas=f.capturePreview;f.capturePreview=null;if(canvas.isConnected&&canvas.clientWidth)cardPreview(canvas)}
 if(!loaded){loaded=true;if(!hydrating)$('#loading').hidden=true;boot.ready();try{performance.mark?.('starlight-ready')}catch{}}
}
let userTracking=false;

const overlay=$('#backdrop'),body=$('#contents'),title=$('#headline'),close=$('.close');
let focusBefore=null,cleanup=null;
function openSheet(label,html,large=false){
 wake(560);
 if(intro<1)finishEntry();
 if(overlay.hidden)focusBefore=document.activeElement;
 if(cleanup)cleanup();cleanup=activeCard=null;
 overlay.classList.remove('editor');
 title.textContent=label;body.innerHTML=html;
 $('#sheet').classList.toggle('large',large);
 overlay.hidden=false;body.scrollTop=0;
 close.focus({preventScroll:true});
 clearPointers()
}
function dismiss(){
 if(exitViewer){exitViewer();return}
 overlay.hidden=true;overlay.classList.remove('editor');
 if(cleanup)cleanup();
 activeCard=cleanup=null;body.replaceChildren();
 if(focusBefore?.isConnected)focusBefore.focus({preventScroll:true})
}
close.onclick=dismiss;
overlay.onclick=e=>{if(e.target===overlay)dismiss()};
function clean(turn){
 document.body.classList.toggle('clean',turn);
 for(const e of all('.chrome'))e.inert=turn;
 if(turn){if(session)stopHands();touch.focus({preventScroll:true});note('轻点画面或按 Esc 恢复操作',1650)}
 else $('#status').classList.remove('show')
}
const isClean=()=>document.body.classList.contains('clean');
$('#focus').onclick=()=>clean(true);
const full=$('#full'),root=document.documentElement;
const expanded=()=>document.fullscreenElement||document.webkitFullscreenElement;
function syncFull(){
 full.innerHTML=icon(expanded()?'exit':'full');full.title=expanded()?'退出全屏':'全屏展示';full.setAttribute('aria-label',full.title)
}
async function fullscreen(){
 try{
  if(expanded())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root)
 }catch{clean(true);note('此浏览器限制全屏，已进入纯净模式。轻点可恢复',3300)}
}
document.addEventListener('fullscreenchange',syncFull);document.addEventListener('webkitfullscreenchange',syncFull);full.onclick=fullscreen;
//%physics%
function zoom(z){scaleTo=clamp(z,.56,2.45);persistSoon()}
function reset(){theta=Math.round(theta/(PI*2))*PI*2+(work.mode===2?0:.38);speed=0;tilt=.02;scaleTo=1;persistSoon()}
const points=new Map();
let moved=false,x0,y0,prevD=0,startAt=0,prevAt=0;
function clearPointers(){endPull();pointerMode='';dragging=false;points.clear();prevD=0;speed=0}
function distance(){const a=points.values(),v=a.next().value,u=a.next().value;return Math.hypot(v.x-u.x,v.y-u.y)}
touch.onpointerdown=e=>{
 if(e.button!==0||!overlay.hidden)return;
 if(points.size===0){moved=false;startAt=prevAt=e.timeStamp;x0=e.clientX;y0=e.clientY}
 dragging=true;speed=0;
 points.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(points.size===1){
  if(photoHit(e.clientX,e.clientY)>=0)pointerMode='turn';
  else beginGesture(e)
 }
 if(points.size>1){endPull();pointerMode='zoom';prevD=distance();moved=true;
  impulse(projectTouch(state,e.clientX,e.clientY),1.22)
 }
 try{touch.setPointerCapture(e.pointerId)}catch{}
};
touch.onpointermove=e=>{
 const pt=points.get(e.pointerId);if(!pt)return;
 const dx=e.clientX-pt.x,dy=e.clientY-pt.y;
 pt.x=e.clientX;pt.y=e.clientY;
 if(points.size>1){const d=distance();if(prevD>5)zoom(scaleTo*d/prevD);prevD=d;return}
 if(abs(e.clientX-x0)+abs(e.clientY-y0)>6)moved=true;
 if(pointerMode==='zoom'||brush(e)||!moved)return;
 const da=dx*3.7/max(270,state.scale);
 theta+=da;tilt=clamp(tilt-dy*.00115,-.19,.22);
 speed=clamp(.42*speed+.58*da*1000/max(8,e.timeStamp-prevAt),-3.8,3.8);prevAt=e.timeStamp
};
touch.onpointerup=e=>{
 if(!points.delete(e.pointerId))return;
 const pulled=!!pull;endPull();if(points.size)return;
 if(pulled)moved=true;
 dragging=false;persistSoon();if(e.timeStamp-prevAt>95)speed=0;
 if(!moved&&e.timeStamp-startAt<900){
  if(isClean()){clean(false);return}
  const picked=photoHit(e.clientX,e.clientY);
  if(picked>=0){photoIndex=picked;viewer();persistSoon();return}
  if(tapStar(e))return;
  const px=e.clientX/state.w,py=e.clientY/state.h;
  const side=abs(e.clientX-state.cx)>max(28,(e.clientY-state.cy+.56*state.scale)*.39*state.zoom);
  if(py<.65&&(side||work.mode===1)&&!stopMotion&&!paused&&work.profile.meteors)celestial.streak(state,px,py)
 }
};
touch.onpointercancel=clearPointers;
touch.addEventListener('wheel',e=>{e.preventDefault();zoom(scaleTo*exp(-clamp(e.deltaY*(e.deltaMode===1?.025:.0011),-.27,.27)))},{passive:false});
touch.ondblclick=e=>{if(overlay.hidden&&!projectTouch(state,e.clientX,e.clientY))reset()};
for(const type of ['gesturestart','gesturechange','gestureend','contextmenu'])touch.addEventListener(type,e=>e.preventDefault());
function toggleMeter(){meter.hidden=!meter.hidden;if(!meter.hidden)meter.value='采样中…'}
function pauseSwitch(){if(stopMotion){stopMotion=false;paused=false}else paused=!paused;work.profile.motion=!paused;persistSoon();note(paused?'动画已暂停':'动画已恢复')}
window.addEventListener('keydown',e=>{
 if(recording){if(e.key==='Escape')endMovie();return}
 if(hydrating||e.ctrlKey||e.metaKey||e.altKey)return;
 if(waitingGift()){if(e.key==='Escape')unlockGift(true);return}
 if(!overlay.hidden){
  if(e.key==='Escape')dismiss();
  if(activeCard&&e.key.startsWith('Arrow'))turnPhoto(e.key==='ArrowLeft'?-1:1);
  if(e.key==='Tab'){
   const els=all('#sheet button,#sheet input,#sheet textarea,#sheet summary,#sheet a[href]').filter(el=>!el.disabled&&el.getClientRects().length);
   if(e.shiftKey&&document.activeElement===close){e.preventDefault();els[els.length-1].focus()}
   if(!e.shiftKey&&document.activeElement===els[els.length-1]){e.preventDefault();close.focus()}
  }
  return
 }
 const k=e.key.toLowerCase();
 if(k===' '&&e.target.tagName==='BUTTON')return;
 const commands={'1':()=>changeMode(0),'2':()=>changeMode(1),'3':()=>changeMode(2),
 arrowleft:()=>work.mode===2&&photoIds().length>1?turnPhoto(-1):theta-=.42,arrowright:()=>work.mode===2&&photoIds().length>1?turnPhoto(1):theta+=.42,
 '+':()=>zoom(scaleTo*1.15),'=':()=>zoom(scaleTo*1.15),'-':()=>zoom(scaleTo/1.15),'0':reset,' ':pauseSwitch,
 r:replayBirth,b:fireNow,l:()=>{if(work.letter.enabled)openMail()},h:()=>clean(!isClean()),f:fullscreen,m:()=>music(),p:toggleMeter,s:capture,g:()=>editGift(),escape:()=>{if(intro<1)finishEntry();clean(false)}};
 if(Object.hasOwnProperty.call(commands,k)){e.preventDefault();commands[k]()}
});
function themes(i){
 return '<div class="label">配色主题<small id="swatch">'+palettes[i][0]+'</small></div><div id="themes">'+palettes.map(([name,low,green,ice,gold],j)=>'<button aria-label="'+name+'" title="'+name+'" aria-pressed="'+(i===j)+'" style="background:linear-gradient(137deg,'+low+','+green+' 52%,'+gold+' 53%,'+ice+')"></button>').join('')+'</div>'
}
function bindColors(cb){
 const buttons=all('#themes button');
 buttons.forEach((b,i)=>b.onclick=()=>{buttons.forEach((v,j)=>v.setAttribute('aria-pressed',j===i));$('#swatch').textContent=palettes[i][0];cb(i)})
}
function color(i){if(work.theme!==i){work.theme=i;document.body.dataset.theme=String(work.theme);eng.theme(i);greeting();persistSoon()}}
function settings(){editGift(4)}
function settingsFields(panel){
 panel.innerHTML='<div class="label">画质<small>自动模式会根据帧时间调节</small></div><div class="tiles">'+[0,5,3,2,4,1].map(i=>'<button data-q="'+i+'" aria-pressed="'+(work.quality===i)+'">'+levels[i]+'</button>').join('')+'</div><div class="pair" style="margin:16px 0">视角<div class="pair"><button class="smallbtn" id="left" aria-label="向左旋转">'+icon('prev')+'</button><button class="smallbtn" id="out" aria-label="缩小">'+icon('minus')+'</button><button id="reset">复位</button><button class="smallbtn" id="in" aria-label="放大">'+icon('plus')+'</button><button class="smallbtn" id="right" aria-label="向右旋转">'+icon('next')+'</button></div></div><label class="toggle">自动播放动画<input type="checkbox" id="motion"></label><label class="toggle">显示性能面板<input type="checkbox" id="stats"></label><div class="row"><button class="option" id="wide">'+icon(expanded()?'exit':'full')+(expanded()?'退出全屏':'全屏展示')+'</button><button class="option" id="instructions">'+icon('help')+'操作指南</button></div><button id="showcase" class="option">纯净全屏欣赏</button>';
 const buttons=all('.tiles button');
 buttons.forEach((b,i)=>b.onclick=()=>{buttons.forEach((v,j)=>v.setAttribute('aria-pressed',i===j));work.quality=+b.dataset.q;preset();persistSoon()});
 panel.insertAdjacentHTML('beforeend','<hr><div class="row"><button class="option" id="replay">重播开场</button><button class="option" id="ignite">放烟花</button></div>');
 panel.insertAdjacentHTML('beforeend','<button class="option" id="readMailAgain" hidden>重播拆封仪式</button>');
 panel.insertAdjacentHTML('beforeend','<div class="fxRow"><label class="toggle">星夜巡游<input id="nightJourney" type="checkbox"></label><button id="tourPreview">看一次</button></div><p class="fine">驯鹿偶尔掠过夜空。省电和低性能模式不自动播放。</p>');
 const tour=$('#nightJourney');tour.checked=work.profile.journey;
 tour.onchange=()=>{work.profile.journey=tour.checked;persistSoon();wake()};
 $('#tourPreview').onclick=()=>{
  if(!work.profile.journey)return note('请先打开「星夜巡游」');
  if(stopMotion||paused)return note('请先开启「自动播放动画」');
  if(waitingGift()||ceremony)return note('请先完成拆封');
  dismiss();if(intro<1)finishEntry();if(work.mode===2)changeMode(0);
  celestial.preview(state);wake()
 };
 refreshLetter();$('#readMailAgain').onclick=()=>presentGift(true);
 $('#replay').onclick=()=>{dismiss();replayBirth()};
 $('#ignite').onclick=()=>{dismiss();fireNow()};
 $('#motion').checked=!stopMotion&&!paused;$('#motion').onchange=e=>{paused=false;work.profile.motion=e.target.checked;stopMotion=!work.profile.motion;persistSoon()};
 $('#stats').checked=!meter.hidden;$('#stats').onchange=toggleMeter;
 $('#wide').onclick=()=>{dismiss();fullscreen()};$('#instructions').onclick=guide;
 $('#reset').onclick=reset;$('#in').onclick=()=>zoom(scaleTo*1.16);$('#out').onclick=()=>zoom(scaleTo/1.16);
 $('#left').onclick=()=>theta-=.5;$('#right').onclick=()=>theta+=.5;
 $('#showcase').onclick=()=>{dismiss();clean(true);if(!expanded())fullscreen()}
}
function visitorSettings(){
 openSheet('场景设置','<div id="visitorView"></div>');
 settingsFields($('#visitorView'));attachImport($('#visitorView'),false)
}
function guide(){
 openSheet('操作指南',(offlineMode?'<p>这是独立离线版。场景、触控、相册、乐曲和 TXT 在本机运行。相机模型、在线寄存和再次生成 HTML 请使用在线版。</p><hr>':'')+'<div class="label">转动星光</div><p>横拖旋转，滚轮或双指缩放。轻点树枝拨开星尘，沿树上下划动留下光迹，长按吸引，双击绽放。双击空白处复位。点下方按钮切换形态，再点「圣诞树」可重播或跳过开场。轻点空白天空召唤流星，打开场景设置可放烟花。「记忆」默认展示星光爱心。添加照片后，点照片放大，左右滑动翻页。</p><hr><div class="label">送出一份礼物</div><p>点「编辑作品」修改署名、背景、光效、记忆和设置，完成后点「生成贺卡」。可继续编辑、复制专属链接、导出图片或下载互动文件。只有明确同意寄存后，才会上传加密作品。若收到独立 HTML 文件，点「场景设置」里的「导入互动贺卡」，可先查看再决定是否替换草稿。</p><hr><div class="label">键盘快捷键</div><p>1 / 2 / 3 切换形态　← → 旋转或翻页<br>+ / − 缩放　0 复位　空格 暂停<br>H 纯净模式　Esc 恢复　F 全屏<br>R 重播开场　B 放烟花<br>M 音乐　P 性能面板　S 保存　G 编辑作品</p><hr><p>若应用内浏览器限制相机、音乐、选图或下载，请在系统浏览器打开。触控与按钮随时可用。</p><button class="primary" id="ok">知道了</button>');
 $('#ok').onclick=dismiss
}
$('#guide').onclick=guide;$('#config').onclick=settings;


// Retain resized pixels only. Strip original file metadata before sharing.
async function photoFrom(file,limit=1440,embedded=''){
 if(!file||file.size>25*1024*1024||!/^(image\/(jpeg|png|webp|avif|gif|bmp|heic|heif)|)$/i.test(file.type))throw Error('Image type');
 // A stalled decoder cannot be aborted portably. Ignore its late result
 // and release any native bitmap which eventually resolves.
 function bounded(task,ms,stop){
  
  return new Promise((resolve,reject)=>{
   let done=false;
   const timer=setTimeout(()=>{done=true;reject(Error('Image deadline'));if(stop)stop()},ms);
   task.then(img=>{clearTimeout(timer);if(done){img?.close?.();return}done=true;resolve(img)},()=>{
    clearTimeout(timer);if(!done){done=true;reject(Error('Image decode'))}
   })
  })
 }
 function picture(src){
  const img=new Image();
  return bounded(new Promise((ok,fail)=>{
   img.onload=()=>ok(img);img.onerror=()=>fail(Error('Image decode'));img.src=src
  }),4500,()=>{img.onload=img.onerror=null;img.removeAttribute('src')})
 }
 let decoded;
 // Embedded bytes have already passed the header and pixel checks. Prefer
 // a local data URL in restricted file previews. Avoid any blob-origin access.
 if(embedded)try{decoded=await picture(embedded)}catch{}
 if(!decoded&&typeof window.createImageBitmap==='function')try{
  decoded=await bounded(createImageBitmap(file),embedded?1450:5000)
 }catch{}
 if(!decoded){
  let url;
  try{url=URL.createObjectURL(file);decoded=await picture(url)}
  catch{throw Error('Image decode')}
  finally{if(url)URL.revokeObjectURL(url)}
 }
 try{
  const d=min(1,limit/max(decoded.width,decoded.height)),c=document.createElement('canvas');
  c.width=max(1,Math.round(decoded.width*d));c.height=max(1,Math.round(decoded.height*d));
  const ctx=c.getContext('2d');ctx.fillStyle='#10221d';ctx.fillRect(0,0,c.width,c.height);
  ctx.drawImage(decoded,0,0,c.width,c.height);return c
 }finally{decoded.close?.()}
}
//%gift%
//%portable%
//%restore%
//%transport%
//%share%
//%creator%
//%letters%
//%album%
//%editor%
//%film%
$('#gift').onclick=()=>editGift(0);
$('#share').onclick=share;$('#capture').onclick=mediaPanel;
function capture(){if(intro<1)finishEntry();if(!overlay.classList.contains('editor'))photoIds().length?mediaPanel():saveImage(false)}
function compose(poster){
 const {w,h}=state;
 const d=min(3.5,3100/max(w,h),Math.sqrt((eng.cpu?(small?2050000:2800000):5600000)/(w*h)));
 const c=document.createElement('canvas');c.width=Math.round(w*d);c.height=Math.round(h*d);
 const ctx=c.getContext('2d');ctx.fillStyle='#031310';ctx.fillRect(0,0,c.width,c.height);
 // Capture the active frame synchronously, while the GPU drawing buffer is valid.
 const oldWidth=eng.canvas.width,oldHeight=eng.canvas.height;
 try{
  eng.canvas.width=c.width;eng.canvas.height=c.height;
  eng.draw({...state,lod:max(state.lod,(eng.cpu?.62:.89)*work.profile.density/100)});
  celestial.render(state,true);paintBackground(ctx,c.width,c.height);const ink=document.createElement('canvas');drawOrbits(state,ink,d);ctx.drawImage(ink,0,0,c.width,c.height);ctx.drawImage(eng.canvas,0,0,c.width,c.height);
  if(hasVisiblePhotos()){ctx.save();ctx.scale(d,d);paintKeepsakes(ctx,state,exportPlanes,false);ctx.restore()}
  ctx.save();ctx.scale(d,d);writeCard(ctx);ctx.restore()
 }finally{
  eng.canvas.width=oldWidth;eng.canvas.height=oldHeight;eng.draw(state)
 }
 if(!poster)return c;
 const out=document.createElement('canvas'),ids=photoIds(),cols=ids.length===1?1:ids.length>6?3:2,rows=Math.ceil(ids.length/cols),W=1250;
 const rh=cols===1?810:cols===3?395:587,top=min(1960,Math.round(W*h/w));
 out.width=W;out.height=top+rh*rows+76;
 const paper=work.theme===1?'#040b19':'#061814';
 const a=out.getContext('2d');a.fillStyle=paper;a.fillRect(0,0,W,out.height);
 const renderW=min(W,top*w/h);
 a.drawImage(c,0,0,c.width,c.height,(W-renderW)/2,0,renderW,top);
 const shadow=a.createLinearGradient(0,top-100,0,top+30);shadow.addColorStop(0,paper+'00');shadow.addColorStop(1,paper);
 a.fillStyle=shadow;a.fillRect(0,top-100,W,135);a.fillStyle=paper;a.fillRect(0,top+32,W,out.height);
 for(let i=0;i<ids.length;i++){
  const img=cutPhoto(ids[i]),last=i===ids.length-1&&ids.length%2===1&&cols!==3,ww=cols===3?362:last?1142:554;
  const x=54+(i%cols)*(cols===3?390:588),y=top+rh*Math.floor(i/cols)+12;
  a.fillStyle=work.theme===1?'#eaf4ff':'#f6edd6';a.fillRect(x,y,ww,rh-32);
  const d=min((ww-20)/img.width,(rh-52)/img.height);
  a.fillStyle='#112724';a.fillRect(x+10,y+10,ww-20,rh-52);
  a.save();a.beginPath();a.rect(x+10,y+10,ww-20,rh-52);a.clip();
  if('filter' in a){
   const cover=max(ww/img.width,rh/img.height)*1.2;
   a.filter='blur(19px)';a.globalAlpha=.49;
   a.drawImage(img,x+(ww-cover*img.width)/2,y+(rh-32-cover*img.height)/2,cover*img.width,cover*img.height)
  }
  a.restore();
  a.drawImage(img,x+(ww-d*img.width)/2,y+(rh-32-d*img.height)/2,d*img.width,d*img.height)
 }
 a.font='32px Vibes,serif';a.textAlign='center';a.fillStyle=work.theme===1?'#c9e4ff':'#ffe0a7';a.fillText('Starlight Christmas',W/2,out.height-34);
 return out
}
function saveImage(poster,options){
 const failure=()=>note('浏览器无法导出图片，请用纯净模式截屏',3500);
 try{
  const output=options?exportSize(options):compose(poster);
  openSheet(poster?'照片礼卡':'保存画面','<img class="preview" hidden alt="作品预览"><p>手机可长按图片保存。若下载受限，可在系统浏览器打开。</p><a class="save" download="Starlight-Christmas.jpg" aria-disabled="true">图片生成中…</a>',true);
  const img=$('.preview'),link=$('.save');
  let url,closed=false;
  cleanup=()=>{closed=true;if(url)setTimeout(()=>URL.revokeObjectURL(url),1200)};
  function show(blob){
   if(closed)return;
   try{
    const src=blob?(url=URL.createObjectURL(blob)):output.toDataURL('image/jpeg',.955);
    if(!src||src==='data:,')throw Error();
    img.onload=()=>{img.hidden=false};img.src=src;link.href=src;link.removeAttribute('aria-disabled');
    link.innerHTML=icon('save')+'下载高清图片';
    if(blob&&navigator.canShare&&navigator.share&&window.File){
     const files=[new File([blob],link.download,{type:blob.type})];
     if(navigator.canShare({files})){
      const b=document.createElement('button');b.className='option';b.innerHTML=icon('share')+'分享图片或存入相册';
      b.onclick=()=>navigator.share({files}).catch(e=>{if(e.name!=='AbortError')note('此浏览器限制分享，请长按图片保存')});body.appendChild(b)
     }
    }
   }catch{if(!img.src){dismiss();failure()}}
  }
  if(output.toBlob)output.toBlob(show,'image/jpeg',.955);else show(null)
 }catch{failure()}
}

// Bell timbre from the previous edition. Public domain melody, see CREDITS.
const voices=new Set();
let audio,bus,musicTimer,nextNote,beat=0;
function bell(midi,t,vol){
 const hz=440*Math.pow(2,(midi-69)/12);
 for(const partial of [1,2.006,3.01]){
  const o=audio.createOscillator(),g=audio.createGain(),decay=partial===1?2.42:.86;
  o.frequency.value=hz*partial;
  g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(vol/(partial**2.36),t+.022);
  g.gain.exponentialRampToValueAtTime(.00001,t+decay);
  voices.add(o);o.connect(g);g.connect(bus);o.start(t);o.stop(t+decay+.1);o.onended=()=>{voices.delete(o);o.disconnect();g.disconnect()}
 }
}
//%carol%
//%localAudio%
function soundUI(){
 if($('#liveAudio'))$('#liveAudio').textContent=meterStatus();
 const b=$('#sound');b.innerHTML=icon(playing?'playing':'music');b.setAttribute('aria-pressed',playing);b.title=playing?'关闭音乐':'开启音乐';b.setAttribute('aria-label',b.title);if($('#listen'))$('#listen').checked=playing
}
async function music(){
 if(soundBusy)return;
 soundBusy=true;
 try{
  ensureAudio();
  if(!playing){
   const a=localTrack;
   if(a){
    if(!a.source){a.source=audio.createMediaElementSource(a.el);a.source.connect(bus)}
    if(a.el.ended)a.el.currentTime=0;
    await Promise.all([audio.resume(),a.el.play()]);
    if(localTrack!==a){a.el.pause();return}
   }else await audio.resume();
   if(audio.state!=='running')throw Error();
   playing=true;
   if(!a){
    if(!(nextNote>audio.currentTime))nextNote=audio.currentTime+.05;
    schedule();clearInterval(musicTimer);musicTimer=setInterval(schedule,180)
   }
   note(analysisFailed?meterStatus():a?'正在播放本地音乐':work.profile.track?'正在播放《小星星变奏曲》主题':'正在播放《平安夜》 · 格鲁伯')
  }else{playing=false;pauseLocal();clearInterval(musicTimer);await audio.suspend()}
 }catch{
  playing=false;pauseLocal();clearInterval(musicTimer);
  note('播放受限，请更换音频格式或用系统浏览器打开')
 }finally{soundBusy=false;soundUI();wake()}
 if(!localTrack)work.profile.music=playing;
 persistSoon();$('#sound').classList.remove('ready')
}
$('#sound').onclick=()=>music();

// Normalized distances, dwell time, pinch hysteresis and a deadband suppress tracking jitter.
const tracking=$('#tracking'),handBtn=$('#hand');
let session=null;
function label(s){if($('#tracking b').textContent!==s)$('#tracking b').textContent=s}
function stopHands(){
 const a=session;session=null;
 if(a){
  clearTimeout(a.timer);clearTimeout(a.watchdog);a.worker?.terminate();
  if(a.video){a.video.pause();a.video.srcObject=null}
  a.stream?.getTracks().forEach(t=>t.stop())
 }
 tracking.hidden=true;userTracking=false;handBtn.setAttribute('aria-pressed','false');handBtn.title='手势控制';handBtn.setAttribute('aria-label',handBtn.title)
}
function handError(msg){
 stopHands();note(msg+'。可用按钮、拖动和捏合操作',4100)
}
function identify(a,hands,t){
 if(!hands?.length||!overlay.hidden&&!activeCard){
  userTracking=false;a.dist=0;a.lastX=undefined;a.since=t;a.gesture='';
  if(t-a.seen>400){a.fired='';label('请将手放在镜头前')}return
 }
 a.seen=t;userTracking=true;
 const dist=(x,y)=>Math.hypot((x.x-y.x)*a.aspect,x.y-y.y);
 if(hands.length>1){
  const d=dist(hands[0][9],hands[1][9]);
  if(a.dist&&d>.14)zoom(scaleTo*clamp(1+(d/a.dist-1)*.78,.89,1.12));
  a.dist=d;a.lastX=undefined;a.fired='';a.gesture='';label('双手缩放');return
 }
 a.dist=0;
 const h=hands[0],palm=max(.01,dist(h[0],h[9])),x=1-h[9].x;
 const pinch=dist(h[4],h[8])/palm<(a.gesture==='pinch'?.44:.28);
 let up=0,down=0;
 for(const tip of [8,12,16,20]){
  const ratio=dist(h[tip],h[0])/max(.01,dist(h[tip-2],h[0]));
  if(ratio>1.18)up++;if(ratio<1.02)down++
 }
 const kind=pinch&&down<3?'pinch':down>=3?'fist':up===4?'open':'move';
 if(a.lastX!==undefined&&kind!=='pinch'&&!activeCard){
  const dx=x-a.lastX;
  if(abs(dx)>.012&&abs(dx)<.22){if(typeof wake==='function')wake(440);theta+=dx*3.4;a.lastX+=dx*.7}
  if(abs(dx)>=.22)a.lastX=x
 }else a.lastX=x;
 if(kind!==a.gesture){a.gesture=kind;a.since=t}
 if(t-a.since<(kind==='pinch'?125:260))return;
 if(kind===a.fired)return;
 a.fired=kind;
 if(kind==='pinch'){
  label('捏合');
  if(activeCard)dismiss();
  else if(work.mode===2)viewer();
  else changeMode(2)
 }else if(!activeCard){
  if(kind==='fist'){label('握拳 · 圣诞树');changeMode(0)}
  else if(kind==='open'){label('张掌 · 星空');changeMode(1)}
  else label('左右移动可旋转')
 }
}
async function startHands(){
 if(session)return;
 dismiss();
 if(!navigator.mediaDevices?.getUserMedia||!isSecureContext)return handError('当前环境无法使用相机，请用系统浏览器打开 HTTPS 页面');
 if(!window.Worker||!window.createImageBitmap||!window.OffscreenCanvas)return handError('浏览器不支持本地手势模型');
 if(eng.cpu){
  let gl;try{gl=new OffscreenCanvas(4,4).getContext('webgl2')}catch{}
  if(!gl)return handError('当前环境缺少手势识别所需的 WebGL 2，未启用摄像头');
  gl.getExtension('WEBGL_lose_context')?.loseContext()
 }
 const a=session={seen:performance.now(),aspect:4/3,dist:0,gesture:'',fired:''};
 handBtn.setAttribute('aria-pressed','true');handBtn.title='关闭摄像头';handBtn.setAttribute('aria-label',handBtn.title);tracking.hidden=false;label('等待相机授权');
 try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:480},height:{ideal:360},frameRate:{ideal:23,max:30}}});
  if(a!==session){stream.getTracks().forEach(t=>t.stop());return}
  a.stream=stream;stream.getVideoTracks()[0].onended=()=>{if(session===a)handError('摄像头已断开')};
  const video=a.video=document.createElement('video');video.muted=true;video.playsInline=true;video.srcObject=stream;
  await video.play();if(session!==a)return;
  a.aspect=video.videoWidth/max(1,video.videoHeight);
  label('正在加载手势模型');
  const worker=a.worker=new Worker('vision/hands-worker.js');
  const fault=()=>{if(a===session)handError('手势加载或识别失败，摄像头已关闭')};
  worker.onerror=fault;worker.onmessageerror=fault;
  async function step(){
   if(session!==a||document.hidden)return;
   try{
    if(video.readyState<2){a.timer=setTimeout(step,120);return}
    const frame=await createImageBitmap(video);
    if(session!==a){frame.close();return}
    a.watchdog=setTimeout(fault,8000);
    a.sent=performance.now();worker.postMessage({frame,time:a.sent},[frame])
   }catch{fault()}
  }
  worker.onmessage=({data})=>{
   if(session!==a)return;
   clearTimeout(a.watchdog);
   if(data.error){fault();return}
   if(data.ready){label('请将手放在镜头前');step();return}
   const now=performance.now();identify(a,data.hands,now);
   a.timer=setTimeout(step,max(12,1000/(tier<=1||fps<40?8:tier===2?12:17)-(now-a.sent)))
  };
  a.watchdog=setTimeout(fault,60000);worker.postMessage({init:true})
 }catch(err){
  if(session===a)handError(err.name==='NotAllowedError'?'未获得摄像头授权':'相机不可用或正被占用')
 }
}
tracking.onclick=stopHands;
handBtn.onclick=()=>{
 if(session){stopHands();note('摄像头已关闭');return}
 openSheet('手势控制','<p>摄像头仅在你同意后启动。画面与手部坐标在本机实时处理，不录制、不上传。首次需下载约 12 MB 识别资源。</p><hr><p>握拳停顿一下，聚成圣诞树。<br>五指张开，散成星空。<br>手掌左右移动，旋转场景。<br>拇指与食指捏合，进入记忆。有照片时，松开再捏合可放大或收起照片。<br>双手拉开或合拢，调整远近。</p><hr><p>再点手掌图标或相机状态条即可关闭，离开页面时自动关闭。内置浏览器若限制相机，请改用系统浏览器。</p><button class="primary" id="accept">'+icon('hand')+'开启摄像头</button><button class="option" id="skip">继续使用触控或鼠标</button>');
 $('#accept').onclick=startHands;$('#skip').onclick=dismiss
};
function suspend(){
 cancelAnimationFrame(frameId);frameId=0;haltMovie();pauseLocal();clearPointers();stopHands();resetMeter();if(prism)prism.reset();if(playing)audio.suspend().catch(()=>{})
}
function resume(){
 if(document.hidden||renderHalted)return;cancelAnimationFrame(frameId);resetMeter();frameId=requestAnimationFrame(animate);
 if(playing&&localTrack){resumeLocal();return}
 if(playing)audio.resume().then(()=>{
  if(playing&&audio.state!=='running'&&!document.hidden)throw Error('suspended')
 }).catch(()=>{playing=false;clearInterval(musicTimer);soundUI();note('轻点音符恢复播放')})
}
document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume());
window.addEventListener('pagehide',suspend);window.addEventListener('pageshow',e=>{if(e.persisted)resume()});
window.addEventListener('blur',clearPointers);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
reduced.addEventListener?.('change',e=>{stopMotion=e.matches||!work.profile.motion;wake(600)});
boot.step('frame');
boot.recover=()=>{
 if(loaded||renderHalted||document.hidden)return;
 cancelAnimationFrame(frameId);frameId=0;boot.timers();wake(1000)
};
startCard();
layout();changeMode(work.mode);applyView();syncViewFlags();wake(520);
})();
