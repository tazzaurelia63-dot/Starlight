const fs=require('node:fs'),vm=require('node:vm'),{createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
const assert=require('node:assert/strict');
const read=n=>fs.readFileSync('src/'+n+'.js','utf8');
const slice=(n,a,b)=>{const s=read(n);return s.slice(s.indexOf(a),s.indexOf(b))};
const scratch=(w,h)=>createCanvas(Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
(async()=>{
 const lake=await loadImage('dist/lake.webp');Object.defineProperties(lake,{naturalWidth:{value:lake.width},naturalHeight:{value:lake.height}});
 try{GlobalFonts.registerFromPath('src/greeting.woff2','Vibes')}catch{}
 const out=scratch(720,1280),words=scratch(720,1280);
 const context={window:{starBoot:{lite:true},addEventListener(){}},document:{addEventListener(){},documentElement:{hasAttribute:()=>false},body:{classList:{contains:()=>true}}},location:new URL('https://coral-orion-canary.pagey.site/'),defaultWish:'愿你岁岁欢喜，年年有光',words,scratch,lake,Math,URL,TextEncoder,TextDecoder,atob,btoa,File,Blob,
   min:Math.min,max:Math.max,sin:Math.sin,cos:Math.cos,abs:Math.abs,exp:Math.exp,PI:Math.PI,tilt:.02,scaleTo:.72,theta:.38,photoIndex:0,cleanText:(t,n)=>Array.from(t).slice(0,n).join(''),out,paused:false,stopMotion:false,budget:()=>2};
 const source=[read('universe'), 'const {renderer,dimensions,palettes,random,clamp}=Cosmos;',
 read('store'),slice('app','function aura(','//%scene%'),slice('app','function groundTree(','const state='),slice('scene','function skyLayer(','let shiftX='),read('identity'),read('gift'),read('portable'),read('restore'),slice('share','function escPreview','function share()'),slice('celestial','let mirror,mirrorTime',' function reset()'),
  'const rise=(x,a,b)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};',
  `work.profile.nick='星光旅人';work.wish='愿你岁岁欢喜，年年有光';work.letter={...work.letter,enabled:true,subject:'冬日来信',body:'愿你平安，愿你有光。'};
  const f={w:720,h:1280,...composition(720,1280,0,0),time:8,zoom:.72,S:0,M:0,angle:.38,pitch:.02,birth:8,snow:.48,lod:.8,glow:.94,opening:0,bass:0,mid:0,high:0};
  groundTree(f);
  const engineCanvas={getContext:()=>null,cloneNode:()=>scratch(720,1280),replaceWith(){}};
  const eng=renderer(engineCanvas,()=>{},true);eng.theme(1);eng.draw(f);
  const c=out.getContext('2d');night(c,f.w,f.h,f.scale,f);const skyDriver=skyLayer(scratch(1,1));skyDriver.render(f.w,f.h,19,.76,2,true);const skyPower=.76;
  c.globalCompositeOperation='screen';c.drawImage(skyDriver.element,0,0,f.w,f.h*.64);
  reflection(c,f,f.cx,f.base,f.scale*f.zoom,.64);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.drawImage(eng.canvas,0,0);writeCard(c,8,f);
  const token=pack('file',false);const staticPreview=out.toDataURL('image/jpeg',.84);({token,staticPreview,withStaticPreview,readEmbeddedCard})`].join('\n');
 const a=vm.runInNewContext(source,context);
 const original=fs.readFileSync('dist/offline-copy.txt','utf8'),file=a.withStaticPreview(original,a.token,a.staticPreview,'Merry Christmas\n星光旅人\n愿你岁岁欢喜，年年有光','https://coral-orion-canary.pagey.site/#open');
 assert.equal(a.readEmbeddedCard(file),a.token);assert(file.includes('class="offlinePoster"'));
 const dest=process.argv[2]||'preview.html';fs.writeFileSync(dest,file);fs.writeFileSync(dest.replace(/\.html$/,'.jpg'),Buffer.from(a.staticPreview.split(',')[1],'base64'));
 console.log('Offline demonstration (synthetic content)',file.length,'characters');
})().catch(e=>{console.error(e);process.exitCode=1})
