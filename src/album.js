// Controls remain part of the shared editor and never use remote image URLs.
function memoryEditor(panel,file,ready){
 const photos=work.photos,count=photos.length;
 selection=clamp(selection,0,max(0,count-1));
 const idx=selection,m=work.album[idx],img=photos[idx];
 const toggle=(id,label,value)=>'<label class="toggle">'+label+'<input type="checkbox" id="'+id+'" '+(value?'checked':'')+'></label>';
 const range=(key,label,lo=-100,hi=100)=>'<label class="slider"><span>'+label+'</span><input type="range" id="mem'+key+'" min="'+lo+'" max="'+hi+'" value="'+m[key]+'"><output>'+m[key]+(key==='z'?'%':'')+'</output></label>';
 panel.innerHTML='<section class="memoEdit"><div class="label memoTitle"><span>'+icon('photo')+'星光拾忆</span><small>'+count+' / 12</small></div>'+
  file('files',true)+file('swapFile')+
  (count?'<div class="negatives" role="group" aria-label="选择照片"></div>':'')+
  (count<12?'<button class="option" id="pickMore">'+icon('plus')+(count?'继续添加照片':'添加记忆照片')+'</button>':'')+
  (count?toggle('allMemos','显示全部照片',work.showAlbum)+toggle('hangMemos','在树上悬挂，随星空散开',work.hang)+
   '<div class="memoFocus"><canvas id="reframe" width="384" height="384" aria-label="拖动调整裁剪区域"></canvas><div class="memoActions">'+
   '<div><button id="earlier" aria-label="前移" '+(idx?'':'disabled')+'>'+icon('prev')+'</button><b>'+(idx+1)+' / '+count+'</b><button id="later" aria-label="后移" '+(idx+1<count?'':'disabled')+'>'+icon('next')+'</button></div>'+
   '<div><button id="replaceOne">替换</button><button id="deleteOne">移除</button></div>'+toggle('visibleMemo','显示这张',m.on)+'</div></div>'+
   '<p class="sub">拖动照片调整构图，左右箭头调整顺序。</p>'+range('z','缩放',100,400)+
   '<details class="memoAdjust"><summary>精确构图</summary>'+range('x','横向')+range('y','纵向')+
   '<div class="memoButtons"><button id="uncrop">保留全图</button><button id="resetCrop">居中裁剪</button></div></details>'+
   '<div class="memoText"><label>标题<input id="memoTitle" type="text" maxlength="24" placeholder="那一天"></label><label>日期<input id="memoDate" type="date"></label></div>'+
   '<label class="memoMessage">寄语<textarea id="memoNote" maxlength="80" rows="2" placeholder="把想留住的话写在这里"></textarea></label>'+
   '<div class="memoButtons"><button class="option" id="showTree">预览圣诞树</button><button class="option" id="showMem">预览记忆</button></div>'+
   '<button class="textBtn inlineLink" id="clearMemos">清空所有记忆照片</button><div hidden id="clearWarning"><p>删除本机草稿中的全部记忆照片、照片文字和旧版照片草稿，保留本作品的其他设置。已发出的文件和链接不受影响。</p><div class="memoButtons"><button id="refuseClear">取消</button><button id="confirmClear">确认清空</button></div></div>':
   '<div class="memoEmpty"><div aria-hidden="true">'+icon('photo')+'</div><strong>把回忆挂在星光里</strong><p>可一次选择多张照片。轻触树上的相片，重温那一刻。切换到星空，看它们随星尘散开。</p></div>')+
  '<p class="fine">照片仅在本机处理和保存，每张最大 25 MB。分享时可选择附上可见照片，默认不附图。</p></section>';
 const files=$('#files'),swap=$('#swapFile');
 function changed(){
  previousCard=null;hits.length=0;$('#keptPhoto').hidden=true;$('#keptPhoto').removeAttribute('src');
  updateNav();persistSoon();wake(850)
 }
 function redraw(index,hard=false){
  selection=photoIndex=max(0,index);photoPos=max(0,photoIds().indexOf(photoIndex));changed();
  if(hard)persist();
  editGift(3)
 }
 async function loadFiles(input,replace){
  const allFiles=Array.from(input.files||[]);input.value='';
  if(!allFiles.length||queuedLoads||!ready())return;
  const batch=allFiles.slice(0,replace?1:12-count),items=[];
  const block=panel.querySelector('.memoEdit');
  block.inert=true;block.setAttribute('aria-busy','true');
  queuedLoads++;const rev=revision;
  try{
   for(const f of batch){
    if(!ready()||revision!==rev)break;
    try{items.push(await photoFrom(f,weak?872:1180))}catch{}
   }
  }finally{queuedLoads--;block.inert=false;block.removeAttribute('aria-busy')}
  if(!ready()||revision!==rev){items.forEach(freePhoto);return}
  if(!items.length)return note('未读到照片，请选择 25 MB 以内的 JPEG、PNG 或其他受支持的图片。',4200);
  if(replace){
   freePhoto(img);photos[idx]=items[0];Object.assign(m,{x:0,y:0,z:100,full:false})
  }else{
   if(!count){work.hang=true;work.showAlbum=true}
   photos.push(...items);
   for(const v of items)work.album.push(safeMemo())
  }
  redraw(replace?idx:count,replace);
  if(batch.length<allFiles.length||items.length<batch.length)note('已添加 '+items.length+' 张，超出 12 张或无法解码的图片已跳过。',4100);
  else if(!work.showAlbum)note('照片已保存，请打开「显示全部照片」')
 }
 if($('#pickMore'))$('#pickMore').onclick=()=>files.click();
 files.onchange=()=>loadFiles(files,false);
 if(!count)return;
 const strip=$('.negatives');
 const mini=[];
 photos.forEach((src,i)=>{
  const button=document.createElement('button'),thumb=scratch(106,106);
  mini.push(thumb);button.setAttribute('aria-label','编辑第 '+(i+1)+' 张照片');button.setAttribute('aria-pressed',idx===i);
  button.className=work.album[i].on?'':'dim';
  paintWindow(thumb.getContext('2d'),src,work.album[i],106);
  button.append(thumb);button.onclick=()=>{if(!queuedLoads){selection=i;if(photoVisible(i)){photoIndex=i;wake(860);persistSoon()}editGift(3)}};
  strip.appendChild(button)
 });
 strip.scrollLeft=max(0,strip.children[idx].offsetLeft-strip.clientWidth*.5+28);
 if(count>6)strip.addEventListener('wheel',e=>{if(abs(e.deltaY)>abs(e.deltaX)&&strip.scrollWidth>strip.clientWidth){const was=strip.scrollLeft;strip.scrollLeft+=e.deltaY;if(strip.scrollLeft!==was)e.preventDefault()}},{passive:false});
 $('#replaceOne').onclick=()=>swap.click();swap.onchange=()=>loadFiles(swap,true);
 function remapLetter(asset){work.letter.photo=asset?photos.indexOf(asset):-1}
 function reorder(delta){
  const at=idx+delta,asset=photos[work.letter.photo];if(at<0||at>=count)return;
  for(const list of [photos,work.album])[list[idx],list[at]]=[list[at],list[idx]];
  remapLetter(asset);redraw(at)
 }
 $('#earlier').onclick=()=>reorder(-1);$('#later').onclick=()=>reorder(1);
 $('#deleteOne').onclick=()=>{
  const a=photos[work.letter.photo];photos.splice(idx,1);work.album.splice(idx,1);freePhoto(img);remapLetter(a);
  redraw(min(idx,count-2),true)
 };
 $('#clearMemos').onclick=()=>{$('#clearWarning').hidden=false;$('#clearMemos').hidden=true;$('#confirmClear').scrollIntoView({block:'nearest'})};
 $('#refuseClear').onclick=()=>{$('#clearWarning').hidden=true;$('#clearMemos').hidden=false};
 $('#confirmClear').onclick=()=>{
  photos.forEach(freePhoto);photos.length=work.album.length=0;work.letter.photo=-1;work.showAlbum=work.hang=true;
  let ok=true;
  try{
   localStorage.removeItem(storeKey);
   for(const key of [oldKey,priorKey]){
    const legacy=localStorage.getItem(key);
    if(!legacy)continue;
    try{if(unpack(legacy).cards.length)localStorage.removeItem(key)}catch{ok=false}
   }
  }catch{ok=false}
  try{history.replaceState(null,'',location.pathname+location.search)}catch{}
  redraw(0,true);note(ok&&!volatile?'已清空本机记忆照片':'当前照片已清空，无法确认旧存储，建议清除此站点数据。',3600)
 };
 $('#allMemos').onchange=e=>{work.showAlbum=e.target.checked;changed()};
 $('#hangMemos').onchange=e=>{work.hang=e.target.checked;changed()};
 $('#visibleMemo').onchange=e=>{m.on=e.target.checked;strip.children[idx].classList.toggle('dim',!m.on);changed()};
 $('#showTree').onclick=()=>{changeMode(0);dismiss();layout()};
 $('#showMem').onclick=()=>{if(!photoIds().length)return note('请先打开照片显示');photoIndex=idx;changeMode(2);dismiss();layout()};
 for(const [id,key,n] of [['memoTitle','title',24],['memoDate','date',10],['memoNote','note',80]]){
  const input=$('#'+id);input.value=m[key];input.oninput=()=>{m[key]=cleanText(input.value,n);changed()}
 }
 const preview=$('#reframe'),handles=['x','y','z'].map(key=>$('#mem'+key));
 function repaint(){
  for(const c of [preview,mini[idx]])paintWindow(c.getContext('2d'),img,m,c.width);
  handles.forEach((el,i)=>{el.value=m['xyz'[i]];el.nextElementSibling.textContent=el.value+(i===2?'%':'')});
  $('#uncrop').setAttribute('aria-pressed',m.full);$('#resetCrop').setAttribute('aria-pressed',!m.full&&m.z===100&&!m.x&&!m.y)
 }
 function adjust(x,y,z,full=false){
  m.x=clamp(Math.round(x),-100,100);m.y=clamp(Math.round(y),-100,100);m.z=clamp(Math.round(z),100,400);m.full=full;
  repaint();changed()
 }
 handles.forEach((el,j)=>el.oninput=()=>{m['xyz'[j]]=Number(el.value);adjust(m.x,m.y,m.z)});
 $('#uncrop').onclick=()=>adjust(0,0,100,true);$('#resetCrop').onclick=()=>adjust(0,0,100);
 let down;
 preview.onpointerdown=e=>{
  if(e.button||down)return;
  const w=preview.clientWidth,scale=m.z/100*w/min(img.width,img.height);
  down={id:e.pointerId,x:e.clientX,y:e.clientY,h:m.x,v:m.y,w:img.width*scale-w,hgt:img.height*scale-w};
  try{preview.setPointerCapture(e.pointerId)}catch{}
 };
 preview.onpointermove=e=>{
  if(down?.id!==e.pointerId)return;
  const a=down;
  if(!m.full)adjust(a.w>1?a.h-(e.clientX-a.x)*200/a.w:0,a.hgt>1?a.v-(e.clientY-a.y)*200/a.hgt:0,m.z)
 };
 preview.onpointercancel=preview.onlostpointercapture=preview.onpointerup=()=>{down=null};repaint()
}

