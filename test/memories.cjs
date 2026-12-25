const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {createCanvas,loadImage}=require('@napi-rs/canvas'),dusk=require('./dusk.cjs');
const read=n=>fs.readFileSync('src/'+n+'.js','utf8');
const ctx={document:{documentElement:{hasAttribute:()=>false},addEventListener(){}},window:{addEventListener(){},isSecureContext:true,crypto},location:new URL('https://demo.invalid/'),crypto,URL,TextEncoder,TextDecoder,Blob,AbortController,btoa,atob,clearTimeout,setTimeout,defaultWish:'',...Object.fromEntries(['min','max','PI','abs','sin','cos','exp'].map(k=>[k,Math[k]])),clamp:(x,l=0,r=1)=>Math.max(l,Math.min(r,x)),scratch:(w,h)=>createCanvas(Math.max(1,Math.round(w)),Math.max(1,Math.round(h))),tilt:.02,scaleTo:1,photoIndex:0,theta:.38,cleanText:(s,n)=>Array.from(s.trim()).slice(0,n).join(''),photoFrom:async file=>loadImage(Buffer.from(await file.arrayBuffer())),rise:(x,l,r)=>{const t=ctx.clamp((x-l)/(r-l));return t*t*(3-2*t)},stopMotion:false,caption:()=>'',scriptFamily:'serif',letterFamily:'serif',random:()=>()=>.3,tier:3};
const code=['store','gift','transport','mementos','restore','portable'].map(read).join('\n');
const {work,pack,unpack,loadPayload,check,safeMemo,photoIds,paintKeepsakes,arrangePlanes,hits,photoHit,createVault,openVault,readPortableText,portableText,readEmbeddedCard,encodeString,cutPhoto,freePhoto}=vm.runInNewContext(code+'\n;({work,pack,unpack,loadPayload,check,safeMemo,photoIds,paintKeepsakes,arrangePlanes,hits,photoHit,createVault,openVault,readPortableText,portableText,readEmbeddedCard,encodeString,cutPhoto,freePhoto})',ctx);
(async()=>{
 const ids=Array.from({length:12},(_,i)=>i);
 work.photos=ids.map(dusk);
 work.profile.arrival=false;
 work.album=ids.map(i=>safeMemo({title:'风景 '+(i+1),date:'2026-12-'+(10+i),note:'愿你岁岁欢喜，年年有光。',x:15,y:-10,z:125}));
 work.letter.enabled=true;work.letter.photo=11;
 const local=pack('local'),file=pack('file'),remote=pack('cloud'),txt=portableText(file,'');
 assert.equal(pack('mini'),'');assert.equal(pack('note'),'');
 const offline=fs.readFileSync('dist/offline-copy.txt','utf8').replace('BUNDLED_CARD_PAYLOAD',()=>file);
 assert.equal(readEmbeddedCard(offline),file);assert.equal(readPortableText(txt),file);
 assert.equal(readPortableText(txt.replace('STARLIGHT / 6.1','STARLIGHT / 6.0.1')),file);
 if(process.argv[2])fs.writeFileSync(process.argv[2]+'/album.html',offline);
 for(const t of [file,local,remote]){
  const {data,images}=await loadPayload(t,true);
  assert.equal(data.cards.length,12);assert.equal(data.v.album.items[11].title,'风景 12');assert.equal(data.v.letter.photo,11);
  if(t===local){assert.equal(data.v.album.items[0].z,125);assert.equal(images[2].width,600)}
  else{assert.equal(data.v.album.items[0].z,undefined);assert.equal(images[2].width,images[2].height)}
  for(const item of data.cards)assert(!/Exif|GPSLatitude|GPSLongitude/.test(Buffer.from(item.slice(1),'base64url').toString('latin1')))
 }
 let cipher;
 ctx.fetch=async (p,r)=>{if(p.endsWith('/status'))return {ok:true,text:async()=>JSON.stringify({format:'starlight4',lifetime:30,limit:975000})};const post=r.method==='POST';if(post)cipher=r.body;return {ok:true,text:async()=>post?JSON.stringify({id:'0001'+'X'.repeat(22),remove:'Y'.repeat(22),expires:Date.now()+86400000}):cipher}};
 const hash=new URL((await createVault(remote,()=>{})).url).hash;
 assert.equal(await openVault(hash),remote);assert(hash.length<80);assert(cipher.length<=975000);
 console.log('12 images, local / HTML / TXT / cloud / ciphertext / fragment chars',local.length,offline.length,txt.length,remote.length,cipher.length,hash.length);
 work.album[3].on=false;work.album[0].title='<img src=x onerror=x>';
 let item=unpack(pack('file'));assert.equal(item.cards.length,11);assert.equal(item.v.letter.photo,10);assert(!JSON.stringify(item.v).includes('"风景 4"'));
 work.album[11].on=false;assert.equal(unpack(pack('file')).v.letter.photo,-1);
 for(const k of ['file','cloud','mini']){const data=unpack(pack(k,false));assert(!data.v.album&&!data.cards.length&&data.v.letter.photo===-1)}
 work.showAlbum=false;assert.equal(photoIds().length,0);assert(!unpack(pack('file')).v.album);
 assert.equal(unpack(pack('local')).cards.length,12);work.showAlbum=true;work.album.forEach(m=>m.on=true);
 const mock=(album,count=1)=>{const body=encodeString(JSON.stringify({v:4,fx:6,g:{},p:count,album}))+'...'+Array(count).fill(item.cards[0]).join('.')+'.z';return '#gift4.'+check(body)+'.'+body};
 const legacy=unpack(mock(undefined));assert.equal(legacy.cards.length,1);
 for(const m of [{v:2,items:[{}]},{v:1,items:[]},null])assert.throws(()=>unpack(mock(m)));
 assert.throws(()=>unpack(mock(undefined,13)));
 assert.equal(safeMemo({z:9000,date:'2026-02-30',x:-230}).z,400);assert.equal(safeMemo({date:'2026-02-30'}).date,'');
 console.log('Hidden items, exclusion, letter remapping, old drafts, malformed cards and crop limits passed.');
 let frames=0,back=0,clash=0,visible=0;
 for(const [w,h,scale,cx,cy] of [[390,844,382,195,433],[844,390,219,310,161],[768,1024,552,384,550],[1440,900,620,518,410],[320,568,245,160,281]]){
  const f={w,h,scale,cx,cy,zoom:1,opening:0,time:1,angle:0,bass:0,high:0,pitch:.02,portrait:w<h,birth:8};
  const c=createCanvas(w,h).getContext('2d');
  for(const S of [0,1])for(let n=1;n<=12;n++)for(let j=0;j<120;j++){
   Object.assign(f,{S,M:0,angle:j*Math.PI/60,time:j/10});
   const planes=arrangePlanes(f,hits,n,ids).filter(a=>a.alpha>.44);frames++;
   assert(planes.length>=1);
   for(let k=0;k<planes.length;k++){
    const a=planes[k];visible++;if(a.back)back++;
    assert(a.x>0&&a.x<w&&a.y>0&&a.y<h&&a.tx>.5&&a.size>0);
    for(const b of planes.slice(k+1)){
     if(Math.abs(b.x-a.x)<.405*(a.tx*a.size+b.tx*b.size)&&Math.abs(b.y-a.y)<.467*(a.size+b.size))clash++
    }
   }
  }
  Object.assign(f,{S:0,M:0});paintKeepsakes(c,f,hits,true);
  const a=hits.at(-1);assert.equal(photoHit(a.x,a.y),a.i);
  for(let j=0;j<=96;j++){
   f.S=j/96;f.angle+=.006;f.time+=.016;
   const x=hits.find(u=>u.i===0).x;
   arrangePlanes(f,hits,12,ids);assert(Math.abs(hits.find(u=>u.i===0).x-x)<scale*.05)
  }
 }
 console.log({frames,visible,back,clash});assert.equal(clash,0);
 const img=work.photos[0],cropped=cutPhoto(0);freePhoto(img);assert.equal(img.width,1);assert.equal(cropped.width,1);
 console.log('Angle sweep, projections, hand-state interpolation, hit tests and canvas release passed.');
})().catch(e=>{console.error(e.stack.slice(0,620));process.exitCode=1})
