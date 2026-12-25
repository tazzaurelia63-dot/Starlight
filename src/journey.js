// Santa’s Starlight Journey. Draw on the existing sky layer, behind the tree.
// Local units are the length of a small antler tine. No images, timer or audio.
function makeJourney(rand=Math.random){
 const {sin,cos,min,max,PI}=Math;
 let due=60+rand()*60,start=-1,manual=false,span=12,side=1,phase=0,level=0;
 let dust=null;
 function reset(t){start=-1;manual=false;due=t+60+rand()*60}
 function launch(t,preview=false){
  start=t;manual=preview;span=preview?11:12+rand()*3;
  side=preview?1:rand()<.5?1:-1;phase=rand()*6.28;
  due=t+60+rand()*60
 }
 function update(t,allowed,quality){
  level=quality;
  if(!allowed||(!manual&&quality<1)){
   if(start>=0||t>=due)reset(t);
   return false
  }
  if(start>=0&&t>=start+span){start=-1;manual=false}
  if(start<0&&quality>0&&t>=due)launch(t);
  return start>=0
 }
 function point(c,x,y,r){
  c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()
 }
 function hoof(c,x,y,sign,g){
  // Upper leg and folded lower leg use different phases, with a moving knee.
  const s=sin(g),k=cos(g),h=x+4.1*s+sign*1.2,v=y+4.4+1.4*k;
  c.moveTo(x,y);c.lineTo(h,v);
  c.lineTo(h+4.4*s-1.45*k-1.6,v+2.3+1.9*k)
 }
 function deer(c,t,i){
  const k=t*5.8+i*1.35,y=1.28*sin(k*2+.36);
  c.save();c.translate(0,y);c.rotate(-.104+.052*sin(k));
  c.lineCap='round';c.lineJoin='round';
  c.strokeStyle='#bb9263';c.lineWidth=.91;
  c.beginPath();hoof(c,-7,1,-1,k+.95);hoof(c,6,1,1,k+3.83);c.stroke();
  c.strokeStyle='#ffdc91';c.lineWidth=1.1;
  c.beginPath();hoof(c,-6,1,-1,k);hoof(c,5,1,1,k+3.12);c.stroke();
  c.lineWidth=.68;c.fillStyle='#171a2a';
  c.beginPath();c.moveTo(-9,-2);c.lineTo(-12,-5);c.lineTo(-8,-4);
  c.bezierCurveTo(-4,-6,1,-2,6,-5);c.lineTo(10,-11);c.lineTo(9,-14);
  c.lineTo(12,-12);c.lineTo(17,-10.5);c.lineTo(16.7,-9);
  c.lineTo(13,-9);c.lineTo(10,-3);c.quadraticCurveTo(9,3,4,3);
  c.quadraticCurveTo(0,2,-4,2);c.bezierCurveTo(-9,6,-11,1,-9,-2);c.closePath();c.fill();c.stroke();
  c.beginPath();c.moveTo(12,-12);c.bezierCurveTo(11,-16,5,-13,4,-20);
  c.moveTo(8,-15.7);c.lineTo(8,-19);c.moveTo(6,-16.7);c.lineTo(2,-17.8);
  c.moveTo(11,-13);c.lineTo(12,-17);c.lineTo(10,-19);
  c.moveTo(12,-16);c.lineTo(14,-18);c.moveTo(8,-8);c.lineTo(12,-6);
  c.stroke();c.fillStyle='#ffedbb';point(c,10,-5,1.15);point(c,17,-10,.85);
  c.restore()
 }
 function sleigh(c,t){
  c.save();c.translate(0,1.1*sin(t*2));c.lineJoin='round';
  c.fillStyle='#241b31';c.strokeStyle='#ffda91';c.lineWidth=.9;
  // Draw the gift sack, rider, windblown cap and a curved metal runner.
  c.beginPath();c.moveTo(-19,1);c.quadraticCurveTo(-24,-8,-13,-11);
  c.lineTo(-16,-15);c.lineTo(-9,-14);c.lineTo(-11,-11);c.quadraticCurveTo(-5,-10,-3,-6);
  c.quadraticCurveTo(-3,-11,1,-13);c.lineTo(-2,-17);c.lineTo(1,-21);
  c.lineTo(6,-20);c.lineTo(8,-15);c.lineTo(5,-12);c.lineTo(11,-7);
  c.lineTo(16,-9);c.lineTo(16,-6);c.lineTo(9,-4);c.lineTo(6,-6);c.lineTo(9,0);
  c.closePath();c.fill();c.stroke();
  c.beginPath();c.moveTo(-2,-18);c.quadraticCurveTo(-5,-22,-10,-19);
  c.quadraticCurveTo(-1,-26,5,-21);c.lineTo(7,-19);c.closePath();c.fill();c.stroke();
  c.fillStyle='#ffe9af';point(c,-10,-18.5,1.35);
  c.beginPath();c.moveTo(7,-16);c.quadraticCurveTo(9,-14,10,-10);c.quadraticCurveTo(3,-11,3,-15);c.fill();
  c.fillStyle='#342032';c.lineWidth=1.15;c.beginPath();c.moveTo(-25,-7);
  c.bezierCurveTo(-17,-4,-4,4,15,-1);c.lineTo(19,-6);c.quadraticCurveTo(19,7,9,7);
  c.lineTo(-13,7);c.quadraticCurveTo(-20,6,-25,-7);c.closePath();c.fill();c.stroke();
  c.beginPath();c.moveTo(-22,11);c.lineTo(12,11);c.bezierCurveTo(29,11,26,-3,22,2);
  c.moveTo(-12,7);c.lineTo(-15,11);c.moveTo(9,7);c.lineTo(12,11);c.stroke();
  c.fillStyle='#fff4cc';for(let i=-14;i<15;i+=7)point(c,i,3,.87);
  c.restore()
 }
 function draw(c,f){
  const t=f.time-start,u=t/span,q=clamp(u),w=f.w,h=f.h;
  const small=w<640||h<500,count=small||level<1?2:3;
  const size=min(small?.99:1.45,max(.69,min(w/436,h/478)));
  const reach=56+(count-1)*41,center=reach/2;
  // Perspective projection, slightly closer at the centre of the sweep.
  const arc=sin(q*PI),z=-1.61+1.31*arc+.17*sin(phase+q*5);
  const d=4.6/(4.6-z),s=d*size,travel=side*(q-.5)*(w+size*(reach+114));
  const x=.5*w+travel*d/.85;
  const head=h>w?min(.44*h,max(.255*h,f.cy-.392*f.scale)):max(78,h*.136);
  const y=head+min(52,h*.067)*(1-arc)+h*.014*sin(q*6.1+phase);
  const alpha=rise(q,.008,.13)*(1-rise(q,.87,.999))*(1-.44*(1-rise(Math.abs(x-f.cx),0,s*(reach*.63+18))));
  if(alpha<.002)return;
  c.save();c.translate(x,y);c.scale(s*side,s);
  c.rotate(-.103*cos(q*PI)+.036*cos(6*q+phase));c.translate(-center,0);
  if(!dust){
   dust=new Float32Array(128*4);
   for(let i=0;i<dust.length;i++)dust[i]=rand()
  }
  c.globalCompositeOperation='lighter';
  c.fillStyle='#ffd389';
  const n=level<1?32:level<2?68:128;
  for(let i=0;i<n*4;i+=4){
   const age=(dust[i]+t*.66)%1,dist=105*age;
   const px=-15-dist+(dust[i+1]-.5)*7,py=6+age*(9+18*(dust[i+2]-.5))+4*sin(age*4+t*2)*age;
   const width=(.48+1.42*dust[i+3])*(1-.6*age);
   c.globalAlpha=alpha*(1-age)**1.4*(.49+.44*sin(t*4+i));
   c.fillRect(px,py,width,width)
  }
  c.globalAlpha=alpha*.68;c.strokeStyle='#ffd17d';c.lineWidth=.76;
  c.beginPath();c.moveTo(16,-7);c.quadraticCurveTo(35,1,57,-6);
  for(let i=1;i<count;i++)c.quadraticCurveTo(36+41*i,-1-i*3,57+41*i,-6-i*3);
  c.stroke();
  c.globalCompositeOperation='source-over';c.globalAlpha=alpha*.94;sleigh(c,t);
  for(let i=0;i<count;i++){c.save();c.translate(49+i*41,-i*3);deer(c,t,i);c.restore()}
  c.globalCompositeOperation='lighter';c.fillStyle='#ffe9a6';
  for(let i=0;i<8+count*6;i++){
   const p=dust[i*4+1]*(reach+39)-22;
   const v=(dust[i*4+2]-.5)*16-5*p/reach;
   c.globalAlpha=alpha*(.4+.4*sin(i+2.8*t));c.fillRect(p,v,1.3,1.3)
  }
  c.globalAlpha=alpha*.82;c.fillRect(reach+5,-10-(count-1)*3,9,.68);c.fillRect(reach+9,-13-(count-1)*3,.68,7);
  c.restore()
 }
 return {update,draw,reset,preview:t=>launch(t,true)}
}
