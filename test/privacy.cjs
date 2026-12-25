// Inject a fake APP1 with a sentinel (no real coordinates or personal data).
// Decode through the production File > Canvas path, not an HTML string parser.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const read=n=>fs.readFileSync('src/'+n+'.js','utf8');
const app=read('app'),decode=app.slice(app.indexOf('async function photoFrom('),app.indexOf('//%gift%'));
const ctx={createImageBitmap:async file=>loadImage(Buffer.from(await file.arrayBuffer())),document:{createElement:()=>createCanvas(1,1)},min:Math.min,max:Math.max,btoa,atob};
ctx.window=ctx;ctx.setTimeout=setTimeout;ctx.clearTimeout=clearTimeout;
const {photoFrom,imageToken}=vm.runInNewContext('const scratch=(w,h)=>build(w,h);'+decode+read('gift')+';({photoFrom,imageToken})',Object.assign(ctx,{build:(w,h)=>createCanvas(Math.round(w),Math.round(h))}));
(async()=>{
 const src=require('./dusk.cjs')(2).toBuffer('image/jpeg');
 const exif=Buffer.from('Exif\0\0II*\0\x08\0\0\0\0\0\0\0\0\0QA-GPS-SENTINEL-DO-NOT-KEEP','latin1');
 const header=Buffer.from([255,225,0,exif.length+2]);
 const bytes=Buffer.concat([src.subarray(0,2),header,exif,src.subarray(2)]);
 const c=await photoFrom(new Blob([bytes],{type:'image/jpeg'}),420);
 assert.equal(c.width,420);
 for(const draft of [false,true]){
  const out=Buffer.from(imageToken(c,420,.84,60000,draft).slice(1),'base64url');
  assert(!out.includes('QA-GPS-SENTINEL-DO-NOT-KEEP'));assert(!out.includes('Exif\0\0'));
  assert.equal((await loadImage(out)).width,420)
 }
 await assert.rejects(()=>photoFrom({type:'image/jpeg',size:26*1024*1024}));
 await assert.rejects(()=>photoFrom({type:'image/svg+xml',size:450}));
 const raw=fs.readFileSync('dist/index.html','utf8');
 assert(!/QA-GPS-|#s4[a-z0-9]{4}[\w-]{65}x|#gift[34]\.\w+\.[\w.-]{100}/.test(raw));
 assert(!/\.innerHTML\s*=\s*m\.(title|note|date)/.test(read('album')));
 console.log('Raster round trip dropped synthetic EXIF and sentinel. Oversized and SVG inputs rejected. No embedded gift detected.')
})().catch(e=>{console.error(e);process.exitCode=1})
