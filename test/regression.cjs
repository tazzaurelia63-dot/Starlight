'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=n=>fs.readFileSync('src/'+n+'.js','utf8');
const {splitText,letters,normalizeCardInput,readEmbeddedCard}=vm.runInNewContext([read('identity'),read('gift'),read('restore'),';({splitText,letters,normalizeCardInput,readEmbeddedCard})'].join('\n'),{});
const c={measureText(s){return {width:s.charCodeAt(0)<128?7.5:15}}};
let n=0;
for(const str of ['小满，愿落雪的每个夜晚，都有灯火等你回家。','冬日来信，祝你圣诞快乐！','“下雪啦！”明天又会是快乐的一天。','雪，落在《西风颂》的书页上。','松树下的礼物（给你）收到了吗？','The snow is falling, and I am here.','今天有雪👨‍👩‍👦，今晚要记得看星星✨。','晚安，愿你这一年平安喜乐、所遇皆温柔。🏔️','hello world 🎁🎄' ]){
 for(let width=48;width<=512;width+=2){
  const lines=splitText(c,str,width,15,1.45);
  assert.equal(lines.join(''),str);
  assert(lines.every(l=>!/^[，。！、？）》”!,.\u200d\ufe0f]/u.test(l)&&!/[（《“\u200d]$/u.test(l)),lines);
  n++
 }
}
assert.equal(letters('👨‍👩‍👦').length,1);
const s='#s4'+'a'.repeat(69)+'x';
for(const x of [s,'https://example.org/'+s+'?from=chat',encodeURIComponent(s)+'。',s+'#wechat_redirect',s.slice(0,17)+'\n\u200b'+s.slice(17)])assert.equal(normalizeCardInput(x),s);
assert.notEqual(normalizeCardInput(s.slice(0,-5)),s);
assert.equal(normalizeCardInput('#t=1&wish=%E9%9B%AA'),'#t=1&wish=%E9%9B%AA');
const malformed="const fileGift='not-a-card';",marker="const fileGift='#gift4.3.a...z';";
assert.throws(()=>readEmbeddedCard(malformed));assert.throws(()=>readEmbeddedCard(marker+marker));
assert.throws(()=>readEmbeddedCard('a'.repeat(4800001)));
assert.equal(readEmbeddedCard('<script>throw Error()</script>'+marker),'#gift4.3.a...z');
const online=fs.readFileSync('dist/index.html','utf8'),offline=fs.readFileSync('dist/offline-copy.txt','utf8');
assert(online.includes('data')&&online.includes('capturePreview')&&online.includes('normalizeCardInput'));
assert(!offline.includes('fetch(')&&!offline.includes('chatgpt.site'));
assert(offline.includes('readEmbeddedCard(')&&offline.includes('attachImport('));
assert(!/innerHTML\s*=\s*(?:source|token|file|data|imported)/.test(read('restore')));
assert(!/DOMParser|eval\(|new Function|createObjectURL|document\.write|srcdoc=/.test(read('restore')));
console.log(n+' line layouts passed. Message wrapping, truncation, file handling and standalone source verified.');
