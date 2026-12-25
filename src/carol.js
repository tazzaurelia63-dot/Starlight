// F. X. Gruber, Stille Nacht (1818), traditional melody as in Glad Tidings (1899), p. 174.
// Transposed to C, music-box timbre. Length units are sixteenths in 6/8.
const carol=[
 [67,3],[69,1],[67,2],[64,6], [67,3],[69,1],[67,2],[64,6],
 [74,4],[74,2],[71,6], [72,4],[72,2],[67,6],
 [69,4],[69,2],[72,3],[71,1],[69,2],[67,3],[69,1],[67,2],[64,6],
 [69,4],[69,2],[72,3],[71,1],[69,2],[67,3],[69,1],[67,2],[64,6],
 [74,4],[74,2],[77,3],[74,1],[71,2],[72,6],[76,6],
 [72,3],[67,1],[64,2],[67,3],[65,1],[62,2],[60,12]
];
// Theme only, upper voice, transposed down to C4. Mozart KV 265,
// Breitkopf & Härtel, Leipzig 1878, plate W.A.M. 265. No sampled recordings.
const phrase=(...p)=>p.map((m,i)=>[m,i===p.length-1?2:1]);
const twinkleA=phrase(60,60,67,67,69,69,67),twinkleB=phrase(65,65,64,64,62,62,60);
const twinkleC=phrase(67,67,65,65,64,64,62);
const twinkle=[...twinkleA,...twinkleB,...twinkleC,...twinkleC,...twinkleA,...twinkleB];
function selectSong(){
 beat=0;
 if(!audio)return;
 const now=audio.currentTime;
 for(const node of voices)try{node.stop(now+.024)}catch{}
 if(prism)prism.reset();
 nextNote=now+.08;if(playing)schedule()
}
function schedule(){
 if(!playing||!audio||document.hidden)return;
 if(nextNote<audio.currentTime)nextNote=audio.currentTime+.05;
 while(nextNote<audio.currentTime+.6){
  const song=work.profile.track?twinkle:carol;
  const [pitch,duration]=song[beat%song.length];
  bell(pitch,nextNote,.079);
  nextNote+=duration*(work.profile.track?.392:.185);beat=(beat+1)%song.length;
  if(!beat)nextNote+=2
 }
}
