// Accept common message wrapping and tracking suffixes, never reconstruct bytes.
function normalizeCardInput(value){
 const raw=String(value||'').trim();
 if(raw.length>4000000)return '#invalid';
 let clean=raw.replace(/[\s\u200b\u2060\ufeff]/g,'');
 if(/%[0-9a-f]{2}/i.test(clean))try{clean=decodeURIComponent(clean)}catch{}
 const found=clean.match(/#(?:gift[34]\.|[ps]4|s5|z[67])/);
 if(!found)return raw;
 clean=clean.slice(found.index);
 const last=clean.startsWith('#gift')?'.z':'x';
 const suffix=clean.slice(1).search(/[?#&]/);
 if(suffix>=0)clean=clean.slice(0,suffix+1);
 if(!clean.endsWith(last))clean=clean.replace(/[，。；！？、》」』】）”’\])!.,;:]+$/u,'');
 return clean
}
const fileThumbs=new WeakMap(),digits=Array.from({length:256},(_,i)=>String.fromCharCode(i));
const clipSetting=(v,lo,hi,fallback)=>typeof v==='number'&&Number.isFinite(v)?clamp(Math.round(v),lo,hi):fallback;
// Asset order is the source of truth. v1 maps each metadata record to one
// photo. Only local drafts keep off-crop pixels and the individual switches.
function safeMemo(m){
 const txt=(s,n)=>typeof s==='string'?cleanText(s.slice(0,n*2),n):'';
 const date=txt(m?.date,10);
 return {title:txt(m?.title,24),date:/^\d{4}-\d\d-\d\d$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().startsWith(date)?date:'',
  note:txt(m?.note,80),on:m?.on!==false,x:clipSetting(m?.x,-100,100,0),y:clipSetting(m?.y,-100,100,0),z:clipSetting(m?.z,100,400,100),full:m?.full===true}
}
function photoIds(local=false){
 const list=[];
 if(local||work.showAlbum!==false)for(let i=0;i<work.photos.length;i++)if(local||work.album[i]?.on!==false)list.push(i);
 return list
}
function photoVisible(i){return !!work.photos[i]&&work.showAlbum!==false&&work.album[i]?.on!==false}
function paintWindow(c,img,m,w){
 c.imageSmoothingQuality='high';
 if(m.full){
  const r=w/max(img.width,img.height);
  c.fillStyle='#152137';c.fillRect(0,0,w,w);c.drawImage(img,(w-r*img.width)*.5,(w-r*img.height)*.5,r*img.width,r*img.height)
 }else{
  const side=min(img.width,img.height)*100/m.z;
  c.drawImage(img,(img.width-side)*(.5+m.x/200),(img.height-side)*(.5+m.y/200),side,side,0,0,w,w)
 }
}
const cutCache=new WeakMap();
function cutPhoto(i){
 const img=work.photos[i],m=safeMemo(work.album[i]);
 if(!img||m.full||img.width===img.height&&m.z===100)return img;
 const key=[m.x,m.y,m.z].join(),old=cutCache.get(img);
 if(old?.key===key)return old.canvas;
 if(old){old.canvas.width=old.canvas.height=1;fileThumbs.delete(old.canvas)}
 const w=min(956,Math.ceil(min(img.width,img.height)*100/m.z)),canvas=scratch(w,w);
 paintWindow(canvas.getContext('2d'),img,m,w);
 cutCache.set(img,{key,canvas});return canvas
}
function safeLetter(data){
 const l=newLetter();if(!data||typeof data!=='object')return l;
 for(const key of ['enabled','ritual','animate'])if(typeof data[key]==='boolean')l[key]=data[key];
 const pick=(s,n)=>typeof s==='string'?cleanText(s,n):'';
 l.subject=pick(data.subject,52);l.signature=pick(data.signature,28);
 l.body=typeof data.body==='string'?Array.from(data.body.slice(0,3200).replace(/\r\n?/g,'\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'')).slice(0,1500).join(''):'';
 l.secret=pick(data.secret,90);l.photo=Number.isInteger(data.photo)&&data.photo>=0&&data.photo<12?data.photo:-1;l.egg=clipSetting(data.egg,0,3,0);
 if(typeof data.date==='string'&&/^\d{4}-\d\d-\d\d$/.test(data.date))l.date=data.date;
 if(typeof data.color==='string'&&/^#[\da-f]{6}$/i.test(data.color))l.color=data.color;
 return l
}
function safeProfile(v){
 const d=initial();
 if(!v||typeof v!=='object')return d;
 for(const key of Object.keys(d)){
  const value=v[key];
  if(typeof d[key]==='boolean')d[key]=typeof value==='boolean'?value:d[key];
  else if(key==='ink'||key==='tintSky')d[key]=typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value:'';
  else if(key==='titleContent')d.titleContent=typeof value==='string'?cleanText(value,36)||d.titleContent:d.titleContent;
  else if(key==='nick')d.nick=typeof value==='string'?cleanText(value,16):d.nick;
  else{
   const special={track:[0,1],figure:[0,6],breadth:[72,128],stature:[70,108],grain:[60,146],bands:[0,3],weave:[0,2],stream:[0,190],beacon:[0,2],windSky:[0,185],force:[0,150],density:[40,100],luma:[35,145],shine:[0,140],ribbon:[0,140],speed:[0,180]};
   if(special[key]){d[key]=clipSetting(value,...special[key],d[key]);continue}
   const z=key.endsWith('Z'),pan=/[XY]$/.test(key);
   d[key]=clipSetting(value,z?100:pan?-100:0,z?400:key==='bg'?5:100,d[key])
  }
 }
 return d
}
function to64(s){return s.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function from64(s){return atob(s.replace(/-/g,'+').replace(/_/g,'/'))}
function encodeString(s){
 const bytes=new TextEncoder().encode(s);
 let out='';for(const b of bytes)out+=digits[b];return to64(btoa(out))
}
function decodeString(s){return new TextDecoder().decode(Uint8Array.from(from64(s),v=>v.charCodeAt(0)))}
function check(s){
 let h=0x811c9dc5;
 for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
 return (h>>>0).toString(36)
}
function imageToken(img,limit,q,base=0,draft=false){
 if(!img)return '';
 const key=(draft?'draft-':'')+limit+'-'+q+'-'+base;
 let cache=fileThumbs.get(img);
 if(!cache){cache={};fileThumbs.set(img,cache)}
 if(cache[key])return cache[key];
 // Bound the per-source cache when photo counts and message lengths change.
 const used=Object.keys(cache);if(used.length>=4)delete cache[used[0]];
 let fit=min(1,limit/max(img.width,img.height)),str;
 for(let round=0;round<6;round++){
  const c=scratch(img.width*fit,img.height*fit),a=c.getContext('2d');
  a.imageSmoothingQuality='high';a.drawImage(img,0,0,c.width,c.height);
  str=c.toDataURL('image/webp',max(.36,q-.08*round));
  if(!str.startsWith('data:image/webp;'))str=c.toDataURL('image/jpeg',max(.25,q-.09*round));
  c.width=c.height=1;
  if(!base||str.length<base)break;
  fit*=max(.40,min(.83,Math.sqrt(base/str.length)*.93))
 }
 if(!/^data:image\/(webp|jpeg);base64,/.test(str))throw Error('image');
 return cache[key]=(str[11]==='w'?'w':'j')+to64(str.split(',')[1])
}
function photoBounds(bytes,webp){
 const u16=(i)=>bytes[i]*256+bytes[i+1],le=(i)=>bytes[i]+256*bytes[i+1]+65536*bytes[i+2];
 if(webp){
  if(bytes.length<30||String.fromCharCode(...bytes.slice(8,15))!=='WEBPVP8')return [];
  if(bytes[15]===88)return [le(24)+1,le(27)+1];
  if(bytes[15]===76){const a=le(21)+bytes[24]*16777216;return [(a&16383)+1,((a>>>14)&16383)+1]}
  if(bytes[15]===32)return [le(26)&16383,(bytes[28]+bytes[29]*256)&16383];
 }else if(u16(0)===65496){
  let i=2;while(i<bytes.length-9&&bytes[i]===255){
   const type=bytes[i+1],len=u16(i+2);
   if(type>=192&&type<=195)return [u16(i+7),u16(i+5)];
   if(len<2)break;i+=len+2
  }
 }
 return []
}
async function unroll(s){
 if(!s)return null;
 if(s.length>1550000||!/^[jw][A-Za-z0-9_-]+$/.test(s))throw Error('Unsupported image');
 const binary=from64(s.slice(1)),data=new Uint8Array(binary.length),webp=s[0]==='w';
 for(let j=0;j<data.length;j++)data[j]=binary.charCodeAt(j);
 const [w,h]=photoBounds(data,webp);
 if(!w||!h||max(w,h)>2060||w*h>3900000)throw Error('Invalid size');
 const type=webp?'image/webp':'image/jpeg';
 return photoFrom(new Blob([data],{type}),1960,'data:'+type+';base64,'+btoa(binary))
}

// Immutable serialization snapshots. A draft keeps the source crop, a sent card
// only contains pixels visible inside the avatar and the selected background.
function pack(kind='file',include=true){
 const local=kind==='local',compressedAvatar=kind==='avatar-note',compact=kind==='mini'||compressedAvatar,remote=kind==='cloud',g={...work.profile};
 const v={v:4,fx:6,g,t:work.theme,m:work.mode,name:work.who,text:work.wish,p:0};
 if(local)v.q=work.quality;
 const view=snapshotView();if(Object.keys(view).length)v.f=view;
 let avatar=work.media.avatar,back=work.media.back;
 if(!local){
  if(!g.show){avatar=null;g.nick=''}
  if(!g.wishOn){v.name='';v.text=''}
  if(!g.titleOn)g.titleContent='';
  if(g.bg!==5)back=null;
  if(avatar){
   const diameter=compact?86:remote?210:300,c=scratch(diameter,diameter),b=c.getContext('2d');
   b.fillStyle='#101923';b.fillRect(0,0,diameter,diameter);
   drawAvatar(b,diameter/2,diameter/2,diameter,false);
   avatar=c;g.avatarX=g.avatarY=0;g.avatarZ=100
  }
  const defaults=initial();
  for(const k of Object.keys(g))if(g[k]===defaults[k])delete g[k]
 }
 const ids=include?photoIds(local):[];
 v.p=ids.length;
 if(ids.length){
  v.album={v:1,show:local?work.showAlbum:true,hang:work.hang!==false,items:ids.map(i=>{
   const m=safeMemo(work.album[i]);
   return local?m:{title:m.title,date:m.date,note:m.note,full:m.full}
  })}
 }
 if(!local&&v.f){
  const at=ids.indexOf(view.i||0);
  if(at>0)view.i=at;else delete view.i;
  if(!Object.keys(view).length)delete v.f
 }
 const l=safeLetter(work.letter);
 if(!local){
  if(!l.enabled){for(const k of ['subject','body','signature','date','color'])l[k]='';l.photo=-1;if(l.egg===3)l.egg=0}
  if(l.egg!==1)l.secret='';
  l.photo=ids.indexOf(l.photo)
 }
 if(local||l.enabled||l.ritual||l.egg)v.letter=l;
 if(kind==='note')return back||avatar||ids.length?'':JSON.stringify(v);
 if(compact){
  if(back||ids.length)return '';
  if(compressedAvatar)return avatar?compactAvatarCode(JSON.stringify(v),avatar):'';
  // Use URL-safe characters only. No trailing delimiters that a messenger strips.
  const a=encodeString(JSON.stringify(v)),limit=1780-safeBase().length-a.length-16;
  if(limit<(avatar?790:0))return '';
  const img=avatar?imageToken(avatar,86,.61,Math.min(limit,1390)):'';
  const body=a.length.toString(36).padStart(3,'0')+a+img;
  const out='#p4'+check(body).padStart(7,'0')+body+'x';
  return safeBase().length+out.length<=1800?out:''
 }
 const seg=[encodeString(JSON.stringify(v)),
  imageToken(avatar,remote?210:580,remote?.82:.88,remote?20000:190000),
  imageToken(back,remote?1360:1680,remote?.8:.86,remote?260000:900000)];
 // Reserve headroom for cipher framing, URL-safe base64, and storage quotas.
 const perPhoto=min(remote?105000:275000,2000*Math.floor(((remote?700000:local?2350000:3210000)-seg.join('.').length)/(2000*max(1,ids.length))));
 const edge=min(remote?744:940,Math.floor(Math.sqrt(6090000/max(1,ids.length))));
 for(const i of ids){
  const source=local?work.photos[i]:cutPhoto(i);
  seg.push(imageToken(source,edge,remote?.78:.86,perPhoto,local))
 }
 if(seg.join('.').length>(remote?723000:local?2450000:3410000))throw Error('Large');
 const body=seg.join('.')+'.z';
 return '#gift4.'+check(body)+'.'+body
}
function unpack(token){
 if(typeof token!=='string'||token.length>3500000)throw Error('Size');
 let raw,a,b,cards;
 if(token.startsWith('#z7')){
  const note=expandAvatarCode(token);raw=encodeString(note.json);a=note.avatar;b='';cards=[]
 }else if(token.startsWith('#z6')){
  raw=encodeString(expandNote(token));a=b='';cards=[]
 }else if(token.startsWith('#p4')){
  const body=token.slice(10,-1);
  if(!token.endsWith('x')||token.slice(3,10)!==check(body).padStart(7,'0'))throw Error('Corrupt');
  const len=parseInt(body.slice(0,3),36);
  if(!Number.isInteger(len)||len<5||len>6000)throw Error('Length');
  raw=body.slice(3,3+len);a=body.slice(3+len);b='';cards=[]
 }else{
  if(!/^#gift[34]\./.test(token))throw Error('Unknown');
  const at=token.indexOf('.',7);
  if(at<8||at>16||!token.endsWith('.z')||token.slice(7,at)!==check(token.slice(at+1)))throw Error('Corrupt');
  [raw,a,b,...cards]=token.slice(at+1,-2).split('.')
 }
 if(!raw||raw.length>32000||typeof b!=='string'||cards.length>12)throw Error('Content');
 const v=JSON.parse(decodeString(raw));
 if((v?.v!==3&&v?.v!==4)||v.p!==cards.length||cards.some(x=>!x))throw Error('Version');
 if(v.album!==undefined&&(v.album?.v!==1||!Array.isArray(v.album.items)||v.album.items.length!==cards.length))throw Error('Album');
 const options=safeProfile(v.g);
 if(!v.fx||v.fx<6){
  if(v.g?.reflect===undefined)options.reflect=false;
  options.breadth=100;options.windSky=100;options.stream=100;options.shower=false
 }
 if(v.fx!==undefined&&(!Number.isInteger(v.fx)||v.fx>6||v.fx<0))throw Error('Version');
 if(options.bg===5&&!b)throw Error('Missing image');
 return {options,a,b,cards,v}
}
function refreshFace(){
 document.body.dataset.theme=String(work.theme);eng.theme(work.theme);
 const label=guest?'我也要做':'编辑作品';
 $('#gift span').textContent=label;$('#gift').setAttribute('aria-label',label);
 $('#share span').textContent=guest?'分享贺卡':'生成贺卡';$('#share').setAttribute('aria-label',$('#share span').textContent)
}
function adopt(data,assets){
 const v=data.v,oldSong=work.profile.track;
 releaseAlbum();
 Object.assign(work,{
  profile:data.options,letter:safeLetter(v.letter),who:cleanText(typeof v.name==='string'?v.name:'',16),
  wish:cleanText(typeof v.text==='string'?v.text:'',48)||defaultWish,theme:clipSetting(v.t,0,4,1),
  mode:clipSetting(v.m,0,2,0),quality:guest?0:clipSetting(v.q,0,5,0),
  album:assets.slice(2).map((_,i)=>safeMemo(v.album?v.album.items[i]:{full:true})),
  showAlbum:v.album?.show!==false,hang:v.album?v.album.hang!==false:assets.length<=2,
  media:{avatar:assets[0]||null,back:assets[1]||null},photos:assets.slice(2)
 });
 if(!work.photos[work.letter.photo])work.letter.photo=-1;
 if(typeof clearTrack==='function')clearTrack(false);
 if(oldSong!==work.profile.track)selectSong();
 viewSeed=v.f&&typeof v.f==='object'?v.f:null;
 photoPos=photoIndex=0;
 state.M=+(work.mode===2);state.S=+(work.mode===1);
 state.snow=work.profile.snow?work.profile.flakes/100:0;
 state.opening=0;intro=work.profile.arrival&&work.profile.motion&&work.mode===0&&!stopMotion?0:1;
 state.birth=8*intro;
 refreshFace()
}
function redrawLoaded(){
 resetRitual();refreshLetter();wake(800);
 celestial.reset();lastInk=-1;
 syncViewFlags();changeMode(work.mode);applyView();updateNav();photoPos=max(0,photoIds().indexOf(photoIndex));layout();preset();greeting();skyRedraw=true
}
async function loadPayload(token,importing=false,ownDraft=false,onProgress){
 const data=unpack(token);
 const pics=[data.a,data.b,...data.cards];
 const images=[],begin=Date.now(),count=pics.filter(Boolean).length;
 let total=0,number=0;
 for(const [index,part] of pics.entries()){
  if(!part){images.push(null);continue}
  if(importing&&part.length>(index===0?300000:index===1?1100000:400000))throw Error('Image too large');
  if(Date.now()-begin>14500)throw Error('Image deadline');
  if(onProgress)onProgress(++number,count);
  const image=await unroll(part);
  total+=image.width*image.height;
  if(total>10000000)throw Error('Image budget');
  images.push(image)
 }
 // Reuse the identical encoded source after a reload. Avoid cumulative lossy re-encoding.
 if(ownDraft&&!importing)for(const [i,img] of images.entries())if(img&&i<2){
  const spec=i===0?'580-0.88-190000':'1680-0.86-900000';
  fileThumbs.set(img,{[spec]:pics[i]})
 }
 // Preserve a locally generated draft's JPEG/WebP stream over repeated
 // refreshes. Exports always use a separate cache key and a fresh raster.
 if(ownDraft&&data.v.album&&data.cards.length){
  const n=data.cards.length,edge=min(940,Math.floor(Math.sqrt(6090000/n)));
  const prefix=token.slice(token.indexOf('.',7)+1).split('.',3).join('.');
  const per=min(275000,2000*Math.floor((2350000-prefix.length)/(2000*n)));
  for(let i=0;i<n;i++)if(data.cards[i].length<=per)fileThumbs.set(images[i+2],{['draft-'+edge+'-0.86-'+per]:data.cards[i]})
 }
 return {data,images}
}
function loadMessage(text){
 const tag=$('#loading');
 document.body.classList.toggle('opening-card',!!text);
 for(const item of all('.chrome'))item.inert=!!text;
 tag.hidden=!text;tag.textContent=text||'';
 tag.classList.toggle('reading',!!text);
 if(text)tag.style.display='grid';else tag.style.removeProperty('display')
}
function missingGift(failure,token){
 const cloud=/^#s[45]/.test(token),gone=failure.message==='gone';
 const hint=['Legacy','Different'].includes(failure.message)&&typeof networkHint==='function'?networkHint(failure):/^Image (deadline|decode)/.test(failure.message)?'图片解码超时或格式不受支持。请用更新的系统浏览器打开原文件，或在另一台设备上导入。':failure.message==='Unsupported'?'当前浏览器缺少安全解密功能。请在系统浏览器打开，或使用互动文件。':gone?'这张贺卡已撤回或过期。请让发送者重新生成。':cloud&&!['Link','Corrupt'].includes(failure.message)?
 (typeof networkHint==='function'?networkHint(failure):'无法连接寄存服务。')+'请让发送者改发 HTML 或 TXT，在下方打开。':
 '链接中的内容缺失或发生了变化。请让对方用作品里的分享按钮重新复制，或发送互动文件。';
 openSheet('未能打开这张贺卡','<p>'+hint+'</p>'+(cloud&&!gone&&!['Legacy','Different'].includes(failure.message)?'<button class="primary" id="again">重新读取</button>':'')+
  '<button class="option" id="pasteCard">粘贴完整链接</button><textarea id="recover" hidden placeholder="将完整网址粘贴到这里"></textarea><button hidden class="primary" id="decode">打开贺卡</button>'+
  '<button class="option" id="homeCard">返回我的作品</button>');
 attachImport(body,false);
 if($('#again'))$('#again').onclick=()=>{dismiss();receive(token)};
 $('#homeCard').onclick=()=>{dismiss();beginOwnWork(false)};
 $('#pasteCard').onclick=()=>{$('#recover').hidden=$('#decode').hidden=false;$('#recover').focus()};
 $('#decode').onclick=()=>{
  const card=normalizeCardInput($('#recover').value);
  if(!/^#(gift[34]\.|[sp]4|s5|z[67])/.test(card))return note('没有识别到贺卡信息');
  try{history.replaceState({starlight:card},'',location.pathname)}catch{}
  dismiss();receive(card)
 }
}
async function receive(token,own=false){
 const run=++revision;clearTimeout(saving);saving=null;
 guest=!own;hydrating=true;incoming='';
 if(own)loadMessage('正在恢复本机作品…');
 else loadMessage(/^#s[45]/.test(token)?'正在读取加密贺卡…':'正在展开贺卡…');
 try{
  let resolved=token;
  if(/^#s[45]/.test(token)){
   if(offlineMode||typeof AbortController!=='function'||typeof openVault!=='function')throw Error('Unsupported');
   const read=new AbortController();
   let useFile=false;
   const prompt=setTimeout(()=>{
    if(revision!==run||!hydrating)return;
    const choice=document.createElement('button');
    choice.id='skipNetwork';choice.textContent='改用贺卡文件';
    choice.onclick=()=>{useFile=true;read.abort()};
    $('#loading').append(choice)
   },2200);
   try{resolved=await openVault(token,read.signal)}
   catch(err){if(!useFile)throw err}
   finally{clearTimeout(prompt);$('#skipNetwork')?.remove()}
   if(useFile){
    if(revision===run){
     hydrating=false;loadMessage('');
     try{history.replaceState({starlight:'#open'},'',location.pathname)}catch{}
     openDelivery()
    }
    return
   }
  }
  const {data,images}=await loadPayload(resolved,false,own,(i,n)=>{
   if(revision!==run)throw Error('Stopped');
   loadMessage('正在读取图片 '+i+' / '+n)
  });
  if(revision!==run)return;
  if(!own)incoming=token;else protectedDraft=false;
  adopt(data,images);redrawLoaded();if(guest&&work.letter.ritual)presentGift();
 }catch(e){
  if(revision!==run)return;
  if(own){protectedDraft=true;note('原草稿无法读取，已暂停自动覆盖。请重新打开或导出当前作品。',5600)}
  else missingGift(e,token)
 }finally{
  if(run===revision){hydrating=false;loadMessage('')}
 }
}
// A fixed, non-personal gift for checking delivery on another device.
function winterDemo(){
 const v={v:4,fx:6,g:{nick:'星光旅人'},t:1,m:0,name:'',text:'愿你在最长的夜里，也能等到一场雪',p:0,
  letter:{enabled:true,ritual:true,animate:true,subject:'第一场雪',body:'愿星光穿过冬夜，落在你的窗前。\n\n愿你岁岁欢喜，年年有光。',signature:'来自冬夜的祝福',egg:2,photo:-1}};
 const body=encodeString(JSON.stringify(v))+'...z';
 return '#gift4.'+check(body)+'.'+body
}
function startCard(){
 if(/^#winter(?:$|[?&#])/.test(originalHash)){
  receive(winterDemo());return
 }
 if(/^#open(?:$|[?&#])/.test(originalHash)){
  guest=true;requestAnimationFrame(openDelivery);return
 }
 const token=originalHash||readDraft();
 if(!token)return;
 if(originalHash&&!/^#(?:gift[34]\.|[ps]4|s5|z[67])/.test(token)){
  const q=new URLSearchParams(token.slice(1));
  if(['m','t','to','wish'].some(k=>q.has(k))){
   guest=true;adopt({options:initial(),v:{t:parseInt(q.get('t')),m:parseInt(q.get('m')),name:q.get('to'),text:q.get('wish')}},[]);return
  }
 }
 receive(token,!originalHash)
}
function resetGift(keepDraft=false){
 clearTrack(false);resetRitual();
 finishEntry();celestial.reset();revision++;previousCard=null;incoming='';guest=hydrating=false;clearTimeout(saving);saving=null;
 paused=false;photoIndex=photoPos=0;releaseAlbum();Object.assign(work,freshWork());
 if(playing)music();selectSong();
 if(!keepDraft)clearSaved();
 try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 refreshFace();syncViewFlags();reset();changeMode(0);layout();preset();clearTimeout(saving);saving=null;
 refreshLetter();if(!keepDraft)persistSoon()
}
async function beginOwnWork(edit=true){
 if(!overlay.hidden)dismiss();
 const draft=readDraft();resetGift(true);
 if(draft)await receive(draft,true);
 if(edit)editGift(0)
}

