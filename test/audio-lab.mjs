// Standalone self-test page. No user media and no sound output.
import {readFileSync as read,writeFileSync,mkdirSync} from 'node:fs';
const js=n=>read('src/'+n+'.js','utf8'),app=js('app');
mkdirSync('dist/qa',{recursive:true});
writeFileSync('dist/qa/audio.html',`<!doctype html><meta charset=utf-8><title>Starlight · 离线音频采样</title><pre id="results"></pre>
<script>
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),{min,max,exp}=Math;
`+js('pulse')+app.slice(app.indexOf('const voices='),app.indexOf('//%carol%'))+js('carol')+`
const work={profile:{track:0}},playing=true;
const log=t=>document.getElementById('results').textContent+=t+'\\n';
async function sample(track,hz,vol,rate=44100){
 const seconds=track<0?1:11,n=rate*seconds;
 audio=new OfflineAudioContext(1,n,rate);
 bus=audio.createGain();bus.gain.value=vol;bus.connect(audio.destination);connectMeter(audio,bus);
 if(!prism)throw Error('no Prism');const peaks=[0,0,0,0],avg=[0,0,0,0],hits=[],p=prism;
 let hot=0;
 if(track<0&&hz){
  const z=audio.createOscillator();z.frequency.value=hz;z.connect(bus);z.start(.085);z.stop(.57)
 }else if(track>=0){
  work.profile.track=track;beat=0;nextNote=.05;schedule()
 }
 for(let i=1;i<seconds*60;i++)audio.suspend(i/60).then(()=>{
  if(track>=0&&i%10===0)schedule();
  const last=p.read(audio.currentTime,1/60,1.104);
  for(let j=0;j<4;j++){peaks[j]=max(peaks[j],last[j]);avg[j]+=last[j]/(seconds*60)}
  if(p.onset)hits.push(+audio.currentTime.toFixed(3));
  if(p.climax)hot++;
  audio.resume()
 });
 await audio.startRendering();
 const pass=vol&&track>=0?hits.length>5&&hot>0:hz?hits.length===1&&peaks[hz<350?0:hz<1300?1:2]>.7:!hits.length&&peaks.every(v=>v===0);
 log([pass?'PASS':'CHECK',track<0?hz+'Hz':track?'KV265':'Stille Nacht',rate,vol,'means',avg.map(x=>x.toFixed(2)),'peaks',peaks.map(x=>x.toFixed(2)),'onsets',hits.length,'hot',hot,'first',hits.slice(0,4)].join(' '));
}
(async()=>{for(const t of [[-1,0,0],[-1,94,.05],[-1,801,.005,48000],[-1,4000,.03],[0,0,.58],[1,0,.29,48000],[0,0,0],[1,0,0]])await sample(...t);log('done')})().catch(e=>log(e.stack))
</script>`)
