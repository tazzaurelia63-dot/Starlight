// Compact, self-contained text links. LZSS over UTF-8, a 4096-byte window
// and an explicit expansion bound. This is compression, NOT encryption.
function foldText(bytes){
 const out=[],seen=new Map();
 const key=i=>bytes[i]*65536+bytes[i+1]*256+bytes[i+2];
 let i=0;
 while(i<bytes.length){
  const slot=out.length;out.push(0);
  for(let bit=0;bit<8&&i<bytes.length;bit++){
   const prev=i+2<bytes.length?seen.get(key(i)):undefined;
   let n=0;
   if(prev!==undefined&&i-prev<=4096)
    while(n<18&&i+n<bytes.length&&bytes[i+n]===bytes[prev+n])n++;
   if(n>=3){
    out[slot]|=1<<bit;
    const code=((i-prev-1)<<4)|(n-3);
    out.push(code>>8,code&255)
   }else{out.push(bytes[i]);n=1}
   for(let j=0;j<n;j++,i++)if(i+2<bytes.length)seen.set(key(i),i)
  }
 }
 return Uint8Array.from(out)
}
function unfoldText(bytes){
 if(!bytes.length||bytes.length>1340)throw Error('Length');
 const dst=new Uint8Array(14380);
 let i=0,n=0;
 while(i<bytes.length){
  const flags=bytes[i++];
  if(i===bytes.length)throw Error('Corrupt');
  for(let bit=0;bit<8;bit++){
   if(i===bytes.length){if(flags>>bit)throw Error('Corrupt');break}
   if(flags&(1<<bit)){
    if(i+1>=bytes.length)throw Error('Corrupt');
    const c=bytes[i++]*256+bytes[i++],offset=(c>>4)+1,len=(c&15)+3;
    if(offset>n||n+len>dst.length)throw Error('Corrupt');
    for(let k=0;k<len;k++){dst[n]=dst[n-offset];n++}
   }else{
    if(n>=dst.length)throw Error('Length');
    dst[n++]=bytes[i++]
   }
  }
 }
 return new TextDecoder('utf-8',{fatal:true}).decode(dst.subarray(0,n))
}
function compactNote(keep){
 const json=pack('note',keep);if(!json)return '';
 const input=new TextEncoder().encode(json);if(input.length>14380)return '';
 const body=to64(btoa(String.fromCharCode(...foldText(input))));
 const code='#z6'+check(body).padStart(7,'0')+body+'x';
 if(safeBase().length+code.length>1800)return '';
 if(expandNote(code)!==json)throw Error('Verify');
 return code
}
function expandNote(token){
 if(!/^#z6[a-z0-9]{7}[\w-]{5,1788}x$/.test(token))throw Error('Length');
 const body=token.slice(10,-1);
 if(check(body).padStart(7,'0')!==token.slice(3,10))throw Error('Corrupt');
 return unfoldText(Uint8Array.from(from64(body),c=>c.charCodeAt(0)))
}
// New format only when a compressed avatar really fits. All data stays in
// the fragment; no storage, encryption, or undisclosed image omission.
function compactAvatarCode(json,avatar){
 const input=new TextEncoder().encode(json);if(input.length>14380)return '';
 const compressed=foldText(input);if(compressed.length>1340)return '';
 const body=to64(btoa(String.fromCharCode(...compressed)));
 const room=1800-safeBase().length-12-body.length;
 if(room<160)return '';
 for(const size of [86,64,48,32,24]){
  const pic=imageToken(avatar,size,.65,room);
  if(!pic)continue;
  const payload=body+'.'+pic,token='#z7'+check(payload).padStart(7,'0')+payload+'x';
  if(token.length+safeBase().length<=1800){const decoded=expandAvatarCode(token);
   if(decoded.json===json&&decoded.avatar===pic)return token}
 }
 return ''
}
function expandAvatarCode(token){
 if(!/^#z7[a-z0-9]{7}[A-Za-z0-9_-]{5,1788}\.[jw][A-Za-z0-9_-]+x$/.test(token)||token.length>1800)throw Error('Length');
 const payload=token.slice(10,-1);
 if(check(payload).padStart(7,'0')!==token.slice(3,10))throw Error('Corrupt');
 const [body,avatar]=payload.split('.');
 return {json:unfoldText(Uint8Array.from(from64(body),c=>c.charCodeAt(0))),avatar}
}
function portableText(token,base){
 // A readable address lets recipients open their own local copy. Only the
 // code between the markers is parsed. No user-supplied URL is followed.
 if(!/^#gift4\.[A-Za-z0-9._-]+\.z$/.test(token)||token.length>3500000)throw Error('Content');
 return 'STARLIGHT / 6.1\n这是一份互动圣诞贺卡。请保留整个 TXT 文件。\n'+
  (base?base+'#open\n':'')+
  '在星光圣诞树的「场景设置」中导入文件，选择「仅查看」。\n文件内含作品图文，请只交给收件人。\n\n[STARLIGHT-CARD]\n'+token+'\n[/STARLIGHT-CARD]\n'
}
function readPortableText(src){
 if(src.length>3600000)throw Error('Size');
 const t=src.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 const start='\n[STARLIGHT-CARD]\n',end='\n[/STARLIGHT-CARD]';
 const begin=t.indexOf(start);
 if(!/^STARLIGHT \/ 6\.(?:0\.1|1)\n/.test(t)||begin<0||begin>2048||begin!==t.lastIndexOf(start))throw Error('Format');
 const payload=t.slice(begin+start.length).trimEnd();
 if(!payload.endsWith(end))throw Error('Incomplete');
 const token=payload.slice(0,-end.length);
 if(!/^#gift4\.[A-Za-z0-9._-]+\.z$/.test(token)||token.length>3500000)throw Error('Content');
 return token
}
function openDelivery(){
 if(hydrating||queuedLoads)return note('请稍等，正在读取作品');
 openSheet('收到一份贺卡','<p class="receiveText">选择对方发来的 TXT 或互动 HTML，即可在这里拆开。不上传文件，也不会替换你的草稿。</p><div id="readDelivery"></div>'+
 '<details class="linkRestore"><summary>用旧链接打开</summary><textarea rows="3" id="recover" aria-label="旧贺卡链接" placeholder="粘贴完整链接，包含井号后的内容" spellcheck="false"></textarea>'+
 '<p class="fine">新版加密链接只连接所选的公网寄存服务。旧版加密贺卡请从原始网址打开。</p><button id="readPast" class="option">读取贺卡</button></details>');
 attachImport($('#readDelivery'),false);
 $('#readPast').onclick=()=>{
  const code=normalizeCardInput($('#recover').value);
  if(!/^#(?:gift[34]\.|[sp]4|s5|z[67])/.test(code)||/^#s[45]/.test(code)&&offlineMode)return note('请粘贴完整链接，离线时请直接选择文件');
  if(!guest)persist();
  try{history.replaceState({starlight:code},'',location.pathname+location.search)}catch{}
  dismiss();receive(code)
 }
}

function createPlainFile(keep){
 const token=pack('file',keep);
 const text=portableText(token,offlineMode?'':safeBase());
 if(readPortableText(text)!==token)throw Error('Mismatch');
 const decoded=unpack(token);
 if(decoded.cards.length!==(keep?photoIds().length:0))throw Error('Photos');
 if(work.letter.enabled&&decoded.v.letter?.body!==safeLetter(work.letter).body)throw Error('Letter');
 return new File([text],'Starlight-Card.txt',{type:'text/plain'})
}
function wireFiles(holder,include){
 const btn=$('#localCopy'),receive=$('#receiveURL');
 let objectURL='',file=null,request=0;
 function clear(){
  request++;file=null;
  if(objectURL){const old=objectURL;setTimeout(()=>URL.revokeObjectURL(old),15000);objectURL=''}
  holder.replaceChildren()
 }
 function supported(f){
  try{return !!(navigator.share&&navigator.canShare?.({files:[f]}))}catch{return false}
 }
 function showFiles(){
  if(file)return;
  try{
   file=createPlainFile(include());
   objectURL=URL.createObjectURL(file);
   holder.innerHTML='<a class="save" download="Starlight-Card.txt">保存贺卡 TXT</a>'+
     (supported(file)?'<button class="option" id="shareSheet">用系统分享文件</button>':'')+
     '<p class="fine">请把 TXT 原文件发给对方。'+(offlineMode?'对方可以在「场景设置」中导入。':'把下方的收件网址一起发给对方，打开后选择这个文件。')+'</p>';
   const a=holder.querySelector('a');a.href=objectURL;
   a.textContent+=' · '+(file.size>1024000?(file.size/1048576).toFixed(1)+' MB':Math.ceil(file.size/1024)+' KB');
   const shareFile=$('#shareSheet');
   if(shareFile)shareFile.onclick=async()=>{
    try{await navigator.share({files:[file]})}catch(e){
     if(e.name!=='AbortError')note('当前浏览器无法直接发送，请保存 TXT 后作为文件发出')
    }
   };
   holder.scrollIntoView({block:'nearest'})
  }catch{
   clear();note('文件过大或图片不可用。请减少照片后重试，原稿仍保留。',4400)
  }
 }
 btn.onclick=async()=>{
  if(file){holder.scrollIntoView({block:'nearest'});return}
  const rev=++request;btn.disabled=true;
  try{await new Promise(res=>setTimeout(res,0));if(btn.isConnected&&rev===request)showFiles()}
  finally{btn.disabled=false}
 };
 if(receive)receive.onclick=()=>copyCard(safeBase()+'#open',receive,$('#readerAddress'),'收件网址已复制，请和贺卡文件一起发送');
 return clear
}
// online-transfer-begin
// Reuse only exact, hashed fragments of our build. Never serialize the DOM,
// form inputs, other scripts, browser extensions, or the rendered editor.
const ownProgram=document.currentScript;
async function localTemplate(signal){
 if(ownProgram&&window.crypto?.subtle){
  try{
   const blocks=[document.getElementById('appStyle').textContent,ownProgram.previousElementSibling.textContent,ownProgram.textContent];
   const txt=starlightRecipe().map(part=>typeof part==='string'?part:blocks[part[0]].slice(part[1],part[2])).join('');
   const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(txt));
   if('sha256-'+btoa(String.fromCharCode(...new Uint8Array(hash)))===templateHash)return txt
  }catch{}
 }
 if(signal.aborted)throw Error('Cancelled');
 const r=await fetch('offline-copy.txt',{integrity:templateHash,credentials:'omit',mode:'same-origin',referrerPolicy:'no-referrer',signal});
 if(!r.ok)throw Error('No template');
 return r.text()
}
const templateHash='OFFLINE_SHA256';
// online-transfer-end
