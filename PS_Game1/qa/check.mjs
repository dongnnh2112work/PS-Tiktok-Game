import fs from 'node:fs';
import assert from 'node:assert/strict';
const config=JSON.parse(fs.readFileSync('config/game.json','utf8'));
const cases=fs.readFileSync('qa/cases.csv','utf8').trim().split(/\r?\n/).slice(1);
for(const row of cases){
 const [id,target,type,sentence,first,keyword]=row.split(',');
 const tokens=sentence.normalize('NFC').toLowerCase().match(/\p{L}+/gu)??[];
 assert.equal(Number(tokens[0]?.[0].toUpperCase()===target),+first,id);
 assert.equal(Number(tokens.some(t=>config.keywords[target].includes(t))),+keyword,id);
}
for(const [t,expected] of [[0,0],[4.999,0],[5,1],[9.999,1],[10,2],[14.999,2],[15,3],[18,3]]){
 assert.equal(Math.min(3,Math.floor(t/config.roundSec)),expected);
}
for(const s of JSON.parse(fs.readFileSync('manifest.json'))){
 const data=fs.readFileSync('assets/'+s.file);
 assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20),data.length],[s.width,s.height,s.bytes]);
}
console.log('PASS: asset sizes, timer boundaries and '+cases.length+' text fixtures. No microphone or native runtime tested.');
