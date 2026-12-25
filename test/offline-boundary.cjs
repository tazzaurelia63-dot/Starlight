// Build-only checks. No local user files or live service calls.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const off=fs.readFileSync('dist/offline-copy.txt','utf8');
const html=off.replace(/<script>[\s\S]*?<\/script>/g,'').replace(/<style[^>]*>[\s\S]*?<\/style>/g,'');
assert(!/<script|\s(?:src|srcset|poster|href)=["'](?!data:)/i.test(html));
assert(off.includes("connect-src 'none'")&&off.includes("worker-src 'none'"));
assert(off.includes('data:font/woff2;base64,')&&off.includes('data:image/webp;base64,'));
assert(!/\b(?:WebSocket|EventSource|XMLHttpRequest|sendBeacon)\b|\b(?:fetch|import|Worker)\s*\(|@import |url\(\s*["']?https?:/.test(off));
const sources=Array.from(off.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1]);
assert.equal(sources.length,3);
for(const s of sources){
 const hash=createHash('sha256').update(s).digest('base64');
 assert(off.includes("'sha256-"+hash+"'"));new vm.Script(s)
}
const boot=sources[0];
const field={},timers=new Map(),events={},actions=[];
let seq=0;
const document={documentElement:{setAttribute(k,v){field[k]=v}},getElementById:k=>field[k]||(field[k]={}),addEventListener(k,cb){events[k]=cb}};
const window={addEventListener(k,cb){events[k]=cb},requestAnimationFrame:()=>1,cancelAnimationFrame(){}};
const location=new URL('file:///example/Starlight.html');
location.replace=s=>actions.push(s);location.reload=()=>actions.push('reload');
const ctx={location,document,window,URL,Element:function(){},history:{get state(){throw Error('Denied')}},
 setTimeout:(fn,ms)=>{timers.set(++seq,{fn,ms});return seq},clearTimeout:id=>timers.delete(id)};
vm.runInNewContext(boot,ctx);
events.DOMContentLoaded();
assert.equal(field['data-start'],'running');
let recovered=0;window.starBoot.recover=()=>recovered++;
function advance(ms){
 const pair=Array.from(timers).find(([key,t])=>t.ms===ms);
 assert(pair);timers.delete(pair[0]);pair[1].fn()
}
document.hidden=true;events.visibilitychange();assert.equal(timers.size,0);
document.hidden=false;events.visibilitychange();
advance(4600);assert.equal(recovered,1);advance(2400);assert.equal(field['data-start'],'help');
assert.equal(timers.size,0);field.liteBoot.onclick();assert.equal(actions[0],'file:///example/Starlight.html?sl-lite=1');
window.starBoot.ready();assert.equal(field['data-start'],'ready');
window.starBoot.fail('simulated frame error');assert.equal(field['data-start'],'help');
console.log('Standalone resources, CSP hashes, simulated file URL / blocked history, startup watchdog, hidden suspend, restore and retry passed.');
