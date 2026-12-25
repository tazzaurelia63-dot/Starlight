const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const read=name=>fs.readFileSync('src/'+name+'.js','utf8');
const between=(key,a,b)=>{const s=read(key);assert(s.indexOf(b)>s.indexOf(a)&&s.indexOf(a)>=0);return s.slice(s.indexOf(a),s.indexOf(b))};
const ctx={document:{documentElement:{hasAttribute:()=>false},addEventListener(){}},window:{addEventListener(){},isSecureContext:true,crypto},location:new URL('https://night.example.org/'),crypto,URL,TextEncoder,TextDecoder,Blob,AbortController,btoa,atob,clearTimeout,setTimeout,defaultWish:'愿你岁岁欢喜，年年有光',min:Math.min,max:Math.max,PI:Math.PI,clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),scratch:(w,h)=>createCanvas(Math.max(1,Math.round(w)),Math.max(1,Math.round(h))),tilt:.05,scaleTo:1.2,photoIndex:0,theta:.43,cleanText:(s,n)=>Array.from(s).slice(0,n).join(''),photoFrom:async file=>loadImage(Buffer.from(await file.arrayBuffer()))};
const {work,pack,unpack,openVault,createVault,loadPayload,check,encodeString}=vm.runInNewContext([read('store'),between('scene','function coverRect','function photoBackground'),between('identity','function drawAvatar','function writeCard'),read('gift'),read('transport'),';({work,pack,unpack,openVault,createVault,loadPayload,check,encodeString})'].join('\n'),ctx);
const sample=(w,h)=>{const canvas=createCanvas(w,h),c=canvas.getContext('2d'),out=c.createImageData(w,h);let v=7343;for(let i=0;i<out.data.length;i++)out.data[i]=i%4===3?255:((v=(Math.imul(1664525,v)+1013904223)>>>0)>>>24);c.putImageData(out,0,0);return canvas};
(async()=>{
Object.assign(work,{theme:3,mode:2,who:'小雪 🌙',wish:'愿你所愿皆成 ✨ # + / 你好',quality:2});
Object.assign(work.profile,{titleContent:'冬天 & Snow',nick:'月光',ink:'#cbbcff',luma:132,density:81,speed:82,shine:67,ribbon:126,lightSky:42,flakes:35,music:true,volume:44});
const fx={breadth:123,stature:96,force:135,stream:154,tintSky:"#3311aa",bands:3,weave:2,track:1,figure:6,arrival:false,meteors:false,fireworks:false,autoFire:true,shimmer:42,frequency:7,sync:false,sensitivity:54,response:61,rings:false,musicFire:false,reflect:true};
const v4=encodeString(JSON.stringify({v:4,g:{nick:'2026',motion:false,volume:31,aurora:false},q:2,t:1,m:1,p:0}))+'...z';
const legacy=unpack('#gift4.'+check(v4)+'.'+v4);
assert(legacy.options.arrival&&!legacy.options.motion&&legacy.options.volume===31&&!legacy.options.aurora&&legacy.v.q===2);
Object.assign(work.profile,fx);
for(const i of [0,1,2,3,4]){
 work.profile.bg=i;
 const link=pack('mini');assert(link&&link.length<1750);
 const {v,options}=unpack(link);assert.equal(v.fx,6);
 for(const k in fx)assert.equal(options[k],fx[k],k);
 assert.equal(v.name,work.who);assert.equal(v.text,work.wish);assert.equal(v.t,3);assert.equal(v.m,2);assert.equal(v.f.z,120);
 assert.equal(JSON.stringify(options),JSON.stringify(work.profile));
 for(const part of [link.slice(0,-1),link.slice(0,-4)+'abxx',link.slice(1)])assert.throws(()=>unpack(part));
}
const old=encodeString(JSON.stringify({v:3,g:{nick:'星'},t:0,m:1,name:'你好',text:'平安',p:0}))+'...z';
assert.equal(unpack('#gift3.'+check(old)+'.'+old).options.nick,'星');
const old5=encodeString(JSON.stringify({v:4,fx:5,g:{titleContent:'Hello',volume:36,figure:4,track:1},p:0}))+'...z';
const prior=unpack('#gift4.'+check(old5)+'.'+old5);assert(!prior.options.reflect&&prior.options.volume===36&&prior.options.track===1&&prior.options.figure===4);
const letter={enabled:true,ritual:true,subject:'笔尖上的星光',body:'星光\n'.repeat(500),signature:'测试',date:'2026-12-19',photo:0,secret:'冬日的秘密',egg:1};
Object.assign(work.letter,letter);
assert.equal(pack('mini'),'');
const letterToken=unpack(pack('file',false));assert.equal(letterToken.v.letter.photo,-1);
assert.equal(letterToken.v.letter.body,letter.body);
work.letter.enabled=false;assert(!pack('file').includes(encodeString(letter.body)));
let hidden=unpack(pack('file')).v.letter;assert(!hidden.body&&!hidden.signature);
work.letter.enabled=true;
work.media.avatar=sample(386,554);Object.assign(work.profile,{avatarX:-40,avatarY:27,avatarZ:148});
const mini=pack('mini');if(mini){assert(mini.length+ctx.location.href.length<=1800);assert((await loadPayload(mini)).images[0])}
work.profile.bg=5;work.media.back=sample(1460,1080);work.photos=Array.from({length:6},()=>sample(832,760));
assert.equal(pack('mini'),'');
const cloud=pack('cloud'),file=pack('file'),local=pack('local');const cards=await loadPayload(cloud);
assert.equal(cards.data.v.letter.body,letter.body);assert.equal(cards.data.v.letter.photo,0);assert.equal(cards.images.length,8);assert(cards.images.every(x=>x.width>0));
for(const token of [local,file,cloud])for(const k in fx)assert.equal(unpack(token).options[k],fx[k],k);
assert.equal(unpack(local).v.q,2);assert.equal(unpack(local).options.avatarX,-40);assert.equal(unpack(file).options.avatarX,0);assert.equal(unpack(file).cards.length,6);
assert.equal(unpack(pack('file',false)).cards.length,0);
for(const t of [file,cloud,local])assert.throws(()=>unpack(t.slice(0,-2)));
Object.assign(work.profile,{show:false,wishOn:false,titleOn:false,bg:2});
const privateCopy=unpack(pack('file',false));assert(!privateCopy.a&&!privateCopy.b&&!privateCopy.v.name&&!privateCopy.v.text&&!privateCopy.v.g.nick&&!privateCopy.v.g.titleContent);
let testCipher;
ctx.fetch=async (p,r)=>{if(p.endsWith('/status'))return {ok:true,text:async()=>JSON.stringify({format:'starlight4',lifetime:30,limit:975000})};
 const post=r.method==='POST';
 if(post){testCipher=r.body;assert(!testCipher.includes('月光')&&testCipher.length<975001)}
 return {ok:true,text:async()=>post?JSON.stringify({id:'0001'+'X'.repeat(22),remove:'Y'.repeat(22),expires:Date.now()+86400000}):testCipher}
};
const res=await createVault(cloud,()=>{});const token=new URL(res.url).hash;
assert.equal(token.length,73);assert.equal(await openVault(token),cloud);await assert.rejects(openVault(token.slice(0,-2)));
testCipher=testCipher.slice(0,77)+(testCipher[77]==='q'?'r':'q')+testCipher.slice(78);await assert.rejects(openVault(token),/Corrupt/);
const offline=fs.readFileSync('dist/offline-copy.txt','utf8').replace('BUNDLED_CARD_PAYLOAD',()=>file);
assert(offline.includes(file));assert(!offline.includes('fetch('));assert(!offline.includes('chatgpt.site'));
for(const m of offline.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
console.log({compact:mini.length,cipherChars:testCipher.length,localChars:local.length,fileChars:file.length,cloudImages:cards.images.length,fragmentChars:token.length});
console.log('Roundtrip, v3, v4, fx5/6 migration, private omissions, link truncation, six photos, AES-GCM, integrity, offline assembly passed');
})().catch(e=>{console.error(e.message.slice(0,170),e.stack.split('\n').slice(1,3));process.exitCode=1});
