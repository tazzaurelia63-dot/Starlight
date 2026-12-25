// The analyser sees the actual master bus, after gain and before the output.
// No score events or score positions enter this detector.
class Prism {
 constructor(node,sampleRate){
  this.node=node;node.fftSize=2048;node.smoothingTimeConstant=.19;
  if(!node.getFloatTimeDomainData||!node.getFloatFrequencyData)throw Error('FFT unavailable');
  const bins=node.frequencyBinCount;
  this.db=new Float32Array(bins);this.wave=new Float32Array(node.fftSize);
  this.prev=new Float32Array(bins);this.band=new Float32Array(bins);this.bucket=new Uint8Array(bins);
  this.raw=new Float32Array(28);this.peak=new Float32Array(28);this.level=new Float32Array(28);
  this.end=Math.min(bins,Math.ceil(12500*node.fftSize/sampleRate));
  for(let i=1;i<this.end;i++){
   const hz=sampleRate*i/node.fftSize;
   this.band[i]=hz<350?0:hz<1300?1:2;
   this.bucket[i]=4+clamp(Math.floor(24*Math.log(Math.max(1,hz/60))/Math.log(12500/60)),0,23)
  }
  this.reset()
 }
 reset(){
  this.prev.fill(0);this.peak.fill(0);this.level.fill(0);
  this.lastRMS=0;this.fluxMean=.012;this.dev=.008;this.hit=0;this.lastBeat=-1;this.onset=false;this.climax=false;this.active=false
 }
 read(sec,dt,sensitivity){
  const {db,wave,prev,raw,peak,level,node}=this;
  node.getFloatFrequencyData(db);node.getFloatTimeDomainData(wave);
  let rms=0,flux=0,sum=0;
  for(let i=0;i<wave.length;i++)rms+=wave[i]*wave[i];
  rms=Math.sqrt(rms/wave.length);
  raw.fill(0);raw[3]=rms;
  for(let i=1;i<this.end;i++){
   const z=db[i]>-100?Math.pow(10,db[i]*.05):0,energy=z*z;
   raw[this.band[i]]+=energy;raw[this.bucket[i]]+=energy;
   flux+=Math.max(0,z-prev[i]);sum+=z;prev[i]=z
  }
  const attack=rms>this.lastRMS*1.025;
  this.lastRMS=rms;
  const live=rms>.000047&&sum>.00003;
  const norm=live?flux/Math.max(sum,.0004):0;
  const smooth=1-Math.exp(-dt/.75),decay=Math.exp(-dt/3.3);
  const threshold=Math.max(.09,this.fluxMean+2.35*this.dev)/sensitivity;
  this.dev+=(Math.abs(norm-this.fluxMean)-this.dev)*smooth;
  this.fluxMean+=(norm-this.fluxMean)*smooth;
  let strength=0;
  for(let i=0;i<raw.length;i++){
   const value=live?(i===3?raw[i]:Math.sqrt(raw[i])):0;
   peak[i]=Math.max(value,peak[i]*decay);
   // A relative floor keeps quantisation noise and window leakage dark.
   const floor=Math.max(.000032,peak[3]*(i===3?.13:.009));
   const ratio=clamp((value-floor*.14)/Math.max(floor,peak[i])*sensitivity);
   if(i===3)strength=ratio;
   level[i]+=(ratio-level[i])*(1-Math.exp(-dt/(ratio>level[i]?.035:.23)))
  }
  this.active=live;
  this.onset=live&&attack&&norm>threshold&&strength>.26&&sec-this.lastBeat>.213;
  this.hit*=Math.exp(-dt/.21);
  if(this.onset){this.hit=clamp(.53*norm+.68*strength);this.lastBeat=sec}
  this.climax=this.onset&&strength>.78&&this.hit>.72&&level[0]*.93+level[1]+level[2]>.73;
  return level
 }
}
let prism=null,analysisFailed=false;
function connectMeter(context,bus){
 try{
  const n=context.createAnalyser(),a=new Prism(n,context.sampleRate);
  // A side tap keeps audible playback independent of analysis support.
  bus.connect(n);prism=a
 }catch{analysisFailed=true;prism=null}
}
function meterStatus(){
 return analysisFailed?'此浏览器不支持实时分析，音乐可独立播放':!work.profile.sync?'音乐联动已关闭':
  !playing?'点音符后跟随音乐，暂停后渐隐':stopMotion||paused?'动画已暂停':!work.profile.volume?'音量为零，联动静止':'正在分析实际声音 · FFT 2048'
}
function updateAudio(f,dt){
 const p=work.profile,on=prism&&playing&&audio.state==='running'&&p.sync&&p.volume>0&&!stopMotion&&!paused&&p.response>0;
 const delta=min(.15,dt);
 let l=null;
 if(on)try{l=prism.read(audio.currentTime,delta,.48+p.sensitivity*.0104)}
 catch{analysisFailed=true;prism=null;note(meterStatus())}
 const out=f.spectrum||(f.spectrum=new Float32Array(24));
 const k=1-exp(-delta/(l?.04:.34)),a=p.response*.01;
 if(!l&&prism&&(prism.active||prism.hit||prism.level[3]))prism.reset();
 f.bass+=((l?l[0]*a:0)-f.bass)*k;
 f.mid+=((l?l[1]*a:0)-f.mid)*k;
 f.high+=((l?l[2]*a:0)-f.high)*k;
 f.amplitude+=((l?l[3]*a:0)-f.amplitude)*k;
 f.hit+=((l?prism.hit*a:0)-f.hit)*k;
 for(let i=0;i<24;i++)out[i]+=((l?l[i+4]*a:0)-out[i])*k;
 if(stopMotion||paused)return;
 f.flow+=f.mid*dt*.64;
 f.waveAge+=dt;
 if(l&&prism.onset){
  if(f.waveAge>.39)f.waveAge=0;
  if(f.birth>5.1)celestial.beat(f,prism.climax)
 }
}
