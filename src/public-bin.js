// PrivateBin v2 interoperability. Trusted routes are compiled into this page.
// Never accept a server URL from the card, a receipt, local settings or a redirect.
// Only one destination is contacted per share. Changing it needs another click.
const cardHosts=Object.freeze({
 c:Object.freeze({origin:'https://privatebin.cc',expiry:'30day',days:30}),
 p:Object.freeze({origin:'https://paste.plus',expiry:'1week',days:7})
});
const binToken=/^#s5([cp])([0-9a-f]{16})([A-Za-z0-9_-]{43})x$/;
const binID=id=>typeof id==='string'&&/^[0-9a-f]{16}$/.test(id);
const binProof=proof=>typeof proof==='string'&&/^[0-9a-f]{64}$/.test(proof);
const publicReceiptKey='starlight.receipt.5';
let lastReceipt;
function receipt(){
 try{if(!lastReceipt)lastReceipt=JSON.parse(localStorage.getItem(publicReceiptKey)||'null')}catch{}
 const r=lastReceipt;
 if(!r||!['c','p'].includes(r.site)||r.root!==cardHosts[r.site].origin||!binID(r.id)||!binProof(r.remove)||!Number.isSafeInteger(r.expires)||r.expires<=Date.now())return null;
 return r
}
function rememberReceipt(item){
 lastReceipt=item;
 try{if(item)localStorage.setItem(publicReceiptKey,JSON.stringify(item));else localStorage.removeItem(publicReceiptKey)}catch{}
}
async function publicRequest(site,id,body,signal,progress){
 if(!['c','p'].includes(site)||id!==''&&!binID(id))throw Error('Link');
 // JSON content negotiation with a simple HTTPS request, including on mobile.
 const url=cardHosts[site].origin+'/'+(id?'?'+id:'');
 const raw=await requestCard(url,body,signal,progress,false,true);
 const result=validJSON(raw);
 if(result?.status===1){
  const reason=String(result.message||'');
  if(/limit(ed)? to|too (?:large|big)|maximum size/i.test(reason))throw Error('Large');
  if(/wait|traffic|too many|rate limit|seconds/i.test(reason))throw Error('Rate');
  if(/deleted|does not exist|expired|not found/i.test(reason)&&!(/wrong|invalid/i.test(reason)))throw Error('gone');
  throw Error('Remote')
 }
 if(result?.status!==0||!binID(result.id)||id&&id!==result.id)throw Error('Response');
 return result
}
async function revokeItem(item){
 if(!item||!['c','p'].includes(item.site)||item.root!==cardHosts[item.site].origin||!binID(item.id)||!binProof(item.remove))throw Error('Response');
 const ack=await publicRequest(item.site,'',JSON.stringify({pasteid:item.id,deletetoken:item.remove}));
 if(ack.id!==item.id)throw Error('Response');
 if(lastReceipt?.id===item.id&&lastReceipt.site===item.site)rememberReceipt(null)
}
const randomBytes=n=>crypto.getRandomValues(new Uint8Array(n));
const bin64=bytes=>btoa(String.fromCharCode(...bytes));
const binAad=(iv,salt)=>[[bin64(iv),bin64(salt),100000,256,128,'aes','gcm','none'],'plaintext',0,0];
const binAlgorithm=(iv,adata)=>({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(JSON.stringify(adata)),tagLength:128});
async function binKey(raw,salt){
 const base=await crypto.subtle.importKey('raw',raw,'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:100000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function readBin(token,signal,progress,verify=false){
 if(token.startsWith('#s4'))throw Error('Legacy');
 const fields=binToken.exec(token);
 if(!fields||fields[0]!==token)throw Error('Link');
 if(!cryptoReady())throw Error('Unsupported');
 const [,site,id,secret]=fields,raw=secretBytes(secret);
 if(raw.length!==32||bytes64(raw)!==secret)throw Error('Link');
 const data=await publicRequest(site,id,null,signal,progress);
 const ttl=data.meta?.time_to_live,expected=cardHosts[site].days*86400;
 if(!Number.isSafeInteger(ttl)||ttl<1||ttl>expected+5||verify&&ttl<expected-300)throw Error(verify?'Expiry':'Response');
 const adata=data.adata,params=adata?.[0],ct=data.ct;
 if(data.v!==2||!Array.isArray(params)||!/^[A-Za-z0-9+/]{22}==$/.test(params[0])||
    !/^[A-Za-z0-9+/]{11}=$/.test(params[1])||typeof ct!=='string'||ct.length>MAX_CIPHER||
    ct.length<32||ct.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(ct))throw Error('Response');
 const iv=secretBytes(params[0]),salt=secretBytes(params[1]);
 if(JSON.stringify(adata)!==JSON.stringify(binAad(iv,salt)))throw Error('Response');
 try{
  const key=await binKey(raw,salt);
  const plain=await crypto.subtle.decrypt(binAlgorithm(iv,adata),key,secretBytes(ct));
  const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(plain)).paste;
  if(typeof value!=='string'||!/^#gift4\.[A-Za-z0-9_.-]+\.z$/.test(value)||value.length>723040)throw Error('Corrupt');
  return {value,ttl}
 }catch{throw Error('Corrupt')}
}
async function openVault(token,signal){return (await readBin(token,signal)).value}
async function createVault(clear,progress,signal,site='c'){
 if(!cryptoReady()||!['c','p'].includes(site))throw Error('Unsupported');
 if(signal?.aborted)throw Error('Stopped');
 if(typeof navigator!=='undefined'&&navigator.onLine===false)throw Error('Offline');
 if(typeof clear!=='string'||clear.length>723040||!/^#gift4\.[A-Za-z0-9_.-]+\.z$/.test(clear))throw Error('Response');
 const host=cardHosts[site];
 progress('正在本机加密…');
 const keyBytes=randomBytes(32),iv=randomBytes(16),salt=randomBytes(8),adata=binAad(iv,salt);
 const key=await binKey(keyBytes,salt);
 const sealed=await crypto.subtle.encrypt(binAlgorithm(iv,adata),key,new TextEncoder().encode(JSON.stringify({paste:clear})));
 const ct=bytes64(new Uint8Array(sealed)).replace(/-/g,'+').replace(/_/g,'/').padEnd(4*Math.ceil(sealed.byteLength/3),'=');
 const body=JSON.stringify({v:2,adata,ct,meta:{expire:host.expiry}});
 if(body.length>MAX_CIPHER)throw Error('Large');
 if(signal?.aborted)throw Error('Stopped');
 progress('正在寄存密文…');
 let reply;
 // After submission wait for a receipt even if the sheet closes, then revoke
 // the cancelled share. Never repeat a write whose result is uncertain.
 try{reply=await publicRequest(site,'',body)}
 catch(e){if(['Timeout','Network','Response'].includes(e.message))throw Error('UnknownWrite');throw e}
 if(!binProof(reply.deletetoken))throw Error('UnknownWrite');
 const id=reply.id,token='#s5'+site+id+bytes64(keyBytes)+'x';
 const rec={id,site,remove:reply.deletetoken,root:host.origin,expires:Date.now()+host.days*86400000};
 try{
  if(signal?.aborted)throw Error('Stopped');
  progress('正在回读验证…');
  const read=await readBin(token,signal,progress,true);
  if(read.value!==clear||signal?.aborted)throw Error('Corrupt');
  rec.expires=Date.now()+read.ttl*1000
 }catch(e){
  try{await revokeItem(rec)}catch(err){if(err.message!=='gone')rememberReceipt(rec)}
  throw Error(e.message==='Expiry'?'Expiry':'Verify')
 }
 rememberReceipt(rec);
 return {url:safeBase()+token,id,expires:rec.expires,site}
}
