// This small, independently parsed bootstrap also works before the app can parse.
(function(w,d){
 'use strict';
 var root=d.documentElement,phase='script',started=false,done=false,alarm=0,failure='',recovering=false;
 function el(id){return d.getElementById(id)}
 var safe=/(?:^|[?&])sl-lite=1(?:&|$)/.test(location.search);
 root.setAttribute('data-start','running');
 if(safe)root.setAttribute('data-lite','');
 function show(){
  var box=el('startup');
  if(!box)return;
  if(done&&!failure){box.hidden=true;root.setAttribute('data-start','ready');return}
  if(failure){
   root.setAttribute('data-start','help');box.hidden=false;
   el('startTitle').textContent='星光暂时没有亮起';
   el('startStep').textContent=failure;
   el('startTools').hidden=false;
   el('retryBoot').onclick=function(){location.reload()};
   el('liteBoot').onclick=function(){
    if(safe){location.reload();return}
    try{
     var url=new URL(location.href);
     url.searchParams.set('sl-lite','1');
     var card=w.postcardInput;
     // Some file viewers expose history but throw when its state is read.
     if(!card)try{card=history.state&&history.state.starlight}catch(ignored){}
     if(!url.hash&&card&&card.length<2000)url.hash=card;
     if(card&&card.length>=2000&&!el('packedGift')){location.reload();return}
     location.replace(url.href)
    }catch(e){location.reload()}
   };
  }else{
   el('startStep').textContent=phase==='frame'?'正在点亮第一帧…':phase==='engine'?'正在准备粒子和极光…':'正在打开星光圣诞树…'
  }
 }
 function fail(code){
  if(failure)return;
  clearTimeout(alarm);failure=code;show()
 }
 function timeout(){
  if(done||failure||d.hidden)return;
  if(!recovering&&w.starBoot.recover){
   recovering=true;alarm=setTimeout(timeout,2400);w.starBoot.recover();return
  }
  fail('启动超时 · '+phase+'。可尝试兼容模式。')
 }
 function arm(){clearTimeout(alarm);if(!done&&!failure&&!d.hidden)alarm=setTimeout(timeout,4600)}
 function timers(){
  w.requestAnimationFrame=function(fn){return setTimeout(function(){fn(performance.now())},33)};
  w.cancelAnimationFrame=function(id){clearTimeout(id)}
 }
 if(typeof w.requestAnimationFrame!=='function'||!w.cancelAnimationFrame||safe)timers();
 if(!w.matchMedia)w.matchMedia=function(){return {matches:false}};
 if(!w.devicePixelRatio)w.devicePixelRatio=1;
 if(!Element.prototype.replaceChildren)Element.prototype.replaceChildren=function(){this.textContent='';this.append.apply(this,arguments)};
 w.starBoot={
  lite:safe,
  step:function(name){phase=name;started=true;show()},
  timers:timers,fail:fail,
  ready:function(){done=true;failure='';clearTimeout(alarm);this.recover=null;show()}
 };
 w.addEventListener('error',function(e){
  if(!done&&e.target===w)fail(e.error&&e.error.name==='SyntaxError'?'脚本无法解析 · JS。请更新浏览器或重新保存原文件。':'初始化中断 · '+phase+'。请尝试兼容模式。')
 });
 w.addEventListener('unhandledrejection',function(){if(!done&&!started)fail('初始化中断 · async。请重新打开。')});
 d.addEventListener('DOMContentLoaded',show);
 d.addEventListener('visibilitychange',arm);
 arm();
 var h=location.hash.replace(/^#(?:%23|#)/i,'#');
 var card=h;
 if(h){
  try{history.replaceState({starlight:h},'',location.pathname+location.search)}catch(e){}
 }else{
  try{card=history.state&&history.state.starlight||''}catch(e){}
 }
 w.postcardInput=card;
 w.addEventListener('hashchange',function(){if(location.hash.length>1)location.reload()});
})(window,document);