// Focus the chosen plane inside the existing modal and focus/keyboard system.
let exitViewer=null;
function viewer(){
 const ids=photoIds();if(!ids.length)return;
 if(!ids.includes(photoIndex))photoIndex=ids[0];
 openSheet('星光拾忆','<div class="focusStage"><figure id="memoFigure"><canvas id="view" aria-label="记忆照片" role="img"></canvas><figcaption><strong id="focusName"></strong><time id="focusDay"></time></figcaption></figure><p id="focusNote" aria-live="polite"></p></div><div class="memoNav"><button id="last" aria-label="上一张">'+icon('prev')+'</button><span id="index"></span><button id="next" aria-label="下一张">'+icon('next')+'</button></div>',true);
 overlay.classList.add('albumView');
 const stage=$('.focusStage'),frame=$('#memoFigure'),view=$('#view');
 let closing=false,swipe,animation,slid;
 function paint(delta){
  if(closing)return;
  const m=work.album[photoIndex],source=currentPhoto();
  const w=min(1152,max(source.width,source.height));
  view.width=view.height=w;paintWindow(view.getContext('2d'),source,m,w);
  view.setAttribute('aria-label',m.title||'记忆照片');
  $('#focusName').textContent=m.title||(!m.date?caption():'');
  frame.classList.toggle("wordless",!m.note);
  $('#focusNote').textContent=m.note;$('#focusNote').hidden=!m.note;
  $('#focusDay').textContent=m.date.replace(/-/g,'  ·  ');
  $('#index').textContent=(ids.indexOf(photoIndex)+1)+'   /   '+ids.length;
  stage.scrollTop=0;
  if(delta&&frame.animate&&!stopMotion){
   animation?.cancel();
   animation=frame.animate([{transform:'perspective(900px) translateX('+(delta*13)+'%) rotateY('+delta*14+'deg)',opacity:.16},{transform:'none',opacity:1}],{duration:420,easing:'cubic-bezier(.16,.75,.27,1)'})
  }
 }
 function travel(reverse){
  if(stopMotion||!frame.animate)return;
  const a=hits.find(v=>v.i===photoIndex&&v.alpha>.14),r=frame.getBoundingClientRect();
  const pose=a?'perspective(1020px) translate('+(a.x-r.x-r.width/2)+'px,'+(a.y-r.y-r.height/2)+'px) rotateZ('+a.angle+'rad) rotateY('+Math.acos(clamp(a.tx))*Math.sign(a.x-state.cx)+'rad) scale('+a.size/max(r.width,1)+')':'translateY(7%) scale(.74)';
  const keys=[{transform:pose,opacity:a?.alpha||0},{transform:'none',opacity:1}];
  animation=frame.animate(reverse?keys.reverse():keys,{duration:reverse?385:630,easing:'cubic-bezier(.2,.72,.22,1)',fill:'both'});
  return animation
 }
 activeCard=paint;paint(0);travel(false);
 $('#last').onclick=()=>turnPhoto(-1);$('#next').onclick=()=>turnPhoto(1);
 $('#last').hidden=$('#next').hidden=ids.length<2;
 stage.onpointerdown=e=>{slid=false;swipe=e.clientX;try{e.target.setPointerCapture(e.pointerId)}catch{}};
 stage.onpointercancel=()=>{swipe=null};
 stage.onpointerup=e=>{if(swipe!=null&&abs(e.clientX-swipe)>40){slid=true;turnPhoto(e.clientX<swipe?1:-1)}swipe=null};
 overlay.onclick=e=>{if(!slid&&[overlay,stage,body].includes(e.target))dismiss()};
 const finish=()=>{if(exitViewer===leave){exitViewer=null;dismiss()}};
 function leave(){
  if(closing)return;closing=true;animation?.cancel();overlay.classList.add('recede');
  const back=travel(true);
  if(!back){finish();return}
  back.onfinish=finish;setTimeout(finish,470)
 }
 exitViewer=leave;
 cleanup=()=>{
  exitViewer=null;animation?.cancel();overlay.classList.remove('albumView','recede');
  overlay.onclick=e=>{if(e.target===overlay)dismiss()};
  view.width=view.height=1;wake(760)
 }
}
