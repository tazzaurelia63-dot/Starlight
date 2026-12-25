// Local only. Same built HTML, timed with its own rAF stamps.
// No network, personas, inputs, browser control or draft reads/writes.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const target='dist/qa';mkdirSync(target,{recursive:true});
const code=`
let labStart=null,labFrames=[],labStage=-1,labFirst,labOutput=[];
function collect(stamp,ms) {
 if(!ms)return;
 if(labStart===null){labStart=stamp;labFirst=performance.now()}
 const s=(stamp-labStart)/1000,phase=s<8.2?0:s<14.2?1:s<20.2?2:3;
 if(phase!==labStage){
  if(labFrames.length){
   const seen=labFrames.length,sum=labFrames.reduce((a,b)=>a+b,0),p95=labFrames.sort((a,b)=>a-b)[Math.ceil(.95*seen)-1];
   labOutput.push([['Entry','Tree','Morph'][labStage],seen,(seen*1000/sum).toFixed(1),(sum/seen).toFixed(1),p95.toFixed(1),labFrames[Math.floor(.5*seen)].toFixed(1),(100*labFrames.filter(d=>d>50).length/seen).toFixed(1),particles,eng.canvas.width+'x'+eng.canvas.height].join(' '));
   labFrames=[];
  }
  labStage=phase;
  if(phase===3){
   parent.postMessage({type:'star-bench',detail:[eng.cpu?'Canvas':'WebGL',Math.round(labFirst),...labOutput].join(' · ')},location.origin);
   cancelAnimationFrame(frameId);return
  }
 }
 labFrames.push(ms);
 if(phase===2)work.mode=1+Math.floor(s-14.2)%2
}`;
const variants=process.argv.length>2?['baseline','v611','album12']:['v611','album12'];
for(const label of variants){
 const dir=label==='baseline'?process.argv[2]:'dist';
 const inject=label==='album12'?"work.photos=Array.from({length:12},(_,j)=>{const c=scratch(420,420),b=c.getContext('2d');b.fillStyle='hsl('+j*30+',35%,54%)';b.fillRect(0,0,420,420);return c});work.album=work.photos.map(()=>safeMemo());":"";
 const doc=readFileSync(dir+'/offline-copy.txt','utf8')
   .replace(/startCard\(\);\s*layout\(\);/,code+'\n'+inject+'work.quality=3;layout();')
   .replace('function persistSoon(){','function persistSoon(){return;')
   .replace('particles=eng.draw(f);','particles=eng.draw(f);collect(t,ms);');
 if(!doc.includes('labStage=-1')||!doc.includes('collect(t,ms)'))throw Error('check instrumentation points');
 const hashes=Array.from(doc.matchAll(/<script>([\s\S]*?)<\/script>/g),([,s])=>"'sha256-"+createHash('sha256').update(s).digest('base64')+"'");
 writeFileSync(target+'/'+label+'-meter.html',doc.replace(/'sha256-[^;"]+(?=">)/,hashes.join(' ')))
}
writeFileSync(target+'/meter.html',`<!DOCTYPE html><meta charset="utf-8">
<title>Starlight · 本地逐帧记录</title><style>body{background:#001027;color:#eee;font:14px/1.5 system-ui}iframe{border:0;float:left;margin-right:16px}p{max-width:890px}</style>
<iframe width="390" height="844"></iframe>
<h3>自动采样 · 流畅档 · 390 × 844</h3><p>首两个动画回调耗时（毫秒）。各阶段按帧数、FPS、均值、P95、中位数、超 50 毫秒百分比、粒子数、分辨率排列。</p><div id="runs"></div>
<script>const pages=`+JSON.stringify(variants)+`,frame=document.querySelector('iframe');
if(location.search==="?reverse"&&pages.length===3)pages.unshift(pages.splice(1,1)[0]);
let i=0;
function run(){if(i<pages.length)frame.src=pages[i]+'-meter.html';else document.querySelector('h3').textContent='采样完成'}
window.onmessage=e=>{if(e.source!==frame.contentWindow||e.origin!==location.origin||e.data?.type!=='star-bench')return;
let p=document.createElement('p');p.textContent=pages[i++]+' '+e.data.detail;document.getElementById('runs').append(p);run()};run()</script>`)
