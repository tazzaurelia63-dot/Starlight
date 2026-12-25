// Build local-only test pages. No testing hooks go into the publish directory.
import {mkdirSync,readFileSync,writeFileSync,copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const q='dist/qa/';mkdirSync(q,{recursive:true});
for(const file of ['memory.png','avatar.png','landscape.png'])copyFileSync('test/fixtures/'+file,q+file);
// Build an inert v4 example from the synthetic landscape. Never ship a personal card.
import {createRequire} from 'node:module';
const {loadImage,createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const oldScene=await loadImage(q+'memory.png'),thumb=createCanvas(300,190);
thumb.getContext('2d').drawImage(oldScene,0,0,300,190);
const oldHeader=Buffer.from(JSON.stringify({v:4,g:{titleContent:'Snow & Starlight'},t:1,m:2,p:1})).toString('base64url');
const oldBody=oldHeader+'...j'+thumb.toBuffer('image/jpeg').toString('base64url')+'.z';
let digest=0x811c9dc5;for(const ch of oldBody)digest=Math.imul(digest^ch.charCodeAt(0),16777619);
const data='#gift4.'+(digest>>>0).toString(36)+'.'+oldBody;
for(const broken of [true,false])writeFileSync(q+(broken?'Broken':'Winter-IV')+'.html',
 '<!doctype html><meta charset="utf-8"><pre>const fileGift=\''+(broken?data.slice(0,-5):data)+'\';</pre>');
let src=readFileSync('dist/index.html','utf8');
function localOnly(text){
 const hashes=Array.from(text.matchAll(/<script>([\s\S]*?)<\/script>/g),([,s])=>"'sha256-"+createHash('sha256').update(s).digest('base64')+"'");
 return text.replace(/'sha256-[^;"]+(?=">)/,hashes.join(' '))
}
const isolated=src.replaceAll('starlight.postcard.', 'mock-v6.postcard.').replaceAll('starlight.ignorePrior','mock-v6.ignorePrior').replaceAll('starlight.visual.6','mock-v6.visual.6').replaceAll('starlight.receipt.4','mock-v6.receipt.4');
writeFileSync(q+'lab.html',localOnly(isolated));
const stall=isolated.replace("response=await fetch(endpoint,request)", "response=await new Promise((resolve,reject)=>{request.signal.addEventListener('abort',()=>reject(Error('cancelled')),{once:true})});");
writeFileSync(q+'stall.html',localOnly(stall));
const low=isolated.replace('try{target=gpu(canvas,cloud)}',"try{throw Error('QA disabled WebGL')}").replace('const n2=context.createAnalyser(),a=new Prism(n2,context.sampleRate);',"throw Error('Unsupported')");
writeFileSync(q+'reduced.html',localOnly(low));
for(const file of ['offline-copy.txt','lake.webp'])copyFileSync('dist/'+file,q+file);
copyFileSync('dist/offline-copy.txt',q+'standalone.html');
const log=`
 let labFrames=0,baseTick=0;
 const labTicker=document.createElement('output');labTicker.className='diagnostic';labTicker.removeAttribute('hidden');labTicker.setAttribute('role','note');
 labTicker.style.cssText='position:fixed;bottom:0;left:0;color:white;background:#123;z-index:100;display:block!important;pointer-events:none';document.body.append(labTicker);
 function tally(){
  labFrames++;if(!baseTick)baseTick=performance.now();
  labTicker.textContent='Rendered '+labFrames+' · '+(state.contacts||0)+' touches · '+(frameId?'scheduled':'sleep')+' · '+eng.canvas.width+' × '+eng.canvas.height+' · FFT '+Math.round(100*state.amplitude);
 }
`;
const hooked=isolated.replace('startCard();layout();',log+'\nstartCard();layout();').replace('afterPaint(f,t);','afterPaint(f,t);tally();');
writeFileSync(q+'idle.html',localOnly(hooked));
writeFileSync(q+'dense.html',localOnly(isolated.replaceAll('devicePixelRatio','3')));
const bench=`<!doctype html><html lang="zh-CN"><meta charset=utf-8><title>星光拾忆 · 尺寸与文件验证</title><style>body{margin:0;background:#131b2a;color:white;font:13px system-ui}nav{display:flex;height:34px;align-items:center;gap:3px;overflow:auto}button{flex-shrink:0}iframe{display:block;border:0}</style>
<nav><button>390</button><button>844</button><button>320</button><button>768</button><button>1250</button><button>1440</button>
<button>One</button><button>Six</button><button>Twelve</button><button>Swap</button><button>Clean</button><button>Visitor</button><button>Avatar</button><button>BG</button><button>Photo</button><button>Sound</button><button>Config</button><button>IV</button><button>Broken</button><button>Stall</button><button>Read</button><button>Data</button><button>Note</button>
<button>Offline</button><button>Idle</button><button>Low</button><button>DPR3</button>
<input placeholder="Visitor URL"><button>Isolate</button><span id="result"></span></nav>
<iframe title="Fixture" width="390" height="844" credentialless src="../"></iframe>
<script>
const map={390:844,844:390,320:568,768:1024,1250:810,1440:900};
const targets={Data:['importFile','check.txt'],Avatar:['avatarFile','avatar.png'],BG:['backgroundFile','landscape.png'],Photo:['files','memory.png'],Sound:['selectMusic','probe.wav'],Config:['artFile','sample.json'],IV:['importFile','Winter-IV.html'],Broken:['importFile','Broken.html']};
const pages={Stall:'stall.html#s4'+'a'.repeat(69)+'x',Idle:'idle.html',Low:'reduced.html',Offline:'standalone.html',DPR3:'dense.html'};
const report=document.getElementById('result');
let f=document.querySelector('iframe');
document.querySelector('nav').onclick=async e=>{
 if(!e.target.matches('button'))return;
 const k=e.target.textContent;
 if(k==='Read'){f.src='../#open';return}if(k==='Note'){f.src='../'+await(await fetch('note.txt')).text();return}if(map[k]){f.width=k;f.height=map[k];return}
 if(pages[k]){f.src=pages[k];return}
 if(k==='Clean'){f.src='lab.html?clean';return}
 if(k==='Visitor'){f.src='album.html';return}
 if(['One','Six','Twelve','Swap'].includes(k)){
  const inp=f.contentDocument.getElementById(k==='Swap'?'swapFile':'files'),dt=new DataTransfer();
  if(!inp){report.textContent='No uploader';return}
  for(let i=0;i<(k==='Twelve'?12:k==='Six'?6:1);i++){
   const b=await(await fetch('s'+(k==='Swap'?4:i)+'.png')).blob();
   dt.items.add(new File([b],'sample.png',{type:'image/png'}))
  }
  inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}));report.textContent=k;return
 }
 if(targets[k]){
  let [i,file]=targets[k],field=f.contentDocument?.getElementById(i);
  if(!field){report.textContent='Missing';return}
  let data=new DataTransfer(),blob=await(await fetch(file)).blob();
  data.items.add(new File([blob],file,{type:blob.type}));field.files=data.files;field.dispatchEvent(new Event('change',{bubbles:true}));report.textContent=k+' OK'
 }
 if(k==='Isolate'){
  const input=document.querySelector('input'),url=new URL(input.value);
  if(url.origin!==location.origin&&!(url.protocol==='https:'&&(url.hostname.endsWith('.chatgpt.site')||url.hostname.endsWith('.pagey.site'))))return;
  let next=f.cloneNode(false);next.credentialless=true;next.src=url.href;f.replaceWith(next);f=next;input.value='';report.textContent='Isolated '+f.hasAttribute('credentialless')
 }
}
</script></html>`;
writeFileSync(q+'check.html',bench);
writeFileSync(q+'sample.json',JSON.stringify({version:6,format:'starlight-art',theme:2,profile:{breadth:99,stature:95,bands:3,figure:5,grain:82}}));
// An isolated low-amplitude calibration sweep (no song or recording).
const rate=16000,frames=rate*21,b=Buffer.alloc(44+frames*2);
b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);
for(const [offset,v] of [[20,1],[22,1],[32,2],[34,16]])b.writeUInt16LE(v,offset);
b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.write('data',36);b.writeUInt32LE(frames*2,40);
for(let i=0;i<frames;i++){const t=i/rate;b.writeInt16LE(Math.sin(2*Math.PI*(115*t+15*t*t))*730*Math.min(1,t*4,(21-t)*4),44+2*i)}
writeFileSync(q+'probe.wav',b)


copyFileSync("test/isolation.html",q+"isolation.html");
