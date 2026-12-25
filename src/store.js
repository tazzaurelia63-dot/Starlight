// One editable composition. The editor, the tree and the postcard read these same fields.
// Transient animation time, camera state and document controls live outside the saved work.
const initial=()=>({titleContent:'Merry Christmas',titleOn:true,wishOn:true,nick:'星光旅人',show:true,ink:'',
 bg:0,light:65,blur:0,avatarZ:100,avatarX:0,avatarY:0,backZ:100,backX:0,backY:0,
 aurora:true,lightSky:76,snow:true,flakes:48,density:100,luma:100,shine:100,ribbon:100,speed:100,
 music:false,volume:58,motion:true,track:0,
 arrival:true,journey:true,meteors:true,frequency:46,shimmer:82,
 fireworks:true,figure:0,autoFire:false,musicFire:true,
 sync:true,sensitivity:60,response:78,rings:true,reflect:true,
 breadth:106,stature:100,strata:78,grain:100,bands:2,weave:1,stream:100,beacon:0,
 tintSky:'',windSky:90,force:83,glass:58,shower:true,depth:true});
const newLetter=()=>({enabled:false,ritual:false,animate:true,signature:'',subject:'',date:'',body:'',color:'',photo:-1,egg:0,secret:''});
function freshWork(){
 return {profile:initial(),letter:newLetter(),media:{avatar:null,back:null},photos:[],album:[],showAlbum:true,hang:true,who:'',wish:defaultWish,theme:1,mode:0,quality:0}
}
const work=freshWork();
const storeKey='starlight.postcard.v6',priorKey='starlight.postcard.v4',oldKey='starlight.postcard.v3.1';
const offlineMode=location.protocol==='file:'||document.documentElement.hasAttribute('data-offline');
const safeBase=()=>{const u=new URL(location.href);u.search='';u.hash='';return u.href};
let protectedDraft=false;
let saving=null,guest=false,revision=0,hydrating=false,volatile=false,incoming='',viewSeed=null;
let modeBeforeEdit=0,queuedLoads=0;
function clearSaved(){
 protectedDraft=false;
 try{localStorage.removeItem(storeKey);localStorage.setItem('starlight.ignorePrior','1')}catch{}
}
function persist(){
 clearTimeout(saving);saving=null;
 if(guest||hydrating)return;
 if(protectedDraft){note('原草稿读取异常，暂不覆盖。请导出当前作品或明确替换草稿。',4300);return}
 try{
  localStorage.setItem(storeKey,pack('local'));volatile=false;
  localStorage.setItem('starlight.ignorePrior','1')
 }catch{
  if(!volatile)note('本机存储不足，作品仍在当前页面，请导出互动文件',3900);
  volatile=true
 }
}
function persistSoon(){
 if(guest||hydrating)return;
 clearTimeout(saving);saving=setTimeout(persist,580)
}
function readDraft(){
 try{return localStorage.getItem(storeKey)||(localStorage.getItem('starlight.ignorePrior')?'':localStorage.getItem(priorKey)||localStorage.getItem(oldKey))||''}catch{return ''}
}
function updateLighting(immediate=false){
 const p=work.profile;
 state.lights=p.luma*.01;state.threadLight=p.ribbon*.01;state.bloom=p.shine*.01;
 if(immediate){state.lod=lodTo*p.density*.01;state.glow=(.73+.27*state.lod)*(.52+.48*state.bloom)}
}
function syncViewFlags(){
 stopMotion=!work.profile.motion||matchMedia('(prefers-reduced-motion: reduce)').matches;paused=false;
 if(bus&&audio)bus.gain.setTargetAtTime(work.profile.volume/100,audio.currentTime,.035);
 $('#sound').classList.toggle('ready',work.profile.music&&!playing);
 $('#sound').title=playing?'关闭音乐':work.profile.music?'轻点播放已选音乐':'开启音乐';
 if(!playing)$('#sound').setAttribute('aria-label',$('#sound').title);
 updateLighting(true)
}
function snapshotView(){
 const view={};
 if(Math.abs(tilt-.02)>.003)view.p=Math.round(tilt*1000);
 if(Math.abs(scaleTo-1)>.004)view.z=Math.round(scaleTo*100);
 if(photoIndex&&work.photos.length)view.i=((photoIndex%work.photos.length)+work.photos.length)%work.photos.length;
 if(!work.profile.motion||work.profile.speed===0)view.a=Math.round((theta%(PI*2))*1000);
 return view
}
function applyView(){
 if(!viewSeed)return;
 const v=viewSeed;viewSeed=null;
 tilt=clipSetting(v.p,-190,220,20)/1000;scaleTo=clipSetting(v.z,56,245,100)/100;
 if(v.a!==undefined)state.angle=theta=clipSetting(v.a,-6284,6284,380)/1000;
 photoIndex=photoPos=clipSetting(v.i,0,max(0,work.photos.length-1),0);
 state.pitch=tilt
}
window.addEventListener('pagehide',()=>{if(saving)persist()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&saving)persist()})
