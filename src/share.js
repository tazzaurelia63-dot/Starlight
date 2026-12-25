// Card generation is a view of the current work, never a second draft.
let previousCard=null;
async function copyCard(url,button,box=$('#linkBox'),message='已复制完整链接，请发送给收件人'){
 if(!url||!box||!button.isConnected)return;
 box.hidden=false;box.value=url;
 const select=()=>{box.focus({preventScroll:true});box.select();box.setSelectionRange(0,url.length)};
 let ok=false,legacy=false;
 try{await navigator.clipboard.writeText(url);ok=true}catch{
  try{select();legacy=true;ok=document.execCommand('copy')}catch{}
 }
 if(ok){
  const label=button.innerHTML;button.disabled=true;button.innerHTML=icon('check')+'已复制';
  setTimeout(()=>{if(button.isConnected){button.innerHTML=label;button.disabled=false}},1800);
  note(legacy?'已尝试复制，请核对下方网址':message)
 }else{select();box.scrollIntoView({block:'nearest'});note('浏览器限制复制，请长按选中的完整网址',4500)}
}
function cardPreview(canvas){
 // Capture the next completed frame before WebGL clears its output.
 try{
  const {w,h}=state,r=min(1,780/w,395/h);
  const W=canvas.width=Math.max(1,Math.round(w*r)),H=canvas.height=Math.max(1,Math.round(h*r));
  const c=canvas.getContext('2d');
  paintBackground(c,W,H);
  for(const layer of [orbits,eng.canvas,words,...($("#include")?.checked?[memories]:[])])if(layer.width>1&&layer.height>1)c.drawImage(layer,0,0,W,H);
  canvas.dataset.drawn='true'
 }catch{canvas.setAttribute('aria-label','预览不可用，请关闭窗口查看主场景')}
}
// Render an opt-in static picture from the same selected content. Hidden photos
// and hidden letters are never baked into the picture.
function makeSharePoster(keep){
 const canvas=framePlan(720,1280,{words:true,photos:keep}).paint(state,true);
 const jpeg=canvas.toDataURL('image/jpeg',.84);
 if(!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(jpeg)||jpeg.length>500000)throw Error('Poster');
 return jpeg
}
function escPreview(text){return String(text).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))}
function withStaticPreview(original,token,jpeg,wish,reader){
 const photo=jpeg&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(jpeg)&&jpeg.length<=500000?'<img class="offlinePoster" alt="星光圣诞贺卡静态预览" src="'+jpeg+'">':'';
 const copy=wish?'<p class="offlineWish">'+escPreview(wish)+'</p>':'';
 // Replace before the gift payload is inserted; never treat the payload as markup.
 return original.replace('<!-- offline-poster -->',()=>photo+copy)
  .replace(/(<strong id="readerOrigin">)[^<]*(<\/strong>)/,(_,a,b)=>a+escPreview(reader)+b)
  .replace('BUNDLED_CARD_PAYLOAD',()=>token)
}
function share(){
 if(hydrating||queuedLoads){note('正在读取图片，请稍候');return}
 if(!guest)persist();
 if(guest&&!incoming&&/^#s[45]/.test(originalHash))return missingGift(Error('Link'),originalHash);
 openSheet(guest?'分享贺卡':'生成贺卡',
  '<canvas id="cardSample" aria-label="贺卡预览"></canvas>'+
  (guest?'':'<button id="modify" class="textBtn">'+icon('edit')+'继续编辑</button>')+
  (photoIds().length?'<label class="toggle">附上 '+photoIds().length+' 张可见照片<input id="include" type="checkbox"></label><p id="photoScope" class="fine"></p>':work.photos.length?'<p class="fine">照片均已隐藏，不会随贺卡发送。</p>':'')+
  (offlineMode?'':'<div id="sendArea"></div><textarea id="linkBox" rows="2" hidden readonly spellcheck="false" aria-label="完整贺卡链接"></textarea>')+
   '<details class="deliveryBox" id="deliveryBox"><summary>免寄存文件</summary>'+
    '<p class="fine">包含显示的图文、已启用的信件和彩蛋、自选背景及勾选的照片。不含本地音频。文件未加密，发出后无法撤回。</p>'+
    '<button id="localCopy" class="option">'+icon('gift')+'生成贺卡 TXT</button><div id="txtFiles"></div>'+
    (offlineMode?'':'<button id="receiveURL" class="textBtn inlineLink">复制收件网址</button><textarea id="readerAddress" rows="2" aria-label="收件网址" readonly hidden></textarea>')+
    '<p class="fine">TXT 需要在星光圣诞树中导入。'+(offlineMode?'':'想离线欣赏，可选下方的互动 HTML。')+'</p></details>'+
   '<button class="option" id="wechatPoster">'+icon('photo')+'微信直接查看 · 保存图片</button><div id="wechatPreview"></div>'+
   '<p class="fine">直接把图片作为照片发给对方，不需要运行脚本；互动效果请发送网页链接或原贺卡文件。</p>'+
   '<div class="row exports"><button class="option" id="screen">'+icon('camera')+'图片与视频</button>'+
   (offlineMode?'':'<button id="keepsake" class="option" aria-label="互动文件">'+icon('save')+'互动 HTML</button>')+'</div>'+
   (photoIds().length?'<button class="option" id="poster">'+icon('photo')+'另存照片合辑</button>':'')+
   (guest?'<button id="modify" class="option">'+icon('edit')+'我也要做一张</button>':'')+
   (offlineMode?'':'<p class="fine">互动 HTML 可独立欣赏，含所选图文，不能撤回。链接和文件均不含本地音频。</p><div id="retract"></div>'));
 const sample=$('#cardSample');
 state.capturePreview=sample;
 const clearPreview=()=>{if(state.capturePreview===sample)state.capturePreview=null};
 cleanup=clearPreview;
 $('#screen').onclick=mediaPanel;
 $('#modify').onclick=()=>editGift(guest?0:modeBeforeEdit);
 if(photoIds().length)$('#poster').onclick=()=>saveImage(true);
 const include=$('#include'),attached=()=>include?include.checked:!work.photos.length;
 function describeSelection(){
  if(!include)return;
  $('#photoScope').textContent=attached()?'包含可见照片、标题、日期和寄语。隐藏照片不会发送。':'不含记忆照片、照片文字或信件附图。已显示的头像和自选背景仍会保留。';
  state.capturePreview=sample;wake(240)
 }
 describeSelection();
 const fileBox=$('#deliveryBox'),discardTxt=wireFiles($('#txtFiles'),attached);
 const staticBox=$('#wechatPreview'),staticButton=$('#wechatPoster');
 let posterData='';
 function clearPoster(){posterData='';staticBox.replaceChildren()}
 staticButton.onclick=()=>{
  try{
   if(!posterData)posterData=makeSharePoster(attached());
   staticBox.replaceChildren();
   const img=document.createElement('img');img.className='preview';img.alt='贺卡静态预览';img.src=posterData;
   const save=document.createElement('a');save.className='save';save.href=posterData;save.download='Starlight-WeChat.jpg';save.textContent='保存 JPG 图片（也可长按图片）';
   staticBox.append(img,save);staticBox.scrollIntoView({block:'nearest'})
  }catch{note('图片生成失败，请使用图片与视频或截屏。')}
 };
 cleanup=()=>{clearPreview();discardTxt()};
 if(include)include.onchange=()=>{describeSelection();discardTxt();clearPoster()};
 if(offlineMode){fileBox.open=true;return}
 // online-panel-begin
 const prepared=document.createElement('div');
 prepared.id='prepared';
 $('#keepsake').parentElement.after(prepared);
 let localFile='',localJob;
 function discard(){
  discardTxt();$('#keepsake').disabled=false;$('#keepsake').innerHTML=icon('save')+'互动 HTML';
  localJob?.abort();localJob=null;
  if(localFile){const old=localFile;setTimeout(()=>URL.revokeObjectURL(old),35000);localFile=''}
  prepared.replaceChildren()
 }
 const send=$('#sendArea'),manual=$('#linkBox'),save=$('#keepsake'),fileRow=save.parentElement;
 function restoreSave(){
  if(save.parentElement===fileRow)return;
  fileRow.append(save);fileRow.after(prepared);save.setAttribute('aria-label','互动文件');
  if(!save.disabled)save.innerHTML=icon('save')+'互动 HTML'
 }
 let sequence=0,control,chosen='c';
 const options=typeof cardHosts==='undefined'?null:cardHosts;
 function hostLabel(code){
  const h=options?.[code];
  return h?new URL(h.origin).hostname+' · '+h.days+' 天':new URL(vaultRoot,location.href).hostname+' · 30 天'
 }
 cleanup=()=>{clearPreview();sequence++;control?.abort();discard()};
 manual.onclick=()=>{manual.select();manual.setSelectionRange(0,manual.value.length)};
 function retract(){
  const target=$('#retract');if(!target)return;
  const rec=receipt();
  if(!rec||guest&&rec.id!==previousCard?.id){target.replaceChildren();return}
  target.innerHTML='<button class="textBtn muted" id="withdraw">撤回最近生成的短链接</button>';
  const b=$('#withdraw');
  if(options)b.textContent='撤回最近的短链接 · '+new URL(rec.root).hostname;
  b.onclick=()=>{
   b.textContent='确认撤回？之前的收件人将无法重新打开';
   b.onclick=async()=>{
    b.disabled=true;
    try{
     await revokeItem(rec);
     if(previousCard?.id===rec.id)previousCard=null;
     if(send.isConnected){refresh();note('短链接已撤回，本机作品仍保留')}
    }catch(e){
     if(e.message==='gone'){rememberReceipt(null);previousCard=null;if(send.isConnected)refresh()}
     else{b.disabled=false;note('暂时无法撤回，请检查网络',3500)}
    }
   }
  }
 }
 function ready(link,remote=false){
  if(!send.isConnected)return;
  restoreSave();
  const ref=remote&&options?new URL(link).hash.charAt(3):'';
  send.innerHTML='<button id="copy" class="primary">'+icon('link')+'复制专属链接</button><p class="fine">'+
   (remote?'已回读验证 · '+hostLabel(ref)+'。请只发给收件人。若浏览器限制复制，长按下方网址即可。':'文字与设置直接保存在链接中，无需寄存。拿到链接的人均可查看。')+'</p>';
  manual.value=link;manual.hidden=!remote;
  $('#copy').onclick=()=>copyCard(link,$('#copy'));
  retract()
 }
 function refresh(){
  restoreSave();sequence++;control?.abort();control=null;manual.hidden=true;manual.value='';
  const keep=attached(),pictures=!!(work.profile.show&&work.media.avatar||work.profile.bg===5||keep&&photoIds().length);
  if(guest&&/^#s[45]/.test(incoming)&&keep){ready(safeBase()+incoming,true);return}
  let mini='';
  try{
   let token=pack('mini',keep);
   if(!pictures){const note=compactNote(keep);if(note&&(!token||note.length<token.length))token=note}
   else{const compressed=pack('avatar-note',keep);if(compressed&&(!token||compressed.length<token.length))token=compressed}
   if(token){unpack(token);mini=safeBase()+token}
  }catch{}
  const light=mini?'<button class="option" id="mini">'+icon('link')+(pictures?'复制免寄存链接 · 压缩头像':'复制免寄存链接')+'</button><p class="fine">不连接寄存服务。链接内含可读的文字及设置，无法撤回。仅发给收件人。</p>':'<p class="fine">所选图文超出免寄存链接的容量。可选择加密短链接，或直接分享文件。</p>';
  let cloudData;
  // Full-size images are compressed only when needed, outside the editor transition.
  if(previousCard&&previousCard.expires>Date.now())try{cloudData=pack('cloud',keep)}catch{}
  if(previousCard&&previousCard.token===cloudData&&previousCard.expires>Date.now()){
   ready(previousCard.url,true);return
  }
  const can=cryptoReady();
  const route=options?'<div class="publicRoutes" role="group" aria-label="选择公网寄存服务">'+
   Object.keys(options).map(code=>'<button type="button" data-addr="'+code+'" aria-pressed="'+(chosen===code)+'"><b>'+new URL(options[code].origin).hostname+'</b><span>'+options[code].days+' 天</span></button>').join('')+'</div>':'';
  const scope=[work.profile.titleOn&&'标题',work.profile.show&&(work.media.avatar?'头像和昵称':'昵称'),work.profile.wishOn&&'祝福',work.letter.enabled&&'信件',work.letter.egg&&'彩蛋',work.profile.bg===5&&work.media.back&&'背景图',keep&&photoIds().length?photoIds().length+' 张照片和说明':''].filter(Boolean);
  const hosting='<p class="privacy" id="scopeCloud">包含场景设置'+(scope.length?'、'+scope.join('、'):'')+'。不含本地音乐。</p>'+
   '<p class="privacy">本机加密后，密文仅发至 <strong id="hostName"></strong>。服务可见 IP、时间和大小。完整链接含密钥，请只发给收件人。可在原浏览器撤回最近一张。</p>';
  send.innerHTML='<div id="alternatives"><p role="status" id="network" hidden></p>'+light+'</div>'+(can?'<details class="cloudDetails"'+(!mini?' open':'')+'><summary>加密短链接</summary>'+route+hosting+
   '<button class="primary" id="cloud">'+icon('link')+'同意上传并生成短链接</button></details>':'');
  const buttons=options&&can?Array.from(send.querySelectorAll('[data-addr]')):[];
  function selectDestination(code){
   chosen=code;
   for(const item of buttons)item.setAttribute('aria-pressed',String(item.dataset.addr===chosen));
   $('#hostName').textContent=hostLabel(code)
  }
  if(can){
   selectDestination(chosen);
   for(const item of buttons)item.onclick=()=>{
    if($('#cloud').disabled)return;
    selectDestination(item.dataset.addr);
    $('#cloud').textContent='同意上传并生成短链接';
    $('#network').hidden=true;
    $('#alternatives').classList.remove('netFallback');restoreSave()
   }
  }
  function alternatives(message){
   const box=$('#alternatives'),msg=$('#network');
   box.classList.add('netFallback');msg.hidden=false;
   msg.textContent=message+' 本机作品未更改。'+(mini?'可直接使用免寄存分享链接，或发送 JPG、TXT、HTML 文件。':'所选图文可通过 TXT 或互动 HTML 完整保留；静态 JPG 可直接发送。');
   if(save.parentElement!==box){
    save.setAttribute('aria-label','生成离线互动 HTML');
    if(!save.disabled)save.innerHTML=icon('save')+'生成离线互动 HTML';
    box.append(save,prepared)
   }
  }
  if(!can)alternatives(vaultAvailable?'此环境不支持加密寄存。':'此预览未开放在线寄存。');
  if($('#mini'))$('#mini').onclick=()=>copyCard(mini,$('#mini'));
  if(can)$('#cloud').onclick=async()=>{
   const stamp=++sequence,submit=$('#cloud'),msg=$('#network');
   control=new AbortController();
   const progress=text=>{if(send.isConnected&&stamp===sequence)submit.textContent=text};
   msg.hidden=true;submit.disabled=true;progress('正在准备作品…');
   for(const b of buttons)b.disabled=true;
   if(include)include.disabled=true;
   try{
    if(!cloudData){
     await new Promise(done=>setTimeout(done,0));
     if(stamp!==sequence||!send.isConnected)return;
     cloudData=pack('cloud',keep)
    }
    const record=await createVault(cloudData,progress,control.signal,chosen);
    if(stamp!==sequence||!send.isConnected)return;
    previousCard={...record,token:cloudData};ready(record.url,true)
   }catch(e){
    if(!send.isConnected||stamp!==sequence)return;
    alternatives(networkHint(e)+(options?'未转发给其他服务。可手动选择另一项，再确认上传。':''));
    submit.textContent='重试生成短链接';submit.disabled=false;
    retract();
    msg.scrollIntoView({block:'nearest'})
   }finally{for(const b of buttons)b.disabled=false;if(include)include.disabled=false}
  };
  retract()
 }
 refresh();
 if(include)include.onchange=()=>{describeSelection();discard();clearPoster();refresh()};
 // Build an independent style-only snapshot. No custom identity or message.
 const scenery=document.createElement('button');scenery.className='textBtn inlineLink';
 scenery.textContent='复制纯景观链接 · 无照片、头像、信件或自选背景';scenery.id='landscapeOnly';
 const linkField=document.createElement('textarea');linkField.readOnly=true;linkField.hidden=true;linkField.setAttribute('aria-label','纯景观链接');
 fileBox.before(scenery,linkField);
 scenery.onclick=()=>{
  const g={...work.profile,show:false,titleOn:false,wishOn:false,nick:'',titleContent:'',bg:work.profile.bg===5?0:work.profile.bg};
  const defaults=initial();for(const k in g)if(g[k]===defaults[k])delete g[k];
  const data=encodeString(JSON.stringify({v:4,fx:6,t:work.theme,m:work.mode,g,p:0}));
  const encoded=data.length.toString(36).padStart(3,'0')+data;
  const token='#p4'+check(encoded).padStart(7,'0')+encoded+'x';
  if(token.length+safeBase().length>1800)return note('设置较多，请精简后再复制');
  unpack(token);copyCard(safeBase()+token,scenery,linkField,'已复制纯景观链接')
 };
 save.onclick=async()=>{
  if(localFile){prepared.querySelector('a')?.click();return}
  save.disabled=true;save.textContent='打包中…';
  const signal=localJob=typeof AbortController==='function'?new AbortController():{signal:{aborted:false},abort(){this.signal.aborted=true}};
  let timeout;
  try{
   const token=pack('file',attached());
   const original=await Promise.race([localTemplate(signal.signal),new Promise((_,reject)=>{
    timeout=setTimeout(()=>{signal.abort();reject(Error('Timeout'))},12000)
   })]);
   unpack(token);
   if(!original.includes('BUNDLED_CARD_PAYLOAD'))throw Error();
   let jpeg='';
   try{jpeg=posterData||makeSharePoster(attached())}catch{}
   const file=withStaticPreview(original,token,jpeg,[caption(),work.profile.show?work.profile.nick:'',cardWish()].filter(Boolean).join('\n'),safeBase()+'#open');
   if(readEmbeddedCard(file)!==token)throw Error('Invalid');
   const a=document.createElement('a');a.download='Starlight-Card.html';
   if(signal!==localJob||!save.isConnected)return;
   a.href=localFile=URL.createObjectURL(new Blob([file],{type:'text/html;charset=utf-8'}));
   a.className='save';a.textContent='下载互动贺卡 HTML';
   prepared.append(a);
   const tip=document.createElement('p');tip.className='fine';
   tip.textContent='若未自动下载，请轻点上方保存。含静态贺卡预览；微信文件预览不保证执行动画。请用浏览器打开互动版，或在收件页选择原文件。文件无加密、不可撤回。';
   prepared.append(tip);
   a.click();
   a.scrollIntoView({block:'nearest'});
   note('互动文件已生成，请用支持脚本的浏览器打开',3200)
  }catch{if(localJob===signal&&save.isConnected)(fileBox.open=true,note('无法生成 HTML。可使用免寄存文件，保存 TXT。',4200))}
  finally{
   clearTimeout(timeout);
   if(signal===localJob){
    save.disabled=false;save.innerHTML=icon('save')+(save.parentElement===fileRow?'互动 HTML':'生成离线互动 HTML')
   }
  }
 };
 // online-panel-end
}
