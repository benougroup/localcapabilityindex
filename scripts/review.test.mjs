// Objective: Check syllabus links, coverage labels, activities and optional progress.
// Expected output: Every lesson has a reachable, distinct activity and an explanation.
// Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-THINK
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-DRAG

import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const ctx=vm.createContext({data:{stars:['day']}});
for(const asset of ['review-lessons','review-calendar','review-thinking','review-drag','review']){
 const src=readFileSync(new URL('../assets/'+asset+'.js',import.meta.url),'utf8');
 assert.doesNotMatch(src,/drive\.google|docs\.google|\/Users\/|https?:\/\//);
 vm.runInContext(src,ctx,{filename:asset+'.js'});
}
const books=vm.runInContext('termBooks',ctx);
const vocab=vm.runInContext('reviewVocabulary',ctx);
const ids=new Set(),counts={chinese:15,english:21,maths:22,science:10,humanities:12};
assert.equal(books.length,Object.keys(counts).length);
const diagrams=['abacus','angle','paths','groups','calendar','compass','trade','bar','sum','solids','weather','rain','tree','words','clock','duration','ruler'];
let examples=0,words=0;
for(const b of books){
 const units=ctx.unitsOf(b);
 assert.equal(units.length,counts[b.id],b.id);
 const total=units.length-Number(b.id==='maths');
 assert.ok(ctx.reviewMeter(b).includes('0 / '+total));
 if(b.id==='maths') for(let n=1;n<=19;n++)assert.equal(units[n-1].ref.split(' · ')[0],'Unit '+n);
 if(b.id==='english')assert.match(b.gap,/Grammar 12/);
 if(b.id==='humanities'){
  assert.match(b.gap,/News 10/);
  assert.equal(units.slice(-4).map(u=>u.ref).join(','),'News 6,News 7,News 8,News 9');
 }
 for(const u of units){
  const {id,activity:a}=u;
  assert.match(id,/^[a-z][a-z0-9]*$/);
  assert.ok(!ids.has(id),id);ids.add(id);
  assert.equal(ctx.reviewUrl(b,u),'teach/review/index.html?subject='+b.id+'&lesson='+id);
  assert.ok(u.title&&u.ref&&u.teach&&u.why&&u.examples.length>=2,id);
  assert.ok(!u.model||diagrams.includes(u.model),id);
  for(const [label,ex] of u.examples){assert.ok(label&&ex,id);examples++}
  assert.ok(['plan','match','order','pick'].includes(a.kind),id);
  if(a.kind==='plan'||a.kind==='match'){
   const pairs=a.parts||a.pairs;
   assert.ok(pairs.length>=2,id);
   for(const [question,answer] of pairs)assert.ok(question&&answer,id);
   assert.equal(new Set(pairs.map(p=>p[0])).size,pairs.length,id);
  }else assert.ok(a.prompt,id);
  if(a.kind==='pick')assert.ok(a.keys.length&&a.others.length,id);
  if(a.kind!=='plan'){
   const opts=a.steps||a.pairs?.map(p=>p[1])||a.keys.concat(a.others);
   assert.ok(opts.length>1&&opts.every(Boolean),id);
   assert.equal(new Set(opts).size,opts.length,id);
  }
  assert.equal(ctx.reviewed(u),false);ctx.data.review??={};ctx.data.review[id]=true;
 }
 assert.ok(ctx.reviewMeter(b).includes(total+' / '+total));
}
for(const [id,bank] of Object.entries(vocab)){
 assert.ok(ids.has(id));const entries=bank.split('|');
 assert.ok(entries.every(w=>w.trim()));words+=entries.length;
}
assert.equal(Object.keys(vocab).length,9);
assert.deepEqual(ctx.data.stars,['day']);
console.log(ids.size+' lessons, '+examples+' examples, '+words+' word cards and 5 subject checklists passed.');

const prompts=vm.runInContext('thinkCards',ctx),cycles=vm.runInContext('ideaCounts',ctx);
const startDay=ctx.schoolDay;
let cases=0;
assert.equal(Object.keys(prompts).length,ids.size);
for(const b of books)for(const u of ctx.unitsOf(b)){
 const cards=[prompts[u.id]],act=u.activity;
 if(b.id==='maths'){
  for(let t=0;t<(cycles[u.id]||3);t++){
   cards.push(ctx.mathsQuestion(u.id,t));cases++
  }
 }
 for(const card of cards){
  assert.equal(card.length,5,u.id);
  assert.ok(card.every(x=>typeof x==='string'&&x.trim()&&!/undefined|NaN/.test(x)),u.id);
  assert.notEqual(card[1],card[3],u.id);
  assert.notEqual(card[2],card[4],u.id);
 }
 assert.equal(new Set(cards.map(c=>c[0])).size,cards.length,u.id);
 for(const word of act.others||[])assert.ok(ctx.choiceHint(u,word,0,b.id==='chinese'),u.id)
}
for(const [y,m,d,endY,endM,endD,days] of [
 [2027,6,5,2027,6,10,6],[2027,6,8,2027,6,8,1],[2027,6,8,2027,6,12,5],
 [2027,3,31,2027,4,2,3],[2027,12,30,2028,1,2,4],[2028,2,28,2028,3,1,3],
 [2027,2,28,2027,3,1,2],[2028,1,1,2028,12,31,366]
]){
 const first=startDay(y,m,d),last=startDay(endY,endM,endD);
 const result=ctx.countDates(first,last);
 assert.deepEqual(ctx.countDates(last,first),result);
 assert.equal(result.days,days);
 assert.equal(result.jumps,days-1);
 for(const reverse of [true,false])for(const nights of [true,false]){
  assert.equal(ctx.calendarDiscussion(first,last,nights,reverse).length,5);
  for(let i=0;i<days;i++){
   const trail=ctx.dateTrail(first,last,reverse,nights,i);
   assert.equal(trail.split('here-day').length,2);
   assert.ok(trail.includes('here-day">\n    <b>'+ctx.dayParts(reverse?last-i:first+i).date+'</b>'));
  }
 }
}
assert.equal(ctx.mathsQuestion('dates',0)[1],'5 nights');
assert.equal(ctx.mathsQuestion('dates',1)[1],'1 day');
assert.equal(ctx.mathsQuestion('dates',2)[1],'3 days');
assert.equal(ctx.mathsQuestion('dates',3)[1],'3 nights');
for(let i=0;i<3;i++){
 const a=i+3,b=i+5;
 assert.equal(ctx.mathsQuestion('add',i)[1],Math.floor(((a-2)*10+8+(b-1)*10+5)/10)+' tens');
 assert.equal(+ctx.mathsQuestion('groups',i)[1],a*(b+1));
 assert.equal(+ctx.mathsQuestion('more',i)[1],a*b+2);
 assert.equal(+ctx.mathsQuestion('storysum',i)[1],b*2+a);
}
console.log(ids.size+' discussions and '+cases+' follow-up scenarios passed. Checked both endpoints, same date, reversed walks, month and year changes and leap days.');

const sample=Object.freeze(['hairbands','Holly’s',null,'pink.']);
assert.deepEqual(ctx.placeLessonCard(sample,'are',2),['hairbands','Holly’s','are','pink.']);
assert.deepEqual(ctx.placeLessonCard(sample,'Holly’s',0),['Holly’s','hairbands',null,'pink.']);
assert.deepEqual(ctx.placeLessonCard(sample,'hairbands',-1),[null,'Holly’s',null,'pink.']);
assert.deepEqual(ctx.placeLessonCard(sample,'are',0),['are','Holly’s',null,'pink.']);
assert.deepEqual(ctx.placeLessonCard(sample,'pink.',3),sample);
for(const [kind,x,y,values,handle,expected] of [
 ['groups',43,3,[3,4],null,[0,5]],['groups',2,-26,[3,4],null,[1,2]],
 ['groups',109,13,[3,4],1,[1,5]],['compass',95,68,[],null,[0,3]],
 ['ruler',176,32,[0,6],null,[1,6]],['ruler',-35,32,[0,6],1,[1,0]],
 ['abacus',64,110,[],null,[0,1]],['abacus',150,34,[],null,[1,7]],
 ['angle',139,13,[],null,[0,9]],['angle',15,116,[],null,[0,17]],
 ['rain',190,24,[],null,[1,9]],['rain',190,150,[],0,[0,0]]
])assert.deepEqual([...ctx.diagramInput(kind,x,y,values,handle)],expected,kind);
console.log('Card placement, swapping, removal and diagram input checks passed.');
