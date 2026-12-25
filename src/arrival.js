const skipArrival=$('#skipArrival');
let lastInk=-1;
function finishEntry(){
 if(typeof endCeremony==='function')endCeremony();
 intro=1;state.birth=8;state.opening=0;skipArrival.hidden=true;skipArrival.parentElement.classList.remove('introActive');
 if(lastInk!==8){lastInk=8;greeting()}
}
function replayBirth(){
 if(stopMotion||paused){note('请先开启「自动播放动画」');return}
 if(work.mode!==0)changeMode(0);
 celestial.reset();intro=state.birth=0;lastInk=-1;state.zoom=scaleTo*.864;
 skipArrival.hidden=false;skipArrival.parentElement.classList.add('introActive')
}
function fireNow(){
 if(stopMotion||paused)return note('请先开启「自动播放动画」');
 if(!work.profile.fireworks)return note('请在「光效」里打开烟花');
 if(intro<1)finishEntry();
 if(!celestial.launch(state,true))note('等这朵烟花慢慢落下',1300)
}
skipArrival.onclick=finishEntry;
function arrival(f,dt){
 if(typeof waitingGift==='function'&&waitingGift())return;
 if(intro>=1){if(f.birth!==8||!skipArrival.hidden)finishEntry();return}
 if(stopMotion||work.mode!==0&&!(typeof ceremony!=='undefined'&&ceremony)||paused){finishEntry();return}
 if(hydrating)return;
 const from=intro*8;
 intro=min(1,intro+dt/8);
 const t=f.birth=intro*8;
 if(skipArrival.hidden){skipArrival.hidden=false;skipArrival.parentElement.classList.add('introActive')}
 if(from<4.98&&t>=4.98)celestial.wave(f,.96,true);
 if(from<5.22&&t>=5.22)celestial.streak(f,.81,.133);
 if(from<5.38&&t>=5.38)celestial.launch(f);
 if(t>=8)finishEntry();
 else if(lastInk<0||lastInk>t||t>6.03&&t-lastInk>.03){
  lastInk=t;greeting()
 }
}
