let awakeUntil=0;
function wake(ms=440){
 if(document.hidden)return;
 const now=performance.now();awakeUntil=max(awakeUntil,now+ms);
 if(!frameId){last=0;frameId=requestAnimationFrame(animate)}
}
for(const evt of ['pointerdown','pointerup','pointercancel','keydown','wheel','input','change','click','focusin']){
 document.addEventListener(evt,()=>{if(stopMotion||paused)wake(930)},{passive:true,capture:true})
}
function afterPaint(f,t){
 if(recording)captureVideoFrame(f,t);
 if(localTrack&&playing&&t-lastAudioPaint>255){lastAudioPaint=t;musicProgress()}
 if(!frameId&&lastInk!==8&&intro===1)finishEntry()
}
