// Original procedural landscapes for QA. No uploaded or external images.
const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs');
function dusk(i){
 const w=600,h=480,c=createCanvas(w,h),q=c.getContext('2d'),hue=[203,320,155,252,23,193,217,349,234,137,290,14][i];
 let s=2983*i+5701;const rnd=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
 const g=q.createLinearGradient(0,0,0,h);
 for(const [u,k,b] of [[0,hue,31],[.42,hue+10,67],[.69,33,86],[.71,hue,67],[1,hue-6,33]])g.addColorStop(u,'hsl('+k+',57%,'+b+'%)');
 q.fillStyle=g;q.fillRect(0,0,w,h);q.fillStyle='#fff5dc';
 const cx=150+rnd()*295;
 q.beginPath();q.arc(cx,137+rnd()*50,39+rnd()*35,0,Math.PI*2);q.fill();
 for(let j=0;j<102;j++)q.fillRect(rnd()*600,rnd()*187,1+rnd()*1.6,2);
 for(let j=0;j<3;j++){
  const base=rnd()*10;
  q.fillStyle='hsla('+(hue-4)+',43%,'+(45-15*j)+'%,.89)';
  q.beginPath();q.moveTo(0,352);
  for(let x=0;x<=600;x+=3)q.lineTo(x,236+39*j+Math.sin(x*.016+base)*26+Math.sin(x*.033+j*.9+base)*13-37*Math.abs(x-300)/300+rnd()*7);
  q.lineTo(600,348);q.fill()
 }
 for(let j=0;j<110;j++){
  q.fillStyle=j%4?'#061e3724':'#ffeed158';
  q.fillRect(rnd()*600,348+rnd()*133,rnd()*80,1+rnd()*2)
 }
 for(let j=0;j<50;j++){q.fillStyle='#fff5de44';q.fillRect(cx-31+rnd()*42,347+rnd()*132,rnd()*39,3)}
 for(let j=0;j<13;j++){
  const x=(i%2?481:110)+rnd()*160-80,y=381+rnd()*68,h=45+rnd()*103;
  q.fillStyle='#0b1828';q.beginPath();q.moveTo(x,y-h);q.lineTo(x-h*.159,y);q.lineTo(x+h*.159,y);q.fill()
 }
 return c
}
if(require.main===module)for(let i=0;i<12;i++)fs.writeFileSync('dist/qa/s'+i+'.png',dusk(i).toBuffer('image/png'));
module.exports=dusk;
