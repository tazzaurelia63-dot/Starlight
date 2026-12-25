// User-chosen local media only. Object URL, graph node and seek state stay
// outside the serializable work and are never passed to captureStream().
let localTrack=null,lastAudioPaint=-400,soundBusy=false;
const stampTime=t=>Number.isFinite(t)?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'—';
function ensureAudio(){
 if(audio)return;
 const context=new (window.AudioContext||window.webkitAudioContext)();
 audio=context;bus=context.createGain();bus.gain.value=work.profile.volume*.01;
 bus.connect(context.destination);connectMeter(context,bus)
}
function stopBells(){
 clearInterval(musicTimer);
 for(const node of voices)try{node.stop()}catch{}
 beat=0;nextNote=0;if(prism)prism.reset()
}
function clearTrack(reset=true){
 const a=localTrack;if(!a)return;
 localTrack=null;a.el.onended=a.el.onerror=a.el.onloadedmetadata=a.el.ontimeupdate=null;
 a.el.pause();a.source?.disconnect();a.el.removeAttribute('src');a.el.load();
 URL.revokeObjectURL(a.url);playing=false;
 if(audio)audio.suspend().catch(()=>{});
 if(reset){work.profile.track=0;work.profile.music=false;selectSong();persistSoon()}
 soundUI();musicProgress()
}
function pauseLocal(){if(localTrack)localTrack.el.pause()}
async function resumeLocal(){
 if(!localTrack||document.hidden)return;
 try{await Promise.all([audio.resume(),localTrack.el.play()]);if(audio.state!=='running')throw Error()}
 catch{pauseLocal();playing=false;soundUI();note('轻点音符继续播放')}
}
function musicProgress(){
 const a=localTrack,s=$('#localFileName');if(!s||!s.isConnected)return;
 const track=a?.el;
 const length=track?.duration||0,at=track?.currentTime||0;
 if(s.textContent!==(a?.label||'仅此设备可听'))s.textContent=a?.label||'仅此设备可听';
 $('#localPanel').hidden=!a;$('#defaultTune').hidden=!a;
 const bar=$('#seekTrack');
 bar.disabled=!length||!Number.isFinite(length);
 if(document.activeElement!==bar)bar.value=length>0?Math.round(at/length*1000):0;
 $('#clockTrack').textContent=stampTime(at)+' / '+stampTime(length);
 $('#loopTrack').checked=!!track?.loop;
 for(const b of all('.tracks button'))b.setAttribute('aria-pressed',!a&&Number(b.dataset.track)===work.profile.track)
}
function acceptLocal(file){
 if(!file)return;
 if(!$('#ownMusic')?.checked)return note('请确认文件可在本机使用');
 if(!file.size||file.size>80*1024*1024||!(/^audio\//i.test(file.type)||/\.(m4a|mp3|wav|ogg|opus|flac|aac|webm)$/i.test(file.name)))return note('请选择不超过 80 MiB 的音频文件');
 const el=new Audio(),url=URL.createObjectURL(file),token={el,url,label:cleanText(file.name,64),source:null};
 clearTrack(false);stopBells();playing=false;
 el.preload='metadata';el.loop=true;el.setAttribute('playsinline','');
 localTrack=token;
 el.onloadedmetadata=musicProgress;
 el.ontimeupdate=()=>{if(!playing||paused||stopMotion)musicProgress()};
 el.onended=()=>{playing=false;work.profile.music=false;persistSoon();soundUI();musicProgress()};
 el.onerror=()=>{if(localTrack===token){clearTrack(false);note('此浏览器无法读取该音频，已返回内置音乐',3700)}};
 el.src=url;musicProgress();soundUI();note('音频已在本机打开，轻点「播放音乐」')
}
function localControls(){
 return '<section class="trackBox"><div class="fxRow"><span id="localFileName"></span><button id="chooseMusic">导入本地音乐</button></div>'+
 '<input hidden type="file" accept="audio/*,.mp3,.m4a,.wav,.flac,.ogg,.aac,.opus" id="selectMusic">'+
 '<label class="checkLine"><input type="checkbox" id="ownMusic">我对所选录音和曲目有本地播放与分析权限</label>'+
 '<div id="localPanel" hidden><div class="fxRow"><span>播放进度</span><output id="clockTrack"></output></div>'+
 '<input id="seekTrack" aria-label="播放进度" type="range" min="0" max="1000" value="0"><label class="toggle">循环播放<input id="loopTrack" type="checkbox"></label></div>'+
 '<button hidden class="option" id="defaultTune">移除本地音频，恢复平安夜</button>'+
 '<p class="fine">仅限本次浏览。不上传，不随链接、互动文件或静音视频传递。收件人可播放所选的内置曲目。</p></section>'
}
function bindLocal(){
 const picker=$('#selectMusic'),own=$('#ownMusic');
 own.checked=!!localTrack;
 $('#chooseMusic').onclick=()=>{if(!own.checked){own.focus();return note('请先确认音频使用权限')}picker.click()};
 picker.onchange=()=>{acceptLocal(picker.files?.[0]);picker.value=''};
 $('#seekTrack').oninput=e=>{const el=localTrack?.el;if(el&&Number.isFinite(el.duration)){el.currentTime=el.duration*Number(e.target.value)/1000;prism?.reset();musicProgress()}};
 $('#loopTrack').onchange=e=>{if(localTrack)localTrack.el.loop=e.target.checked};
 $('#defaultTune').onclick=()=>{clearTrack();own.checked=false;musicProgress()};
 all('.tracks button').forEach((b,i)=>{b.dataset.track=i;b.addEventListener('click',()=>{if(localTrack){clearTrack(false);work.profile.track=i;selectSong();persistSoon();musicProgress()}},true)});
 musicProgress()
}
