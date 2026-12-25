const letterFamily='"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC",serif';
const scriptFamily='Vibes, "Apple Chancery","Times New Roman",serif';
const uiFamily='-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif';
const cardWish=()=>work.profile.wishOn?((work.who?work.who+'，':'')+work.wish):'';
const caption=()=>work.profile.titleOn?work.profile.titleContent:'';
const describeCard=()=>[names[work.mode],caption(),work.profile.show?work.profile.nick:'',cardWish()].filter(Boolean).join(' · ');
let segmentText=null;try{if(typeof Intl!=='undefined'&&Intl.Segmenter)segmentText=new Intl.Segmenter('zh',{granularity:'grapheme'})}catch{}
const letters=s=>segmentText?Array.from(segmentText.segment(s),r=>r.segment):Array.from(s);
function splitText(c,text,width,size,spacing){
 if(!text)return [];
 c.font=size+'px '+letterFamily;
 const glyphs=letters(text),n=glyphs.length;
 const closes=/^[，。、；：！？…）》」』】〕〉”’％～,.!?:;%\)\]\}]/;
 const opens=/^[（《「『【〔〈“‘\(\[\{]/;
 // Global line breaking. No rebalancing pass that can split a quote pair.
 const costs=new Float64Array(n+1).fill(Infinity),next=new Uint16Array(n);
 const prefix=[0],ascii=/[A-Za-z0-9]/;
 for(const ch of glyphs)prefix.push(prefix[prefix.length-1]+c.measureText(ch).width+spacing);
 costs[n]=0;
 for(let i=n-1;i>=0;--i){
  for(let j=i+1;j<=n;++j){
   const rest=width-(prefix[j]-prefix[i]-spacing);
   if(j<n&&(closes.test(glyphs[j])||opens.test(glyphs[j-1])))continue;
   if(rest<0&&next[i])break;
   const word=j<n&&ascii.test(glyphs[j])&&ascii.test(glyphs[j-1]);
   const natural=j===n||/[，。！？、；：…,.!?:;”’》）]/u.test(glyphs[j-1]);
   const score=costs[j]+width*width*(natural?1:1.08)+rest*rest*(rest<0?8:1)+(word?.38*width*width:0)
    +(j<n&&/\s/.test(glyphs[j])?.18*width*width:0);
   if(score<costs[i]){costs[i]=score;next[i]=j}
   if(rest<0)break
  }
 }
 const rows=[];
 for(let i=0;i<n;){const end=next[i]||n;rows.push(glyphs.slice(i,end).join(''));i=end}
 return rows
}
function composition(w,h,top,bot){
 const preview=document.body.classList.contains('editing'),portrait=w/h<.99||w<520&&h>=w,short=h<540&&!portrait,thin=h<680&&portrait;
 const visibleH=h-bot-top,offset=portrait?0:clamp((w/h-1)*.045,0,.035);
 const cx=w*(portrait?.5:.337+offset),tx=w*(portrait?.5:.739+offset*.31);
 const span=portrait?min(w*.858,572):min(w*.374,h*.69);
 const c=words.getContext('2d');
 let title=portrait?min(span*.185,h*.065):min(span*.201,h*.115);
 const heading=caption(),face=/[\u2e80-\u9fff]/u.test(heading)?letterFamily:scriptFamily;
 c.font=title+'px '+face;
 title=heading?title*min(1,span*.99/max(1,c.measureText(heading).width)):0;
 const av=portrait?clamp(h*.048,thin?26:36,49):clamp(w*.041,short?24:43,h*.102);
 const nick=portrait?clamp(av*.437,14,21):clamp(av*.41,14,26);
 let size=portrait?clamp(h*.0183,12,19):clamp(w*.0139,short?10:15,23);
 const space=portrait?1.45:2.4;
 let rows=splitText(c,cardWish(),span*.97,size,space);
 while(rows.length>(portrait?2:3)&&size>11){size--;rows=splitText(c,cardWish(),span*.97,size,space)}
 const line=size*(portrait?1.42:1.63);
 const beforeAv=title?title*.64+(portrait?max(5,h*.009):max(9,h*.017)):0;
 const info=work.profile.show?av+(portrait?10:av*.4):0;
 const after=beforeAv+info+line*rows.length;
 const titleY=portrait?top+(preview?10:thin?42:51)+title*.65:max(top+title*.56,top+(h-bot-top)*.475-(after-title*.61)*.5);
 const ringY=titleY+beforeAv+av*.5,textY=titleY+beforeAv+info+line*.42;
  const showCopy=Boolean(title||work.profile.show||rows.length);
 const start=portrait?titleY+after+clamp(visibleH*.058,14,48):top+max(h*.088,preview?17:short?36:58);
 const end=h-bot-(portrait?max(21,h*.032):max(h*.064,preview?15:short?16:36));
 const scale=max(65,min((end-start)/1.118,w*(portrait?.989:.611)));
 const cy=(start+end)*.5-.074*scale;
 return {portrait,short,title,face,ty:titleY,tx,span,av,nick,ringY,textY,size,space,line,rows,cx:showCopy?cx:w/2,cy,scale,base:cy+.619*scale}
}
let cameo;
function medallion(){
 if(cameo)return cameo;
 const n=240,c=scratch(n,n),q=c.getContext('2d'),r=random(5143);
 const g=q.createLinearGradient(0,0,n*.4,n);
 for(const [a,b] of [[0,'#0b1741'],[.31,'#4774c2'],[.53,'#d6e9fa'],[.65,'#8fd2db'],[1,'#123169']])g.addColorStop(a,b);
 q.fillStyle=g;q.fillRect(0,0,n,n);
 aura(q,164,75,70,69,'#f8e0c8',.55);q.fillStyle='#fffbe9';q.beginPath();q.arc(158,71,24,0,2*PI);q.fill();
 for(let i=0;i<83;i++){q.globalAlpha=r()*.75;q.fillRect(r()*n,r()*106,2,2)}q.globalAlpha=1;
 for(let j=0;j<3;j++){
  q.fillStyle=['#94b5d9','#4774a7','#172e62'][j];
  q.beginPath();q.moveTo(0,n);
  for(let x=0;x<=n;x+=2){
   const h=146+j*22-abs(x-n*.56)*.39+sin(x/26+j*2)*12+sin(x/11+j*4)*6-r()**2*9;
   q.lineTo(x,h);
  }
  q.lineTo(n,n);q.fill();
 }
 for(let i=0;i<29;i++){
  const x=r()*n,h=18+r()*66+(x<85?24:0),y=204+r()*37;
  q.fillStyle='#0e1f43';
  for(let j=0;j<6;j++){const d=h*(.039+j*.023),a=y-h+j*h*.124;q.beginPath();q.moveTo(x,a);q.lineTo(x+d,a+h*.39);q.lineTo(x-d,a+h*.39);q.fill()}
 }
 return cameo=c
}
function drawAvatar(c,x,y,d,ring=true){
 const img=work.media.avatar||medallion();
 c.save();c.translate(x-d/2,y-d/2);
 c.beginPath();c.arc(d/2,d/2,d/2,0,PI*2);
 if(ring){c.strokeStyle='#e6f6ffbf';c.lineWidth=3;c.stroke()}
 c.clip();
 c.drawImage(img,...(work.media.avatar?coverRect(img,d,d,work.profile.avatarZ/100,work.profile.avatarX,work.profile.avatarY):[0,0,d,d]));
 c.restore()
}
function writeCard(c,sec=8,model=state){
 const {portrait,tx:x,ty,title,span,av,ringY,nick,textY,rows,size,space,line}=model;
 const tone=work.profile.ink||palettes[work.theme][5];
 c.save();c.textAlign='center';c.textBaseline='middle';c.fillStyle=tone;
 c.shadowColor='#00081ce0';c.shadowBlur=11;c.shadowOffsetY=2;
 c.globalAlpha=rise(sec,6.03,7.18);
 if(title){c.font=title+'px '+model.face;c.fillText(caption(),x,ty+title*.08,span)}
 c.shadowBlur=0;c.shadowOffsetY=0;
 if(work.profile.show){
  c.globalAlpha=rise(sec,6.47,7.57);
  const q=work.profile.nick;
  c.font='500 '+nick+'px '+uiFamily;
  const gap=av*.345,t=max(0,min(span-av-gap,c.measureText(q).width)),left=x-(av+(q?t+gap:0))/2;
  drawAvatar(c,left+av/2,ringY,av);
  c.shadowBlur=7;c.fillText(q,left+av+gap+t/2,ringY+nick*.024,max(1,t))
 }
 c.font=size+'px '+letterFamily;
 c.shadowBlur=6;c.globalAlpha=.96*rise(sec,6.88,8);
 rows.forEach((s,i)=>{
  const row=letters(s),width=row.reduce((a,v)=>a+c.measureText(v).width+space,0)-space;
  c.save();c.translate(x,0);c.scale(min(1,span/max(1,width)),1);
  let px=-width/2;
  for(const ch of row){
   const width=c.measureText(ch).width;c.fillText(ch,px+width/2,textY+i*line);px+=width+space
  }
  c.restore()
 });
 if(!portrait&&rows.length){
  const y=textY+(rows.length-1)*line+max(19,av*.73);c.translate(x,y);
  for(const sign of [-1,1]){
   const d=span*.174*sign,gradient=c.createLinearGradient(0,0,d,0);gradient.addColorStop(0,tone+'83');gradient.addColorStop(1,tone+'00');c.fillStyle=gradient;c.fillRect(sign*12,0,d,.7)
  }
  c.fillStyle=tone;c.globalAlpha=.8*rise(sec,6.88,8);
  c.beginPath();c.moveTo(0,-6);c.quadraticCurveTo(.5,-.7,4.5,0);c.quadraticCurveTo(.5,.7,0,6);c.quadraticCurveTo(-.5,.7,-4.5,0);c.quadraticCurveTo(-.5,-.7,0,-6);c.fill()
 }
 c.restore()
}
function greeting(){
 const {w,h}=state;if(!w)return;
 const c=ctxFor(words,min(max(devicePixelRatio,1.8),2.65,3200/max(w,h)));
 writeCard(c,state.birth);const text=describeCard();if($('#spoken').textContent!==text)$('#spoken').textContent=text;
}
