'use strict';
// Build and read a photo gift, with all network access denied.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{loadImage,createCanvas}=require('@napi-rs/canvas');
const read=n=>fs.readFileSync('src/'+n+'.js','utf8');
const html=fs.readFileSync('dist/index.html','utf8'),off=fs.readFileSync('dist/offline-copy.txt','utf8');
const [,engine,app]=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
const own={textContent:app,previousElementSibling:{textContent:engine}};
const css={textContent:html.match(/<style id="appStyle">([\s\S]*?)<\/style>/)[1]};
const doc={documentElement:{hasAttribute:()=>false},currentScript:own,addEventListener(){},getElementById:id=>id==='appStyle'?css:null};
let calls=0;
const ctx={document:doc,location:new URL('https://winter.example.org/'),window:{crypto,addEventListener(){}},crypto,File,Blob,TextEncoder,TextDecoder,URL,atob,btoa,
 defaultWish:'送给你',PI:Math.PI,min:Math.min,max:Math.max,tilt:.02,scaleTo:1,photoIndex:0,theta:.38,clamp:(v,lo,hi)=>Math.max(lo,Math.min(v,hi)),
 cleanText:(t,n)=>Array.from(t).slice(0,n).join(''),scratch:(w,h)=>createCanvas(Math.max(1,Math.round(w)),Math.max(1,Math.round(h))),
 photoFrom:async file=>loadImage(Buffer.from(await file.arrayBuffer())),fetch:async()=>{calls++;throw Error('Network disabled')}};
const slice=(n,a,b)=>read(n).slice(read(n).indexOf(a),read(n).indexOf(b));
const portable=read('portable').replace('OFFLINE_SHA256',app.match(/templateHash=["']([^"']+)["']/)[1]);
const api=vm.runInNewContext([read('store'),slice('scene','function coverRect','function photoBackground'),slice('identity','function drawAvatar','function writeCard'),read('gift'),read('restore'),portable,app.slice(app.lastIndexOf('function starlightRecipe')), ';({work,pack,unpack,foldText,unfoldText,compactNote,localTemplate,createPlainFile,loadPayload,readEmbeddedCard,readPortableText,normalizeCardInput})'].join('\n'),ctx);
const {work,pack,unpack,compactNote,localTemplate,createPlainFile,loadPayload,readEmbeddedCard,readPortableText,normalizeCardInput}=api;
(async()=>{
 const orig=await localTemplate(new AbortController().signal);
 assert.equal(orig,off);assert.equal(calls,0);
 let r=19;const rand=()=>r=(Math.imul(r,1664525)+1013904223)>>>0;
 for(let i=1;i<401;i++){
  const text=Array.from({length:i},()=>['哈','雪','<','🎄','a','é','\\','\n','b','🎁','冬','陨','🌙'][rand()%13]).join('');
  assert.equal(api.unfoldText(api.foldText(new TextEncoder().encode(text))),text)
 }
 assert.throws(()=>api.unfoldText(Uint8Array.from([1,0,9])));
 work.letter={...work.letter,enabled:true,ritual:true,subject:'极夜来信',body:'愿你平安，抬眼有星。✨\n'.repeat(100),egg:2};
 const text=work.letter.body;
 const short=compactNote(true);
 assert(short.startsWith('#z6')&&!pack('mini'));assert(short.length+ctx.location.href.length<=1800);
 assert.equal(unpack(normalizeCardInput('https://winter.example.org/'+short+'?from=chat')).v.letter.body,text);
 assert.throws(()=>unpack(short.slice(0,-4)+'x'));assert.throws(()=>unpack(short.slice(0,-8)+'AAAAAAAx'));
 console.log('400 UTF8 roundtrips, invalid references and damaged links passed. Short letter URL',short.length+ctx.location.href.length);
 const files=['avatar','landscape','memory'];
 const pics=await Promise.all(files.map(p=>loadImage('test/fixtures/'+p+'.png')));
 work.media.avatar=pics[0];work.media.back=pics[1];work.profile.bg=5;
 work.photos=Array(6).fill(pics[2]);work.letter.photo=0;
 work.letter.body=Array.from({length:1500},(_,i)=>String.fromCodePoint(0x4e00+rand()%4600)).join('');
 assert.equal(compactNote(true),'');assert.equal(pack('mini'),'');
 const file=createPlainFile(true),txt=await file.text(),token=readPortableText(txt);
 assert.equal(readPortableText('\ufeff'+txt.replaceAll('\n','\r\n')),token);
 for(const t of [txt.slice(0,-50),txt+txt,txt+'wrong',txt.replace('[STARLIGHT-CARD]','')])assert.throws(()=>readPortableText(t));
 const gift=orig.replace('BUNDLED_CARD_PAYLOAD',token);
 assert.equal(readEmbeddedCard(gift),token);
 const {data,images}=await loadPayload(token,true);
 assert.equal(data.v.letter.body,work.letter.body);assert.equal(data.v.letter.photo,0);
 assert.equal(images.filter(Boolean).length,8);
 const filtered=unpack(readPortableText(await createPlainFile(false).text()));
 assert.equal(filtered.cards.length,0);assert.equal(filtered.v.letter.photo,-1);
 assert.equal(calls,0);
 console.log('No network. HTML',Buffer.byteLength(gift),'TXT',file.size,'8 decoded images +',data.v.letter.body.length,'characters. Exclusion verified.');
 if(process.argv[2]){
  const d=process.argv[2];
  fs.mkdirSync(d,{recursive:true});
  fs.writeFileSync(d+'/check.txt',txt);fs.writeFileSync(d+'/fixture.html',gift);fs.writeFileSync(d+'/note.txt',short)
 }
})().catch(e=>{console.error(String(e.message).slice(0,170),e.stack?.slice(-195));process.exitCode=1});
