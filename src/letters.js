// Letters are plain text. No user string is ever parsed as markup.
const envelope=$('#envelope'),mailButton=$('#readMail');
let waiting=false,ceremony=null,openedEgg=false,savedView=null,mailPreview=false;
function waitingGift(){return waiting}
function refreshLetter(){
 const l=work.letter;mailButton.hidden=!l.enabled||l.egg===3&&!openedEgg;
 document.body.classList.toggle('hasLetter',!mailButton.hidden);
 const here=$('#readMailAgain');if(here)here.hidden=!l.ritual
}
function resetRitual(){
 waiting=false;openedEgg=false;ceremony=null;mailPreview=false;savedView=null;
 envelope.hidden=true;document.body.classList.remove('wrapped','unfold');
 for(const el of all('.chrome'))el.inert=isClean();
 $('#touch').inert=false;$('#keptPhoto').hidden=true
}
function presentGift(preview=false){
 if(!overlay.hidden)dismiss();
 if(waiting)return;
 if(isClean())clean(false);
 if(session)stopHands();
 resetRitual();mailPreview=preview;
 if(preview)layout();
 savedView={mode:work.mode,zoom:scaleTo,tilt,angle:theta};
 waiting=true;state.M=state.S=0;state.birth=0;intro=0;lastInk=-1;
 greeting();celestial.reset();skipArrival.hidden=true;
 envelope.hidden=false;envelope.inert=false;document.body.classList.add('wrapped');
 $('#mailTo').textContent=work.profile.wishOn&&work.who?'致 '+work.who:'给你的一封冬日来信';
 $('#openWrap').focus({preventScroll:true});
 for(const el of all('.chrome'))el.inert=true;
 touch.inert=true;wake(480)
}
function unlockGift(skip=false){
 if(!waiting)return;
 waiting=false;document.body.classList.remove('wrapped');document.body.classList.add('unfold');
 for(const el of all('.chrome'))el.inert=false;
 touch.inert=false;touch.focus({preventScroll:true});
 envelope.inert=true;
 setTimeout(()=>{if(!waiting){envelope.hidden=true;document.body.classList.remove('unfold')}envelope.inert=false},skip||stopMotion?0:630);
 if(skip||stopMotion||paused){
  finishEntry();state.S=+(work.mode===1);state.M=+(work.mode===2);wake();return
 }
 // work.mode, the author's draft and their zoom are not modified by the ceremony.
 ceremony={started:state.time};state.birth=0;intro=0;lastInk=-1;
 celestial.reset();skipArrival.hidden=false;skipArrival.parentElement.classList.add('introActive');wake(600)
}
function endCeremony(){
 if(!ceremony)return;
 ceremony=null;refreshLetter();
 if(work.photos.length&&work.letter.egg!==3&&work.letter.enabled&&work.letter.photo>=0&&work.mode!==2&&!isClean()&&!stopMotion&&overlay.hidden){
  const image=photoVisible(work.letter.photo)&&cutPhoto(work.letter.photo);
  if(image){
   const el=$('#keptPhoto');el.src=image.toDataURL('image/jpeg',.84);el.hidden=false;
   setTimeout(()=>{el.hidden=true;el.removeAttribute('src')},3600)
  }
 }
}
$('#openWrap').onclick=()=>unlockGift(false);
$('#skipWrap').onclick=()=>unlockGift(true);
mailButton.onclick=()=>openMail();
$('#keptPhoto').onclick=()=>openMail();
function openSecret(){
 const l=work.letter;
 if(l.egg===1&&l.secret){note(l.secret,5800);return true}
 if(l.egg===2){fireNow();return true}
 if(l.egg===3&&l.enabled){openedEgg=true;refreshLetter();openMail();return true}
 return false
}
function openMail(preview=false){
 const l=work.letter;if(!l.enabled||l.egg===3&&!openedEgg&&!preview)return;
 $('#keptPhoto').hidden=true;
 openSheet('冬日来信','<article class="paper6" id="sheetPaper"><div class="salute"></div><h2></h2><img alt="信中照片" hidden><div class="letterText"></div><footer><b></b><time></time></footer></article>'+
  (preview?'<button id="backMail" class="option">返回写信</button>':l.ritual?'<button id="reopenMail" class="option">重播开启仪式</button>':''));
 const paper=$('#sheetPaper');
 if(l.animate&&!stopMotion)paper.classList.add('floatLetter');
 const ink=l.color||'#dcecff';paper.style.color=ink;
 const rgb=[1,3,5].map(i=>parseInt(ink.slice(i,i+2),16));
 if(.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]<138)paper.classList.add('lightPaper');
 paper.querySelector('.salute').textContent=work.profile.wishOn&&work.who?'致 '+work.who:'';
 paper.querySelector('h2').textContent=l.subject||'见字如晤';
 paper.querySelector('.letterText').textContent=l.body||cardWish()||'圣诞快乐';
 paper.querySelector('footer b').textContent=l.signature||(work.profile.show?work.profile.nick:'');
 paper.querySelector('time').textContent=l.date||'';
 const img=paper.querySelector('img'),source=photoVisible(l.photo)&&cutPhoto(l.photo);
 if(source){img.src=source.toDataURL('image/jpeg',.92);img.hidden=false}
 if(preview)$('#backMail').onclick=()=>{dismiss();editGift(6)};
 else if(l.ritual)$('#reopenMail').onclick=()=>presentGift(true)
}
function letterFields(panel){
 const l=work.letter;
 panel.innerHTML='<div class="v6Title"><h3>冬日来信</h3><button class="textBtn" id="backType">返回文字</button></div>'+
 '<label class="toggle">收件人先拆信封<input type="checkbox" id="ritual"></label>'+
 '<p class="fine">开启仪式约 8 秒。收件人可以跳过。关闭后直接进入原有场景。</p>'+
 '<label class="toggle">附上一封信<input type="checkbox" id="letterOn"></label>'+
 '<section class="mailFields" id="mailFields">'+
 '<label>收件人 · 与祝福同步<input type="text" id="letterTo" maxlength="16" placeholder="选填"></label>'+
 '<label>信件标题<input type="text" maxlength="52" id="subject" placeholder="见字如晤"></label>'+
 '<label>正文　<small id="chars"></small><textarea maxlength="1500" rows="6" id="letterText" placeholder="把想说的话写在这里…"></textarea></label>'+
 '<label>署名<input type="text" id="signature" maxlength="28" placeholder="默认使用显示的昵称"></label>'+
 '<label>日期<input type="date" id="letterDate"></label>'+
 '<div class="fxRow"><label class="inkwell">信纸文字<input id="mailInk" type="color"></label><button id="clearInk">默认颜色</button></div>'+
 '<label class="toggle">展信动画<input id="letterMotion" type="checkbox"></label>'+
 '<div class="label">附上记忆中的一张照片</div><div class="mailPics"></div>'+
 '<p class="fine">只会寄出「星光拾忆」里可见且同意附上的照片。</p></section>'+
 '<div class="label">轻点树顶星</div><div class="tiles choose6" style="--cols:4" id="eggs">'+['无彩蛋','悄悄话','烟花','藏信'].map(n=>'<button>'+n+'</button>').join('')+'</div>'+
 '<label id="secretLabel">悄悄话<textarea id="secret" rows="3" maxlength="90"></textarea></label>'+
 '<p class="fine">彩蛋只改变发现方式，持有作品的人仍能读取内容。信件和悄悄话均不印在海报上。</p>'+
 '<div class="row"><button class="option" id="tryMail">预览信件</button><button class="option" id="tryWrap">预览拆封</button></div>';
 const update=()=>{
  $('#ritual').checked=l.ritual;$('#letterOn').checked=l.enabled;
  $('#mailFields').hidden=!l.enabled;$('#tryMail').hidden=!l.enabled;
  $('#secretLabel').hidden=l.egg!==1;
  $('#chars').textContent=Array.from(l.body).length+' / 1500';
  all('#eggs button').forEach((b,i)=>b.setAttribute('aria-pressed',i===l.egg));
  refreshLetter();persistSoon()
 };
 $('#backType').onclick=()=>editGift(0);
 $('#ritual').oninput=e=>{l.ritual=e.target.checked;update()};
 $('#letterOn').oninput=e=>{l.enabled=e.target.checked;if(!l.enabled&&l.egg===3)l.egg=0;update()};
 $('#letterMotion').checked=l.animate;$('#letterMotion').onchange=e=>{l.animate=e.target.checked;update()};
 const to=$('#letterTo');to.value=work.who;
 to.oninput=()=>{work.who=cleanText(to.value,16);work.profile.wishOn=true;Object.assign(state,composition(state.w,state.h,state.padTop,state.padBottom));greeting();landscape();update()};
 for(const [id,key] of [['subject','subject'],['signature','signature'],['letterDate','date'],['letterText','body'],['secret','secret']]){
  const el=$('#'+id);el.value=l[key];el.oninput=()=>{l[key]=el.value;update()}
 }
 const colorInput=$('#mailInk');colorInput.value=l.color||'#dcecff';
 colorInput.oninput=()=>{l.color=colorInput.value;update()};
 $('#clearInk').onclick=()=>{l.color='';colorInput.value='#dcecff';update()};
 all('#eggs button').forEach((b,i)=>b.onclick=()=>{l.egg=i;if(i===3)l.enabled=true;if(i===2)work.profile.fireworks=true;openedEgg=false;update()});
 const pics=$('.mailPics');
 for(let i=-1;i<work.photos.length;i++){
  const b=document.createElement('button');b.setAttribute('aria-pressed',l.photo===i);b.setAttribute('aria-label',i<0?'不附图':'选择第 '+(i+1)+' 张记忆');
  if(i<0)b.textContent='无';else{const img=document.createElement('img');img.alt='';img.src=cutPhoto(i).toDataURL('image/jpeg',.7);b.append(img)}
  b.onclick=()=>{l.photo=i;all('.mailPics button').forEach(v=>v.setAttribute('aria-pressed',b===v));update()};pics.appendChild(b)
 }
 $('#tryMail').onclick=()=>openMail(true);$('#tryWrap').onclick=()=>presentGift(true);
 update()
}
