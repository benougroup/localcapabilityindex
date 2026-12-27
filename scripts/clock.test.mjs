/** Objective: Check the linked teaching clocks, hour and day crossings, and school schedule.
 * Expected output: A failing assertion for a wrong time, boundary, activity or control.
 * Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CLOCK
 * Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ROUTINE
 * Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-DAYLINE
 * Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-JUMPS
 * Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-CARRY
 * Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-HOURFIRST
 * Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-PAST
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const clock=vm.createContext({act:()=>'',link:()=>''});
vm.runInContext(fs.readFileSync(new URL('../assets/lessons.js',import.meta.url),'utf8'),clock);
vm.runInContext(fs.readFileSync(new URL('../assets/teaching.js',import.meta.url),'utf8'),clock);
const {clock24,clockDay,clockOrigin,clockRulers,firstClockDay,clockSelection,schoolActivity,dial}=clock;

for(const [minute,spoken] of [
 [0,'twelve o’clock'],[1,'one minute past twelve'],[72,'twelve minutes past one'],
 [75,'a quarter past one'],[90,'half past one'],[91,'twenty-nine minutes to two'],
 [105,'a quarter to two'],[108,'twelve minutes to two'],[719,'one minute to twelve'],
 [720,'twelve o’clock'],[765,'a quarter to one'],[1439,'one minute to twelve'],
 [1440,'twelve o’clock'],[-1,'one minute to twelve']
])assert.equal(clock.clockPhrase(minute).phrase,spoken);
for(let minute=0;minute<1440;minute++){
 const {count,hour,to}=clock.clockPhrase(minute);
 assert.ok(count>=0&&count<=30&&hour>=1&&hour<=12);
 assert.equal((hour*60+(to?-count:count))%720,minute%720);
}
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

// Round-trip every minute of yesterday, today and tomorrow, including negative time.
for(let minute=-1440;minute<2880;minute++){
 const day=Math.floor(minute/1440),first=firstClockDay(day);
 assert.equal(first,-1);
 const hour=Math.floor(minute/60);
 assert.equal(clockSelection('hour',hour-first*24,first*1440,minute),minute);
 assert.equal(clockSelection('minute',minute-hour*60,60*hour,minute),minute);
}
assert.equal(clockSelection('hour',48,-1440,1439),1499);
assert.equal(clockSelection('minute',60,1380,1439),1440);
assert.equal(clockSelection('minute',60,-60,-1),0);
assert.equal(firstClockDay(-2),-2);
assert.equal(firstClockDay(2),0);
assert.deepEqual([...clockRulers().matchAll(/max="(\d+)"/g)].map(m=>Number(m[1])),[72,60]);
assert.match(dial(0,false,'hour'),/00 \/ 24/);
assert.match(dial(0,false,'minute'),/00 \/ 60/);
assert.equal(vm.runInContext('readTime(1440)',clock),'12:00 a.m.');
assert.equal(vm.runInContext('readTime(720)',clock),'12:00 p.m.');
assert.equal(vm.runInContext('readTime(1140)',clock),'7:00 p.m.');

for(const [minute,activity] of [
 [0,'Midnight'],[454,'Sleeping'],[455,'Wake up'],[510,'Go to school'],[511,'At school'],
 [720,'Noon'],[899,'At school'],[900,'Leave school'],[960,'Tutorial'],[1019,'Tutorial'],
 [1020,'Tutorial ends'],[1080,'Shower'],[1140,'Dinner'],[1200,'Homework'],
 [1259,'Homework'],[1260,'Homework ends'],[1320,'Bedtime'],[1439,'Sleeping']
]){
 for(const offset of [-1440,0,1440])assert.equal(schoolActivity(minute+offset)[1],activity);
}
const {schoolPosition,schoolTimeline}=clock;
for(const m of [-241,1921])assert.equal(schoolPosition(m),null);
for(let m=-240;m<=1920;m++)assert.ok(Math.abs(schoolPosition(m)-(m+240)/21.6)<1e-10);
const ruler=schoolTimeline();
assert.deepEqual([...ruler.matchAll(/data-hour-at="(-?\d+)"/g)].map(m=>+m[1]),Array.from({length:37},(_,i)=>60*(i-4)));
assert.match(ruler,/Today 00:00, 12:00 a.m./);
assert.match(ruler,/Today 12:00, 12:00 p.m./);
assert.match(ruler,/Tomorrow 00:00, 12:00 a.m./);
console.log('PASS · 36-hour timeline, linked clocks, 4,320 minute selections, both bars and school-day activities.');

const {timeJumps,jumpExample}=clock;
assert.deepEqual([...timeJumps(705,795)],[705,720,780,795]);
assert.deepEqual([...timeJumps(795,705)],[795,780,720,705]);
assert.deepEqual([...timeJumps(585,610)],[585,600,610]);
assert.deepEqual([...timeJumps(585,595)],[585,595]);
assert.deepEqual([...timeJumps(600,600)],[600]);
for(const start of [0,5,59,60,455,705,720,795,1320,1439]){
 for(let span=0;span<=1440;span++){
  const end=(start+span)%1440;
  for(const mode of ['end','start','length']){
   const ex=jumpExample(mode,start,end,span);
   assert.equal(ex.end-ex.start,span);
   assert.equal(clock24(ex.start),clock24(start));
   assert.equal(clock24(ex.end),clock24(end));
   const result=ex.hours*60+ex.mins;
   assert.equal(mode==='length'?result:result%1440,mode==='end'?end:mode==='start'?start:span);
   assert.ok(ex.mins>=0&&ex.mins<60);
  }
  for(const back of [false,true]){
   const route=clock.hoursFirst(start,start+span,back);
   const from=back?start+span:start;
   assert.equal(route[0],from);
   assert.equal(route.at(-1),back?start:start+span);
   if(span>=60)assert.equal(route[1],from+(back?-1:1)*60*Math.floor(span/60));
   assert.equal(route.length,1+Number(span>=60)+Number(span%60!==0));
  }
  const jumps=[...timeJumps(start,start+span)];
  const group=clock.jumpGroups(jumps.slice(1).map((v,i)=>v-jumps[i]));
  assert.equal(group.whole+group.extra,Math.floor(span/60));
  assert.equal(group.left,span%60);
  assert.equal(group.extra,Number(group.minutes>=60));
  assert.ok(jumps.length<=4);
  assert.equal(jumps[0],start);
  assert.equal(jumps.at(-1),start+span);
  assert.ok(jumps.slice(1,-1).every(n=>n%60===0));
  assert.ok(jumps.slice(1).every((v,i)=>v>jumps[i]));
 }
}
console.log('PASS · three time modes, whole-hour cuts and regrouping from zero to 24 hours.');

assert.deepEqual([...timeJumps(785,995)],[785,840,960,995]);
const example=clock.elapsedWorking([55,120,35]);
assert.match(example,/55 \+ 35 = 90 min/);
assert.match(example,/90 − 60 = 30 min/);
assert.match(example,/2 h \+ .*1 h.* = 3 h/);
assert.match(example,/3 h 30 min/);
assert.doesNotMatch(clock.elapsedWorking([55,120,4]),/carry-hour/);
assert.match(clock.elapsedWorking([55,120,5]),/60 min = 1 h/);
console.log('PASS · the timeline and carried minutes agree for all 14,410 durations.');

const picture=clock.minutePicture([55,120,35],'length',785);
assert.match(picture,/Take 5 min/);
assert.match(picture,/All 210 min = 3 h 30 min/);
assert.equal(picture.match(/class="old-hour"/g).length,2);
assert.equal(picture.match(/class="new-hour"/g).length,2);
assert.match(clock.minutePicture([55,5],'length',785),/60 min = 1 h/);
assert.doesNotMatch(clock.minutePicture([55,4],'length',785),/class="new-hour"/);
assert.equal(clock.minutePicture([],'length',785),'');

assert.deepEqual([...timeJumps(645,735)],[645,660,720,735]);
assert.deepEqual([...clock.hoursFirst(645,735,false)],[645,705,735]);
assert.deepEqual([...clock.hoursFirst(-15,75,true)],[75,15,-15]);
assert.equal(clock.jumpTerms(90).join(' + '),'1 hour + 30 min');
assert.equal(clock.jumpTerms(0).join(' + '),'0 min');
assert.match(picture,/13:05.*16:05.*16:35/s);
console.log('PASS · forward and backward hours-first routes over 14,410 intervals.');

const twoQuarters=clock.minutePicture([15,60,15],'length',645);
assert.equal(twoQuarters.match(/class="first-bit"/g).length,1);
assert.equal(twoQuarters.match(/class="second-bit"/g).length,1);
assert.equal(twoQuarters.match(/class="minute-result"/g).length,2);
assert.match(picture,/class="minute-result"/);
