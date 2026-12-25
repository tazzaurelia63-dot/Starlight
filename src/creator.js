// A preset contains art direction only, never a name, image, letter or clip.
const visualKeys='breadth stature strata density grain luma shine speed ribbon bands weave stream beacon aurora tintSky lightSky windSky snow flakes journey meteors frequency shimmer fireworks figure autoFire shower force sync sensitivity response rings musicFire reflect glass depth'.split(' ');
const styles6=[
 ['冰蓝星河',1,'#9cdcff',{}],
 ['鎏金圣诞',3,'#ffcc77',{breadth:113,strata:87,grain:104,shine:108,windSky:48,lightSky:53,tintSky:'#dba979',beacon:2,bands:1,figure:5,glass:72}],
 ['紫色幻梦',2,'#dcb7ff',{tintSky:'#a786ff',stature:94,weave:2,beacon:1,windSky:75,bands:3,figure:4,shimmer:74,flakes:38}],
 ['极光森林',0,'#7ae5c2',{breadth:110,tintSky:'#26dba0',windSky:113,lightSky:82,weave:0,strata:99,grain:95,figure:3,glass:69}],
 ['月下银辉',1,'#f0f6ff',{tintSky:'#b1cce6',stature:96,strata:57,beacon:2,bands:1,ribbon:71,shine:83,flakes:70,luma:106,speed:55,windSky:63,figure:2}],
 ['深空星云',4,'#8982ff',{tintSky:'#6d79ed',lightSky:53,stature:96,bands:3,beacon:1,stream:124,weave:2,figure:6,strata:93,glass:83,flakes:20}]
];
const styleCache='starlight.visual.6';
function artData(from=work.profile,theme=work.theme){
 const profile={};
 for(const k of visualKeys)profile[k]=from[k];
 return {format:'starlight-art',version:6,theme,profile}
}
function applyArt(obj){
 if(!obj||Array.isArray(obj.profile)||typeof obj.profile!=='object'||obj.format!=='starlight-art'||obj.version!==6||!obj.profile||!Number.isInteger(obj.theme)||!palettes[obj.theme])throw Error('style');
 const valid=safeProfile(obj.profile);
 for(const k of visualKeys)work.profile[k]=valid[k];
 color(obj.theme);updateLighting(true);skyRedraw=true;greeting();wake(820);persistSoon()
}
function creator(panel,slider,toggle,control){
 const p=work.profile;
 const range=(k,n,lo,hi)=>slider(k,n,lo,hi);
 const set=(id,names)=>'<div class="tiles choose6" data-choose="'+id+'" style="--cols:'+min(4,names.length)+'">'+names.map((n,i)=>'<button aria-pressed="'+(i===p[id])+'">'+n+'</button>').join('')+'</div>';
 const part=(title,content,open=false)=>'<details '+(open?'open':'')+'><summary>'+title+'</summary>'+content+'</details>';
 panel.innerHTML='<div class="v6Title"><h3>造物主模式</h3><button class="textBtn" id="randomArt">随机组合 ↻</button></div>'+
  '<div class="styles6">'+styles6.map(([name,id,tone])=>'<button style="--a:'+tone+';--b:'+palettes[id][1]+'"><i></i>'+name+'</button>').join('')+'</div>'+
  '<div class="starSettings creator6">'+
  part('树冠与星尘',range('stature','树高',70,108)+range('breadth','树宽',72,128)+range('strata','枝叶层次',0,100)+range('density','粒子密度',40,100)+range('grain','粒径',60,146)+range('luma','亮度',35,145)+range('shine','辉光',0,140)+range('speed','自转',0,180)+toggle('depth','景深柔光'),true)+
  part('光带与树顶星','<div class="label">光带组数</div>'+set('bands',['关闭','一组','两组','三组'])+'<div class="label">光带形态</div>'+set('weave',['舒展','环绕','交错'])+range('ribbon','光带亮度',0,140)+range('stream','流动速度',0,190)+'<div class="label">树顶星</div>'+set('beacon',['北辰','棱晶','星环']))+
  part('极光与冰湖',toggle('aurora','动态极光')+'<div class="fxRow"><label class="inkwell">帘幕色调<input id="tintSky" type="color"></label><button id="skyNatural">原生色彩</button></div>'+range('windSky','流动速度',0,185)+range('lightSky','明亮度',0,100)+toggle('reflect','冰湖倒影')+range('glass','倒影强度',0,100)+toggle('snow','飘雪')+range('flakes','雪量',0,100))+
  part('流星与烟花',toggle('meteors','流星')+toggle('shower','偶发流星雨')+range('frequency','流星频率',0,100)+toggle('fireworks','烟花')+set('figure',fireNames)+toggle('autoFire','不定时绽放')+'<button class="option" id="artBurst">试放一朵</button>')+
  part('触碰与音乐',range('force','扰动强度',0,150)+toggle('sync','音乐联动')+range('sensitivity','灵敏度',0,100)+range('response','联动强度',0,100)+toggle('rings','频谱光环')+toggle('musicFire','高潮烟花'))+
  part('个人预设','<div class="row"><button class="option" id="saveArt">收藏当前组合</button><button class="option" id="loadArt">使用收藏</button></div><div class="row"><button class="option" id="exportArt">导出配置</button><button class="option" id="importArt">导入配置</button></div><input id="artFile" type="file" accept=".json,application/json" hidden><p class="fine">本机保留最近一份收藏。可导出多份 JSON，仅包含视觉参数，不含照片、信件或音乐文件。</p>')+
  '<button class="option" id="resetStyle">只恢复默认光效</button></div>';
 function setArt(obj,label){
  try{applyArt(obj);editGift(5);note(label,1400)}catch{note('预设无效，原作已保留')}
 }
 const indexed=(i,options={})=>artData({...initial(),...styles6[i][3],...options},styles6[i][1]);
 all('.styles6 button').forEach((b,i)=>b.onclick=()=>setArt(indexed(i),styles6[i][0]));
 $('#randomArt').onclick=()=>{
  const pick=n=>Math.floor(Math.random()*n);
  setArt(indexed(pick(6),{breadth:91+pick(22),stature:91+pick(13),strata:45+pick(56),bands:1+pick(3),beacon:pick(3),weave:pick(3),windSky:50+pick(71),speed:45+pick(68),glass:40+pick(40),luma:89+pick(21),figure:pick(7)}),'已组合新的光色')
 };
 for(const k of visualKeys){
  const el=$('#'+k);
  if(el&&(el.type==='range'||el.type==='checkbox'))control(k,'sky',()=>{updateLighting(false);if(k==='frequency')celestial.retune(state);wake(440)})
 }
 for(const group of all('.choose6')){
  const bs=group.querySelectorAll('button');
  bs.forEach((b,i)=>b.onclick=()=>{p[group.dataset.choose]=i;bs.forEach((other,j)=>other.setAttribute('aria-pressed',i===j));wake();persistSoon()})
 }
 const ink=$('#tintSky');ink.value=p.tintSky||'#65dfdd';
 ink.oninput=()=>{p.tintSky=ink.value;skyRedraw=true;wake();persistSoon()};
 $('#skyNatural').onclick=()=>{ink.value='#65dfdd';p.tintSky='';skyRedraw=true;wake();persistSoon();note('已恢复极光原色')};
 $('#artBurst').onclick=fireNow;
 $('#saveArt').onclick=()=>{try{localStorage.setItem(styleCache,JSON.stringify(artData()));note('已收藏到本机')}catch{note('存储不可用，请导出配置')}};
 $('#loadArt').onclick=()=>{try{const raw=localStorage.getItem(styleCache);if(!raw)return note('还没有收藏');setArt(JSON.parse(raw),'已使用收藏')}catch{note('无法读取收藏')}};
 $('#exportArt').onclick=()=>{
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(artData(),null,2)],{type:'application/json'}));
  a.download='Starlight-Preset.json';a.href=url;panel.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
 };
 const file=$('#artFile');
 $('#importArt').onclick=()=>file.click();
 file.onchange=async()=>{try{const f=file.files[0];if(!f||f.size>24576)throw Error();const doc=JSON.parse(await f.text());if(panel.isConnected)setArt(doc,'预设已导入')}catch{note('请选择有效的 Starlight 6.0 配置文件')}};
 $('#resetStyle').onclick=()=>setArt(indexed(0),'只恢复光效，图文已保留')
}
