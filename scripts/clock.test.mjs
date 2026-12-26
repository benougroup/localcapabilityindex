/** Objective: Check the teaching clock at hour and day boundaries in both directions.
 * Expected output: A failing assertion for a wrong clock reading, day or timeline endpoint.
 * Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CLOCK
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const clock=vm.createContext({});
vm.runInContext(fs.readFileSync(new URL('../assets/teaching.js',import.meta.url),'utf8'),clock);
const {clock24,clockDay,clockOrigin,clockRulers}=clock;

for(const [minute,day,reading] of [
 [-1440,'Yesterday','00:00'],[-1,'Yesterday','23:59'],[0,'Today','00:00'],
 [455,'Today','07:35'],[479,'Today','07:59'],[480,'Today','08:00'],
 [720,'Today','12:00'],[1320,'Today','22:00'],[1439,'Today','23:59'],
 [1440,'Tomorrow','00:00'],[1441,'Tomorrow','00:01']
]){
 assert.equal(clock24(minute),reading);
 assert.equal(clockDay(Math.floor(minute/1440)),day);
}

// At the last tick the same instant can be read as the start of the next window.
for(const span of [60,1440]){
 for(const end of [-1440,0,1440,2880]){
  assert.equal(clockOrigin(end-1,span,false),end-span);
  assert.equal(clockOrigin(end,span,true),end-span);
  assert.equal(clockOrigin(end,span,false),end);
  assert.equal(clockOrigin(end+1,span,false),end);
 }
}
assert.equal(clockOrigin(480,60,true),420);
assert.equal(clockOrigin(480,1440,true),0);

for(const [mode,lengths] of [['day',[1440]],['halves',[720,720]],['minutes',[60]]]){
 const markup=clockRulers(mode);
 assert.deepEqual([...markup.matchAll(/max="(\d+)"/g)].map(m=>Number(m[1])),lengths);
}
assert.match(clockRulers('halves'),/data-offset="720"/);
console.log('PASS · Teaching clock readings, day changes and timeline endpoints.');
