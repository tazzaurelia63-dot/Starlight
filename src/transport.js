// online-transfer-begin
// Set by the build, never by an incoming URL or imported card.
const vaultRoot='/v4/card';
const vaultAvailable=!!vaultRoot;
const MAX_CIPHER=975000;
function networkHint(err){
 const why={
  Timeout:'寄存服务响应超时；当前入口仍可使用免寄存分享。',Offline:'设备当前离线。',Network:'当前网络无法连接寄存域名，或跨域请求被限制。',
  Stopped:'已停止连接。',Denied:'寄存服务拒绝了当前网址的请求。',quota:'寄存名额已满，请稍后再试。',
  Temporary:'寄存服务暂时不可用。',Large:'作品超出寄存大小限制。',Response:'寄存服务返回了无法验证的内容。',
  Unsupported:'当前环境无法安全地生成短链接。',Corrupt:'回读校验未通过。',gone:'寄存记录不可用。',
  UnknownWrite:'未收到寄存回执，服务器可能已保存密文。未自动重复提交。',
  Verify:'无法回读并核对作品，已尝试撤回。',Config:'此站点没有可用的贺卡寄存服务。',Legacy:'这是旧版寄存链接，请使用发送者提供的原始网址打开。新版不会转发旧贺卡的编号或密钥。',
  Different:'请用这张贺卡原来的完整网址打开。',Remote:'公网寄存服务暂未接受这张贺卡。',Rate:'生成过于频繁，请稍候再试。',Expiry:'寄存服务未确认选定的有效期，已尝试撤回。'
 };
 return why[err?.message]||'无法验证短链接。'
}
const vaultFormat=/^#s4([a-z0-9]{4}[A-Za-z0-9_-]{22})([A-Za-z0-9_-]{43})x$/;
const secretBytes=code=>Uint8Array.from(from64(code),x=>x.charCodeAt(0));
function bytes64(bytes){
 let s='';
 for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+16384));
 return to64(btoa(s))
}
// Status and reads are safe to retry. A lost response after a non-idempotent
// upload must not create a second orphaned gift, so never replay that POST.
async function transfer(path,post,signal,report){
 const status=path==='status';
 if(!vaultAvailable)throw Error('Config');
 if(typeof navigator!=='undefined'&&navigator.onLine===false)throw Error('Offline');
 const endpoint=status?vaultRoot.slice(0,-4)+'status':vaultRoot+path;
 return requestCard(endpoint,post,signal,report,status,false)
}
async function requestCard(endpoint,post,signal,report,status=false,publicAPI=false){
 if(typeof navigator!=='undefined'&&navigator.onLine===false)throw Error('Offline');
 const limit=status?1700:post?4600:MAX_CIPHER+(publicAPI?5200:0);
 const budget=status?6500:post?18000:publicAPI?11000:7700;
 const attempt=async()=>{
  if(signal?.aborted)throw Error('Stopped');
  const ctrl=new AbortController();
  const request={method:post?'POST':'GET',credentials:'omit',referrerPolicy:'no-referrer',mode:'cors',cache:'no-store',redirect:'error',signal:ctrl.signal};
  if(post){request.body=post;request.headers={'Content-Type':'text/plain;charset=UTF-8'}}
  if(publicAPI)request.headers={...request.headers,Accept:'application/json'};
  let timer,stop;
  const wait=new Promise((_,reject)=>{
   stop=()=>{reject(Error('Stopped'));ctrl.abort()};
   signal?.addEventListener('abort',stop,{once:true});
   timer=setTimeout(()=>{reject(Error('Timeout'));ctrl.abort()},budget)
  });
  const run=async()=>{
   let response;
   try{response=await fetch(endpoint,request)}catch{throw Error('Network')}
   if(!response.ok){
    const code=response.status;
    throw Error(code===401||code===403?'Denied':code===429?'quota':code===413?'Large':
     (code===404||code===410)?status||post?'Config':'gone':code>=500||code===408?'Temporary':'Response')
   }
   if(Number(response.headers?.get('content-length'))>limit)throw Error('Response');
   let result;
   try{
    if(response.body?.getReader){
     const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
     let size=0;result='';
     for(;;){
      const {done,value}=await reader.read();if(done)break;
      if((size+=value.byteLength)>limit){reader.cancel().catch(()=>{});throw Error('Response')}
      result+=decoder.decode(value,{stream:true})
     }
     result+=decoder.decode()
    }else result=await response.text()
   }catch(e){throw Error(e.message==='Response'?'Response':'Network')}
   if(!result||result.length>limit)throw Error('Response');
   return result
  };
  try{return await Promise.race([run(),wait])}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',stop)}
 };
 try{return await attempt()}
 catch(e){
  if(signal?.aborted)throw Error('Stopped');
  if(post||!['Timeout','Network','Temporary'].includes(e.message))throw e;
  report?.('连接不稳，正在重试一次…');
  await new Promise(done=>setTimeout(done,370+Math.floor(180*Math.random())));
  return attempt()
 }
}
const cryptoReady=()=>!!(vaultAvailable&&window.isSecureContext&&window.crypto?.subtle&&window.crypto?.getRandomValues&&typeof AbortController!=='undefined'&&typeof fetch==='function');
function validJSON(raw){try{return JSON.parse(raw)}catch{throw Error('Response')}}
// same-origin implementation
async function checkService(signal,progress){
 const info=validJSON(await transfer('status',null,signal,progress));
 if(info?.format!=='starlight4'||info.lifetime!==30||!Number.isSafeInteger(info.limit)||info.limit<66||info.limit>MAX_CIPHER)throw Error('Config');
 return info.limit
}
const algorithm=iv=>({name:'AES-GCM',iv,tagLength:128,additionalData:new TextEncoder().encode('Starlight:4')});
const makeKey=raw=>crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt','decrypt']);
async function openVault(token,signal){
 if(token.startsWith('#s5'))throw Error('Different');
 const fields=vaultFormat.exec(token);
 if(!fields)throw Error('Link');
 if(!cryptoReady())throw Error('Unsupported');
 const out=await transfer('/'+fields[1],null,signal);
 if(!/^NG4[\w-]+$/.test(out))throw Error('Response');
 const data=secretBytes(out.slice(3)),key=await makeKey(secretBytes(fields[2]));
 try{
  const clear=await crypto.subtle.decrypt(algorithm(data.subarray(0,12)),key,data.subarray(12));
  return new TextDecoder().decode(clear)
 }catch{throw Error('Corrupt')}
}
const vaultReceiptKey='starlight.receipt.4';
let lastReceipt;
function receipt(){
 try{if(!lastReceipt)lastReceipt=JSON.parse(localStorage.getItem(vaultReceiptKey)||'null')}catch{}
 if(!lastReceipt||lastReceipt.root&&lastReceipt.root!==vaultRoot||!Number.isFinite(lastReceipt.expires)||lastReceipt.expires<=Date.now()||!/^[0-9a-z]{4}[\w-]{22}$/.test(lastReceipt.id)||!/^[-\w]{22}$/.test(lastReceipt.remove))return null;
 return lastReceipt
}
function rememberReceipt(item){
 lastReceipt=item;
 try{if(item)localStorage.setItem(vaultReceiptKey,JSON.stringify(item));else localStorage.removeItem(vaultReceiptKey)}catch{}
}
async function revokeItem(item){
 const result=JSON.parse(await transfer('/'+item.id+'/remove',item.remove));
 if(!result.removed)throw Error('Could not remove');
 if(item.id===lastReceipt?.id)rememberReceipt(null)
}
async function createVault(clear,progress,signal){
 if(!cryptoReady())throw Error('Unsupported');
 progress('正在检查寄存服务…');
 const maxUpload=await checkService(signal,progress);
 const keyBytes=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12));
 const key=await makeKey(keyBytes),encrypted=await crypto.subtle.encrypt(algorithm(iv),key,new TextEncoder().encode(clear));
 const envelope=new Uint8Array(encrypted.byteLength+12);
 envelope.set(iv);envelope.set(new Uint8Array(encrypted),12);
 const upload='NG4'+bytes64(envelope);
 if(upload.length>maxUpload)throw Error('Large');
 progress('正在寄存加密作品…');
 let meta;
 try{meta=validJSON(await transfer('',upload,signal))}
 catch(e){if(['Timeout','Network','Response'].includes(e.message))throw Error('UnknownWrite');throw e}
 if(!meta||typeof meta.id!=='string'||typeof meta.remove!=='string')throw Error('Response');
 const token='#s4'+meta.id+bytes64(keyBytes)+'x';
 if(!vaultFormat.test(token)||!/^[\w-]{22}$/.test(meta.remove)||!Number.isSafeInteger(meta.expires)||meta.expires<=Date.now()||meta.expires>Date.now()+31*86400000)throw Error('Response');
 progress('正在回读并核对密文…');
 try{
  const result=await openVault(token,signal);
  if(result!==clear)throw Error('Corrupt')
 }catch(err){
  try{await revokeItem(meta)}catch{rememberReceipt({id:meta.id,remove:meta.remove,expires:meta.expires,root:vaultRoot})}
  throw Error('Verify')
 }
 rememberReceipt({id:meta.id,remove:meta.remove,expires:meta.expires,root:vaultRoot});
 return {url:safeBase()+token,id:meta.id,expires:meta.expires}
}
// online-transfer-end
