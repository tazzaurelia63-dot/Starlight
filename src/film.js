let recording=null;
function isRecording(){return !!recording}
function supportedMovie(){
 try{
  if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return '';
  return ['video/mp4;codecs=avc1.42E01E','video/webm;codecs=vp8','video/webm;codecs=vp9','video/mp4','video/webm'].find(m=>MediaRecorder.isTypeSupported(m))||''
 }catch{return ''}
}
const filmHelp='若当前浏览器无法录制，请关闭弹窗，点眼睛图标隐藏界面，再使用手机控制中心或系统录屏。';
function mediaPanel(){
 const mime=supportedMovie(),format=mime.includes('mp4')?'MP4':'WebM';
 openSheet('保存作品','<div class="label">高清图片</div><div class="tiles choose6" id="ratios" style="--cols:4">'+
  ['原画幅','9:16','16:9','1:1'].map((label,i)=>'<button aria-pressed="'+(i===0)+'">'+label+'</button>').join('')+'</div>'+
  '<label class="toggle">保留标题、署名与祝福<input type="checkbox" checked id="printWords"></label>'+
  (photoIds().length?'<label class="toggle">保留画面中的照片<input type="checkbox" id="printMemory"></label>':'')+
  '<p class="fine">不包含控制面板、信件正文或隐藏彩蛋。个人背景图仍会出现在画面里。</p><button class="primary" id="makeStill">生成高清图片</button><hr>'+
  '<div class="label">竖屏短片 <small>9:16 · 无声音</small></div>'+
  (mime?'<div class="tiles choose6" id="lengths" style="--cols:3"><button aria-pressed="true">5 秒</button><button aria-pressed="false">10 秒</button><button aria-pressed="false">15 秒</button></div><button class="option" id="rollFilm">录制竖屏 '+format+'</button><p class="fine">只录动画，不录声音和界面。请保持页面在前台。'+format+' 播放兼容性由接收设备决定。</p>':'<p>当前浏览器未提供可用的视频编码器。</p>')+
  '<p class="fine">'+filmHelp+'</p>');
 let ratio=0,duration=5;
 function bind(selector,set){const bs=all(selector+' button');bs.forEach((b,i)=>b.onclick=()=>{set(i);bs.forEach((x,j)=>x.setAttribute('aria-pressed',j===i))})}
 bind('#ratios',i=>ratio=i);bind('#lengths',i=>duration=5+5*i);
 const options=()=>({words:$('#printWords').checked,photos:!!$('#printMemory')?.checked});
 $('#makeStill').onclick=()=>saveImage(false,{...options(),ratio});
 if(mime)$('#rollFilm').onclick=()=>beginMovie(options(),duration,mime)
}
function framePlan(width,height,opts){
 const output=scratch(width,height),background=scratch(width,height),glyphs=scratch(width,height);
 const d=min(width,height)/(width===height?640:440),w=width/d,h=height/d;
 const m={w,h,...composition(w,h,0,0)};
 if(!opts.words){m.cx=w*.5;m.cy=h*.441;m.scale=min(h*.731,w*.812)}
 if(w===h&&opts.words&&m.cx!==w/2){
  m.scale=w*.692;m.cx=w*.312;m.cy=h*.444;m.tx=w*.772;
  const lift=h*.066;m.ty-=lift;m.ringY-=lift;m.textY-=lift
 }
 const p=work.profile;
 m.scale*=min(1,105/p.breadth,100/p.stature);
 m.base=m.cy+.619*m.scale;
 const a=background.getContext('2d');a.scale(d,d);night(a,w,h,m.scale,m);
 if(opts.words){const b=glyphs.getContext('2d');b.scale(d,d);writeCard(b,8,m)}
 const ink=scratch(width,height),c=output.getContext('2d',{alpha:false});
 const zoom=clamp(scaleTo,.65,1.055);
 const project={...state,...m,zoom};
 return {output,paint(f,full=false){
  const adapt=opts.photos&&hasVisiblePhotos()?1:min(1,(m.portrait?.626:.4)*w/m.scale);
  Object.assign(project,f,m);
  project.zoom=zoom*(1+(adapt-1)*f.M);groundTree(project);
  const factor=d*m.scale*project.zoom/(f.scale*f.zoom);
  const x=m.cx*d-f.cx*factor,y=project.cy*d-f.cy*factor;
  c.drawImage(background,0,0);
  if(skyPower){
   c.globalCompositeOperation='screen';c.drawImage(skyDriver.element,0,0,width,height*.64);c.globalCompositeOperation='source-over'
  }
  // Map the source lake to the output lake, regardless of cropping or zoom.
  c.drawImage(fxCanvas,x,m.base*d-f.base*factor,f.w*factor,f.h*factor);
  drawOrbits(project,ink,d);c.drawImage(ink,0,0,width,height);
  if(full){
   const W=eng.canvas.width,H=eng.canvas.height;
   try{
    eng.canvas.width=width;eng.canvas.height=height;
    project.lod=max(f.lod,(eng.cpu?.48:.85)*p.density*.01);eng.draw(project);
    c.drawImage(eng.canvas,0,0,width,height)
   }finally{eng.canvas.width=W;eng.canvas.height=H;eng.draw(f)}
  }else c.drawImage(eng.canvas,x,y,f.w*factor,f.h*factor);
  if(opts.photos&&photoIds().length){c.save();c.scale(d,d);paintKeepsakes(c,project,exportPlanes,false);c.restore()}
  if(opts.words)c.drawImage(glyphs,0,0);
  return output
 }}
}
function exportSize(opts){
 if(!opts.ratio&&opts.words&&(!photoIds().length||opts.photos))return compose(false);
 const w=state.w,h=state.h,d=min(2.7,2460/max(w,h));
 const [W,H]=[[Math.round(w*d),Math.round(h*d)],[1080,1920],[1920,1080],[1600,1600]][opts.ratio];
 return framePlan(W,H,opts).paint(state,true)
}
function captureVideoFrame(f,t){
 const a=recording;if(!a||a.closing||t-a.last<33)return;
 try{
  a.plan.paint(f);a.last=t;
  const left=max(0,Math.ceil((a.end-performance.now())*.001));
  if(a.left!==left){a.left=left;$('#filmSeconds').textContent=left+' 秒'}
 }catch{a.failed=true;endMovie()}
}
function endMovie(){
 const a=recording;if(!a||a.closing)return;
 a.closing=true;clearTimeout(a.timeout);
 if(a.rec.state!=='inactive')a.rec.stop();
 else a.finished()
}
function haltMovie(){if(recording){recording.failed=true;endMovie()}}
function beginMovie(opts,seconds,mime){
 if(recording)return;
 if(stopMotion||paused)return note('请先开启动画，再开始录制');
 let stream;
 try{
  const plan=framePlan(720,1280,opts);
  plan.paint(state);stream=plan.output.captureStream(30);
  const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4600000}),pieces=[];
  const a={plan,rec,stream,closing:false,end:performance.now()+seconds*1000,last:-1000};
  const release=()=>{stream.getTracks().forEach(v=>v.stop());$('#recording').hidden=true;clearTimeout(a.timeout);recording=null};
  a.finished=()=>{
   if(recording!==a)return;
   release();
   const type=rec.mimeType||mime,blob=new Blob(pieces,{type});
   if(!blob.size||a.failed){note('短片未保存，录制期间请保持前台。'+filmHelp,5000);return}
   const ext=type.includes('mp4')?'mp4':'webm',url=URL.createObjectURL(blob);
   openSheet('保存短片','<video controls playsinline preload="metadata" id="reel"></video><p>竖屏 720 × 1280 · '+ext.toUpperCase()+' · 无声音</p><a class="save" download="Starlight-Polar-Night.'+ext+'">下载短片</a><p class="fine">'+filmHelp+'</p>');
   const video=$('#reel');video.src=$('#contents a.save').href=url;
   cleanup=()=>{video.pause();video.removeAttribute('src');setTimeout(()=>URL.revokeObjectURL(url),2500)}
  };
  rec.ondataavailable=e=>{if(e.data?.size)pieces.push(e.data)};
  rec.onstop=a.finished;
  rec.onerror=()=>{a.failed=true;endMovie()};
  dismiss();recording=a;$('#recording').hidden=false;$('#filmSeconds').textContent=seconds+' 秒';
  // The encoder may take time to acquire a first frame on mobile.
  rec.onstart=()=>{
   if(a.closing||recording!==a)return;
   clearTimeout(a.timeout);a.end=performance.now()+seconds*1000;
   a.timeout=setTimeout(endMovie,seconds*1000+42)
  };
  a.timeout=setTimeout(()=>{a.failed=true;endMovie()},4000);
  rec.start();plan.paint(state);wake()
 }catch{
  clearTimeout(recording?.timeout);stream?.getTracks().forEach(v=>v.stop());recording=null;$('#recording').hidden=true;
  note('编码器启动失败。'+filmHelp,4800)
 }
}
$('#finishFilm').onclick=endMovie
