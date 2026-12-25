// Opaque card transport. No HTML, keys, plaintext greetings or image data are accepted as files.
// This storage namespace contains only Starlight v4 objects.
const ALLOWED=new Set(['https://canvas-quince-pigeon.pagey.site','https://garnet-pebble-breeze.pagey.site','https://starlight-polar-night.focusedlion128.chatgpt.site','https://olive-drift-raven.pagey.site','https://ember-flame-krypton.pagey.site','https://vapor-mist-wave.pagey.site']);
const DAY=86400000,LIFE=30*DAY,MAX=975000,MAX_DAY=310;
const valid=/^([0-9a-z]{4})([A-Za-z0-9_-]{22})$/;
const bucketDay=t=>Math.floor(t/DAY).toString(36).padStart(4,'0');
const keyFor=id=>'starlight4/'+id.slice(0,4)+'/'+id.slice(4);
const encode=b=>btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const randomCode=()=>encode(crypto.getRandomValues(new Uint8Array(16)));
const digest=async input=>encode(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input))));
async function prune(bucket,now){
 const old=await bucket.list({prefix:'starlight4/',limit:32});
 const stale=old.objects.filter(o=>o.uploaded.getTime()<=now-LIFE).map(o=>o.key);
 if(stale.length)await bucket.delete(stale)
}
async function bodyText(req,max){
 const size=Number(req.headers.get('content-length'));
 if(size>max||!req.body)return '';
 const reader=req.body.getReader(),d=new TextDecoder('utf-8',{fatal:true});
 let n=0,out='';
 for(;;){
  const {done,value}=await reader.read();if(done)break;
  n+=value.byteLength;
  if(n>max){await reader.cancel();return ''}
  out+=d.decode(value,{stream:true});
 }
 return out+d.decode()
}
export default {
 async fetch(req,env,ctx){
  const u=new URL(req.url),origin=req.headers.get('Origin'),bucket=env.BUCKET,now=Date.now();
  const allowed=ALLOWED.has(origin)||origin===u.origin;
  const headers={'Cache-Control':'private, no-store, max-age=0','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Vary':'Origin','X-Robots-Tag':'noindex, nofollow','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'",'Cross-Origin-Resource-Policy':'cross-origin'};
  if(allowed){
   headers['Access-Control-Allow-Origin']=origin;
   headers['Access-Control-Allow-Methods']='GET, POST, OPTIONS';
   headers['Access-Control-Allow-Headers']='content-type';
   headers['Access-Control-Max-Age']='300'
  }
  const response=(content,status=200,kind='application/json')=>new Response(content,{status,headers:{...headers,'Content-Type':kind+'; charset=utf-8'}});
  const fail=(status,err)=>response(JSON.stringify({error:err}),status);
  if(req.method==='OPTIONS')return allowed?response(null,204):fail(403,'Origin');
  if(u.pathname==='/'&&req.method==='GET')return response('星光圣诞树 · 贺卡寄存\n\n这里为极光贺卡存放浏览器加密的作品。贺卡链接有效期为 30 天。请使用发送者分享的完整网址。',200,'text/plain');
  if(origin&&!allowed)return fail(403,'Origin');
  if(!bucket)return fail(503,'Storage unavailable');
  try{
   if(u.pathname==='/v4/status'&&req.method==='GET'){
    await bucket.head('starlight4/status');
    return response(JSON.stringify({format:'starlight4',lifetime:30,limit:MAX}))
   }
   if(req.method==='POST'&&u.pathname==='/v4/card'){
    if(!allowed||!/^text\/plain(?:;|$)/i.test(req.headers.get('content-type')||''))return fail(403,'Origin or content type');
    const value=await bodyText(req,MAX);
    if(value.length<66||!/^NG4[A-Za-z0-9_-]+$/.test(value))return fail(400,'Format or size');
    const today=bucketDay(now);
    const usage=await bucket.list({prefix:'starlight4/'+today+'/',limit:MAX_DAY});
    if(usage.truncated||usage.objects.length>=MAX_DAY)return fail(429,'Quota');
    const id=today+randomCode(),remove=randomCode(),expires=now+LIFE;
    const meta={expires:String(expires),revoke:await digest(remove)};
    const stored=await bucket.put(keyFor(id),value,{customMetadata:meta,onlyIf:{etagDoesNotMatch:'*'}});
    if(!stored)return fail(503,'Try again');
    ctx.waitUntil(prune(bucket,now).catch(()=>{}));
    return response(JSON.stringify({id,remove,expires}),201)
   }
   const path=u.pathname.split('/');
   if(path[1]!=='v4'||path[2]!=='card'||!valid.test(path[3]||''))return fail(404,'Not found');
   const key=keyFor(path[3]);
   if(req.method==='GET'&&path.length===4){
    const obj=await bucket.get(key);
    if(!obj)return fail(404,'Unavailable');
    if(Number(obj.customMetadata?.expires||0)<=now){
     ctx.waitUntil(bucket.delete(key));return fail(410,'Expired')
    }
    return response(obj.body,200,'text/plain')
   }
   if(allowed&&req.method==='POST'&&path.length===5&&path[4]==='remove'){
    const proof=await bodyText(req,64);
    if(!/^[a-zA-Z0-9_-]{22}$/.test(proof))return fail(400,'Token');
    const meta=await bucket.head(key);
    if(!meta||meta.customMetadata?.revoke!==await digest(proof))return fail(404,'Unavailable');
    await bucket.delete(key);return response('{"removed":true}')
   }
   return fail(404,'Not found')
  }catch{return fail(503,'Storage unavailable')}
 }
};
