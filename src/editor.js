const fireNames=['随机','球形','环形','柳条','爱心','星形','复合'];
const backgrounds=['极光之夜','深空星河','冬日雪夜','暖色圣诞','极简暗夜','自定义图片'];
const paper=['#edf6ff','#b6f3df','#e0cdff','#ffd4d0','#ffde9c'];
function editGift(section=0){
 if(hydrating){note('正在读取贺卡，请稍候');return}
 if(guest){
  if(section===4)return visitorSettings();
  return beginOwnWork()
 }
 if(queuedLoads){note('正在处理图片，请稍候');return}
 modeBeforeEdit=section;
 const isEditor=overlay.classList.contains('editor');
 if(!isEditor){
  if(session)stopHands();
  openSheet('编辑作品','');
  overlay.classList.add('editor');document.body.classList.add('editing');
  cleanup=()=>{
   document.body.classList.remove('editing');persist();
   requestAnimationFrame(()=>layout())
  };
  layout()
 }
 body.innerHTML='<nav class="edtabs" aria-label="定制选项">'+['文字','背景','光效','拾忆','设置','造物主'].map((v,i)=>'<button aria-pressed="'+(i===section)+'">'+v+'</button>').join('')+'</nav>'+
  '<div id="editFields"></div><div class="edfoot"><button id="defaults">恢复默认</button><button id="finish" class="option">完成</button><button id="apply" class="primary">'+icon('gift')+'生成贺卡</button></div>';
 const panel=$('#editFields');
 all('.edtabs button').forEach((e,i)=>{if(section===6&&i===0)e.setAttribute('aria-pressed','true');e.onclick=()=>editGift(i)});
 all('.edtabs button')[3].setAttribute('aria-label','星光拾忆');
 const ready=()=>document.body.classList.contains('editing')&&panel.isConnected;
 const toggle=(name,label)=>'<label class="toggle">'+label+'<input type="checkbox" id="'+name+'" '+(work.profile[name]?'checked':'')+'></label>';
 const slider=(name,label,lo,hi,unit='%')=>'<label class="slider" for="'+name+'"><span>'+label+'</span><input type="range" min="'+lo+'" max="'+hi+'" value="'+work.profile[name]+'" id="'+name+'"><output>'+work.profile[name]+unit+'</output></label>';
 const file=(id,multi=false)=>'<input type="file" accept="image/*" id="'+id+'" hidden '+(multi?'multiple':'')+'>';
 const position=(prefix,avatar)=>'<div class="dragtools" id="'+prefix+'Tools" '+(work.media[prefix]?'':'hidden')+'>'+
  (avatar?'':'<canvas id="bgCrop" width="650" height="210" aria-label="拖动背景"></canvas>')+
  '<p class="sub">拖动'+(avatar?'圆形头像':'上方图片')+'调整位置，双指可缩放</p>'+slider(prefix+'Z','缩放',100,400)+
  '<details><summary>精确位置</summary>'+slider(prefix+'X','横向',-100,100,'')+slider(prefix+'Y','纵向',-100,100,'')+'</details></div>';
 function update(kind){
  if(kind==='text')faceLayout();
  if(kind==='image')landscape();
  if(kind==='sky')skyRedraw=true;
  persistSoon()
 }
 function faceLayout(){
  const s=state;
  Object.assign(s,composition(s.w,s.h,s.padTop,s.padBottom));greeting();landscape()
 }
 function control(id,kind='sky',more=()=>{}){
  const el=$('#'+id);
  el.oninput=()=>{
   if(el.type==='checkbox')work.profile[id]=el.checked;
   else{work.profile[id]=+el.value;el.nextSibling.value=el.value+(/[XY]$/.test(id)?'':'%')}
   more();update(kind)
  }
 }
 function bindPicker(id,button,key,done){
  const pick=$('#'+id),target=$('#'+button);
  target.onclick=()=>pick.click();
  pick.onchange=async()=>{
   const f=pick.files[0];if(!f)return;
   target.disabled=true;queuedLoads++;
   try{
    const m=await photoFrom(f,key==='avatar'?768:1920);
    if(!ready())return;
    work.media[key]=m;work.profile[key+'X']=work.profile[key+'Y']=0;work.profile[key+'Z']=100;
    queueMicrotask(()=>{if(ready())done();persistSoon()})
   }catch{note('图片无法读取，请选择 25 MB 以内的 JPG、PNG 或 WebP',4000)}
   finally{queuedLoads--;target.disabled=false;pick.value=''}
  }
 }
 function bindCrop(canvas,key,kind){
  const avatar=key==='avatar',c=canvas.getContext('2d');
  function draw(){
   const w=canvas.width,h=canvas.height;
   c.clearRect(0,0,w,h);
   if(avatar)drawAvatar(c,w/2,h/2,w,false);
   else if(work.media[key])c.drawImage(work.media[key],...coverRect(work.media[key],w,h,work.profile.backZ/100,work.profile.backX,work.profile.backY))
  }
  for(const k of ['X','Y','Z'])control(key+k,kind,draw);
  const pts=new Map();
  const sync=()=>{
   for(const k of ['X','Y','Z']){
    const el=$('#'+key+k);el.value=work.profile[key+k];el.nextSibling.value=el.value+(k==='Z'?'%':'')
   }
   draw();update(kind)
  };
  function dist(){const [a,b]=pts.values();return Math.hypot(a.x-b.x,a.y-b.y)}
  canvas.onpointerdown=e=>{
   if(!work.media[key]){$('#'+(avatar?'avatarFile':'backgroundFile')).click();return}
   pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
   try{canvas.setPointerCapture(e.pointerId)}catch{}
  };
  canvas.onpointermove=e=>{
   const v=pts.get(e.pointerId);if(!v||!work.media[key])return;
   const dx=e.clientX-v.x,dy=e.clientY-v.y,old=pts.size===2?dist():0;
   v.x=e.clientX;v.y=e.clientY;
   if(pts.size===2&&old>6)work.profile[key+'Z']=clamp(Math.round(work.profile[key+'Z']*dist()/old),100,400);
   else if(pts.size===1){
    const {width:w,height:h}=canvas.getBoundingClientRect();
    const r=coverRect(work.media[key],w,h,work.profile[key+'Z']/100);
    if(r[2]-w>1)work.profile[key+'X']=clamp(work.profile[key+'X']-dx*200/(r[2]-w),-100,100);
    if(r[3]-h>1)work.profile[key+'Y']=clamp(work.profile[key+'Y']-dy*200/(r[3]-h),-100,100);
   }
   sync()
  };
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{pts.delete(e.pointerId);for(const k of ['X','Y'])work.profile[key+k]=Math.round(work.profile[key+k]);sync()};
  canvas.onwheel=e=>{if(!work.media[key])return;e.preventDefault();work.profile[key+'Z']=clamp(work.profile[key+'Z']-Math.sign(e.deltaY)*6,100,400);sync()};
  draw()
 }
 if(section===0){
  panel.innerHTML='<div class="profileRow"><canvas width="210" height="210" id="avatarCrop" aria-label="拖动调整头像"></canvas><div><button class="textBtn" id="avatarPick">'+(work.media.avatar?'更换头像':'上传头像')+'</button>'+file('avatarFile')+
    (work.media.avatar?'<button class="textBtn muted" id="removeAvatar">移除</button>':'')+
    '<label class="toggle">显示头像与昵称<input type="checkbox" id="show" '+(work.profile.show?'checked':'')+'></label></div></div>'+
    position('avatar',true)+
    '<div class="titleRow"><label for="cardTitle">标题</label><label class="mini">显示<input type="checkbox" id="titleOn" aria-label="显示标题" '+(work.profile.titleOn?'checked':'')+'></label></div><input type="text" id="cardTitle" maxlength="36" autocomplete="off" placeholder="Merry Christmas">'+
    '<div class="nameFields"><div><label for="nick">我的昵称</label><input type="text" autocomplete="off" id="nick" maxlength="16" placeholder="输入昵称"></div>'+
    '<div><label for="name">送给谁</label><input type="text" autocomplete="off" id="name" maxlength="16" placeholder="选填"></div></div>'+
    '<div class="titleRow"><label for="wish">圣诞祝福<small id="letterCount"></small></label><label class="mini">显示<input type="checkbox" id="wishOn" aria-label="显示祝福" '+(work.profile.wishOn?'checked':'')+'></label></div><textarea id="wish" rows="2" maxlength="48" placeholder="写下你想说的话"></textarea>'+
    '<div class="label">文字颜色<button id="inkReset" class="textBtn">跟随主题</button></div>'+
    '<div id="inkSwatches">'+paper.map((v,i)=>'<button aria-label="'+['雪白','薄荷','丁香','樱粉','淡金'][i]+'" style="background:'+v+'"></button>').join('')+'<input type="color" id="ink" aria-label="自定义文字颜色"></div>';
  const input=$('#nick'),recipient=$('#name'),msg=$('#wish');
  const heading=$('#cardTitle');heading.value=work.profile.titleContent;
  heading.oninput=()=>{work.profile.titleContent=cleanText(heading.value,36)||'Merry Christmas';update('text')};
  control('titleOn','text');control('wishOn','text');
  input.value=work.profile.nick;recipient.value=work.who;msg.value=work.wish;
  $('#letterCount').textContent=Array.from(work.wish).length+' / 48';
  input.oninput=()=>{work.profile.nick=cleanText(input.value,16);update('text')};
  recipient.oninput=()=>{work.who=cleanText(recipient.value,16);update('text')};
  msg.oninput=()=>{work.wish=cleanText(msg.value,48)||defaultWish;$('#letterCount').textContent=Array.from(msg.value).length+' / 48';update('text')};
  control('show','text');
  bindPicker('avatarFile','avatarPick','avatar',()=>{work.profile.show=true;update('text');editGift(0)});
  if(work.media.avatar)$('#removeAvatar').onclick=()=>{work.media.avatar=null;update('text');editGift(0)};
  bindCrop($('#avatarCrop'),'avatar','text');
  const ink=$('#ink'),inks=all('#inkSwatches button');
  function paint(value){
   work.profile.ink=value;ink.value=value||palettes[work.theme][5];
   inks.forEach((e,i)=>e.setAttribute('aria-pressed',value===paper[i]));
   greeting();persistSoon()
  }
  inks.forEach((b,i)=>b.onclick=()=>paint(paper[i]));
  ink.oninput=()=>paint(ink.value);$('#inkReset').onclick=()=>paint('');paint(work.profile.ink)
 }else if(section===1){
  panel.innerHTML='<div id="skies">'+backgrounds.map((b,i)=>'<button aria-pressed="'+(i===work.profile.bg)+'" class="bg'+i+'"><span>'+b+'</span></button>').join('')+'</div>'+file('backgroundFile')+
   '<div id="custom" '+(work.profile.bg===5?'':'hidden')+'><div class="pair"><button class="textBtn" id="replace">更换图片</button><button class="textBtn muted" id="removeBg">移除图片</button></div>'+position('back',false)+slider('light','亮度',0,100)+slider('blur','模糊',0,100)+'</div>'+
   toggle('aurora','动态极光')+slider('lightSky','极光强度',0,100)+toggle('snow','飘雪')+slider('flakes','飘雪密度',0,100)+
   '<hr>'+themes(work.theme);
  const choose=i=>{
   if(i===5&&!work.media.back){$('#backgroundFile').click();return}
   work.profile.bg=i;work.profile.aurora=i===0;work.profile.snow=i!==4&&i!==1;work.profile.flakes=i===2?93:48;
   landscape(true);persistSoon();editGift(1)
  };
  all('#skies button').forEach((b,i)=>b.onclick=()=>choose(i));
  bindPicker('backgroundFile','replace','back',()=>choose(5));
  $('#removeBg').onclick=()=>{work.media.back=null;choose(0)};
  bindCrop($('#bgCrop'),'back','image');control('light','image');control('blur','image');
  for(const [check,id] of [['aurora','lightSky'],['snow','flakes']]){
   const range=$('#'+id);
   const active=()=>{range.disabled=!work.profile[check];range.parentElement.classList.toggle('faint',range.disabled)};
   control(check,'sky',active);control(id);active()
  }
  bindColors(color)
 }else if(section===2){
  const p=work.profile;
  panel.innerHTML=themes(work.theme)+
   '<div class="starSettings">'+
   '<details open><summary>星辰初生与夜空</summary>'+
   '<div class="fxRow">'+toggle('arrival','启动时播放开场')+'<button id="againBirth">重播</button></div>'+
   '<div class="fxRow">'+toggle('meteors','流星')+'<button id="wishStar">召唤流星</button></div>'+
   slider('frequency','流星频率',0,100)+slider('shimmer','流星亮度',0,100)+
   '<div class="fxRow">'+toggle('fireworks','烟花')+'<button id="spark">放烟花</button></div>'+
   '<div class="tiles shapes" aria-label="烟花形状">'+fireNames.map((v,i)=>'<button aria-pressed="'+(p.figure===i)+'">'+v+'</button>').join('')+'</div>'+
   toggle('autoFire','不定时绽放')+toggle('reflect','湖面倒影')+
   '<p class="fine">轻点天空召唤流星。按 B 放烟花，按 R 重播开场。飘雪与极光在「背景」里调节。</p></details>'+
   '<details><summary>音乐与律动</summary>'+
   toggle('listen','播放音乐')+
   '<div class="tiles tracks"><button aria-pressed="'+(!p.track)+'">平安夜</button><button aria-pressed="'+(p.track===1)+'">小星星</button></div>'+
   slider('volume','音乐音量',0,100)+localControls()+toggle('sync','音乐联动')+
   '<p class="fine" role="status" id="liveAudio">'+meterStatus()+'</p>'+
   slider('sensitivity','灵敏度',0,100)+slider('response','联动强度',0,100)+
   toggle('rings','地面光环')+toggle('musicFire','高潮时绽放烟花')+
   '<p class="fine">音乐偏好会随贺卡保存。收件人轻点音符即可播放。地面光环在开场或有音乐时亮起。</p></details>'+
   '<details><summary>粒子与光轨</summary>'+
   slider('density','粒子密度',40,100)+slider('luma','灯光亮度',35,145)+slider('shine','柔光',0,140)+slider('ribbon','光轨',0,140)+slider('speed','自转速度',0,180)+
   '<div class="fxRow"><p class="fine">密度跟随设备画质调节</p><button id="natural">原始光效</button></div></details></div>';
  bindColors(color);bindLocal();
  for(const k of ['density','luma','shine','ribbon','speed'])control(k,'render',()=>updateLighting(true));
  for(const k of ['arrival','meteors','shimmer','frequency','fireworks','autoFire','musicFire','sync','sensitivity','response','rings','reflect']){
   control(k,'render',()=>{$('#liveAudio').textContent=meterStatus();if(k==='frequency'||k==='meteors')celestial.retune(state)})
  }
  const pickOne=(group,key,fn)=>{const buttons=all('.'+group+' button');buttons.forEach((b,i)=>b.onclick=()=>{
   if(i===p[key])return;
   p[key]=i;buttons.forEach((o,j)=>o.setAttribute('aria-pressed',i===j));fn();persistSoon()
  })};
  pickOne('shapes','figure',()=>{});
  pickOne('tracks','track',selectSong);
  $('#againBirth').onclick=()=>{dismiss();replayBirth()};
  $('#spark').onclick=()=>{if(!p.fireworks)return note('请先打开烟花');dismiss();fireNow()};
  $('#wishStar').onclick=()=>{
   if(!p.meteors||!p.shimmer)return note('请打开流星，并调高流星亮度');
   if(stopMotion||paused)return note('请先开启「自动播放动画」');
   dismiss();celestial.streak(state,.82,.16)
  };
  $('#listen').checked=playing;
  $('#listen').onchange=async()=>{await music();soundUI()};
  control('volume','sound',()=>{if(audio&&bus)bus.gain.setTargetAtTime(p.volume/100,audio.currentTime,.035);$('#liveAudio').textContent=meterStatus()});
  $('#natural').onclick=()=>{
   for(const k of ['density','luma','shine','ribbon','speed'])work.profile[k]=100;
   color(1);updateLighting(true);persistSoon();editGift(2);$('.starSettings details:last-child').open=true
  }
 }else if(section===5){creator(panel,slider,toggle,control)
 }else if(section===6){letterFields(panel)
 }else if(section===4){
  settingsFields(panel);attachImport(panel,true);
  panel.insertAdjacentHTML('beforeend','<button class="textBtn inlineLink" id="receivePast">用旧链接或文件收取贺卡</button>');
  $('#receivePast').onclick=openDelivery
 }else{
  memoryEditor(panel,file,ready)

 }
 $('#defaults').onclick=()=>{
  const b=$('#defaults'),ask=b.onclick;b.textContent='确认重置？';
  b.onclick=()=>{if(queuedLoads)return;resetGift();editGift(0);note('已恢复默认配置')};
  setTimeout(()=>{if(b.isConnected&&b.textContent==='确认重置？'){b.textContent='恢复默认';b.onclick=ask}},4500)
 };
 if(section===0){
  panel.insertAdjacentHTML('afterbegin','<button class="enterLetter" id="editMail">'+icon('mail')+'专属信件与开启仪式<span>›</span></button>');
  $('#editMail').onclick=()=>editGift(6)
 }
 if(section===0)panel.insertAdjacentHTML('beforeend','<button class="enterLetter" id="addAlbum">'+icon('photo')+'星光拾忆 · 管理照片<span>›</span></button><p class="fine">草稿和所选图片自动保存在本机。恢复默认会清除草稿。</p>');
 if(section===0)$('#addAlbum').onclick=()=>editGift(3);
 $('#finish').onclick=()=>{if(queuedLoads)return note('正在处理图片');dismiss();layout();if(!volatile)note('已保存在本机',1250)};
 $('#apply').onclick=()=>{if(queuedLoads)return note('正在处理图片');dismiss();layout();share()}
}
