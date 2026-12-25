// An exported card is treated strictly as text, never as a document or script.
function readEmbeddedCard(source){
 if(typeof source!=='string'||source.length>4800000)throw Error('File size');
 const marker=/\bconst\s+fileGift\s*=\s*['"](#gift[34]\.[A-Za-z0-9_.-]+)['"]\s*;/g;
 const hit=marker.exec(source);
 if(!hit||marker.exec(source)||hit[1].length>3500000)throw Error('No gift');
 return hit[1]
}
function attachImport(panel,editable){
 panel.insertAdjacentHTML('beforeend',
  '<button class="option" id="importGift">'+icon('gift')+(editable?'导入互动贺卡':'选择贺卡文件')+'</button>'+
  '<input id="importFile" type="file" accept=".txt,.html,.htm,text/plain,text/html" hidden>'+
  '<p class="fine">可选 TXT 或 HTML，只读取作品数据，不执行文件里的脚本。</p>'+
  '<p class="hint" id="importNote" role="status" hidden></p>');
 const pick=$('#importFile'),button=$('#importGift'),hint=$('#importNote');
 button.onclick=()=>pick.click();
 pick.onchange=async()=>{
  const file=pick.files?.[0];if(!file||queuedLoads)return;
  const previous=button.innerHTML,valid=()=>button.isConnected&&!overlay.hidden;
  button.disabled=true;queuedLoads++;hint.hidden=true;button.textContent='正在核对文件…';
  let imported;
  try{
   if(file.size>4800000||file.size<128)throw Error('File size');
   const source=await new Promise((resolve,reject)=>{
    const reader=new FileReader(),timer=setTimeout(()=>{reader.abort();fail()},12000);
    function fail(){clearTimeout(timer);reject(Error('Cannot read'))}
    reader.onerror=reader.onabort=fail;
    reader.onload=()=>{clearTimeout(timer);resolve(reader.result)};
    try{reader.readAsText(file)}catch{fail()}
   });
   if(!valid())return;
   const token=/^\uFEFF?STARLIGHT \//.test(source)?readPortableText(source):readEmbeddedCard(source);
   const {data,images}=await loadPayload(token,true);
   if(!valid())return;
   imported={data,images,token}
  }catch{
   if(valid()){
    hint.hidden=false;hint.textContent='未找到完整贺卡。请选择原始 TXT 或互动 HTML 文件，聊天截图无法还原作品。';
    hint.scrollIntoView({block:'nearest'})
   }
  }finally{queuedLoads--;pick.value='';button.disabled=false;button.innerHTML=previous}
  if(!imported||!valid())return;
  const {data,images,token}=imported;
  if(!guest&&volatile){note('请先导出当前作品，避免覆盖未保存的内容',4200);return}
  const exit=()=>{
   if(playing){playing=false;clearInterval(musicTimer);audio?.suspend().catch(()=>{});soundUI()}
   dismiss();clearTimeout(saving);saving=null;revision++;speed=0;tilt=.02;scaleTo=1;
   previousCard=null;paused=false;hydrating=false;
   try{history.replaceState(null,'',location.pathname+location.search)}catch{}
  };
  const display=asDraft=>{
   exit();
   const quality=work.quality;
   guest=!asDraft;incoming=asDraft?'':token;
   adopt(data,images);
   if(asDraft)work.quality=quality;
   redrawLoaded();
   if(!asDraft&&work.letter.ritual)presentGift();
   if(asDraft){protectedDraft=false;persist();editGift(0);if(!volatile)note('已导入本机草稿，可继续编辑')}
   else note('正在欣赏文件中的贺卡，本机草稿未更改',3300)
  };
  if(!editable){if(!guest)persist();display(false);return}
  const blank=!readDraft()&&!volatile&&!saving&&JSON.stringify(work)===JSON.stringify(freshWork());
  openSheet('导入互动贺卡',
   '<p id="importSummary"></p><p class="fine">仅查看会保留当前草稿。替换后可继续编辑，当前草稿会被覆盖。图片使用导出时的裁剪和清晰度。</p>'+
   '<button class="primary" id="lookOnly">仅查看</button>'+
   '<button class="option" id="useDraft">替换草稿并编辑</button>'+
   '<button class="textBtn" id="leaveDraft">取消</button>');
  const label=data.options.titleOn?data.options.titleContent:'星光圣诞树';
  $('#importSummary').textContent=label+' · '+data.cards.length+' 张记忆照片'+(data.a?' · 含头像':'')+(data.b?' · 含自选背景':'');
  $('#lookOnly').onclick=()=>display(false);
  $('#leaveDraft').onclick=()=>{dismiss();editGift(4)};
  if(blank){
   $('#useDraft').textContent='导入并编辑';
   $('#importSummary').nextElementSibling.textContent='这是新草稿。可仅查看，或导入图片和设置后继续编辑。图片保留导出时的裁剪和清晰度。';
  }
  $('#useDraft').onclick=()=>{
   if(blank&&readDraft()===pack('local')){display(true);return}
   const button=$('#useDraft');button.textContent='确认替换本机草稿';
   button.onclick=()=>display(true)
  }
 }
}
