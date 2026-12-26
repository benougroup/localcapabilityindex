/** Objective: Verify generated practice content and collision rules of the seven standalone games.
 * Expected output: Fail on bad keys, paths, out-of-range distractors or impossible rebounds.
 * Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
let seed=86725;
const context=vm.createContext({random:()=>((seed=1664525*seed+1013904223>>>0)/2**32)});
vm.runInContext('Math.random=random',context);
for(const file of ['ui','arcade','mini-rounds','mini-games']){
 const text=fs.readFileSync(new URL('../assets/'+file+'.js',import.meta.url),'utf8');
 const source=file==='ui'?text.slice(text.indexOf('const shuffle ='),text.indexOf('function stamp')):text;
 vm.runInContext(source,context,{filename:file+'.js'})
}
const {miniShelf,miniClues,shadowMap,miniLane}=vm.runInContext('({miniShelf,miniClues,shadowMap,miniLane})',context);
const {miniDeck,mazeLayout,mazePath,brickTick,bankX,miniSolution}=context;
assert.equal(new Set(miniShelf.map(g=>g.id)).size,7);
assert.equal(new Set(miniClues.map(c=>c[0])).size,miniClues.length);
assert.ok(miniShelf.every(g=>g.seconds>=20&&g.seconds<=40));
// Objective: Evaluate a compact generated expression independently of the game.
// Expected output: One numeric answer.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function evaluate(text){
 const match=text.replaceAll(' ','').match(/^(\d+)([+×−])(\d+)$/);
 assert.ok(match,text);
 const [,a,sign,b]=match;
 return sign==='+'?+a + +b:sign==='×'?a*b:a-b
}
let checked=0;
for(const game of miniShelf){
 for(const mode of game.id==='build'?['spelling']:['add','minus','times','maths','english','mix']){
  for(let r=0;r<55;r++){
   const size=r%2?5:10,table=mode==='times'?r%11:0;
   const cards=miniDeck(game.id,mode,size,table);
   assert.equal(cards.length,size);
   assert.equal(new Set(cards.map(c=>c.prompt+'|'+c.key)).size,size);
   if(mode==='mix')assert.equal(cards.filter(c=>c.prompt.includes('___')).length,Math.floor(size/2));
   for(const q of cards){
    checked++;
    assert.ok(q.hint&&miniSolution(q).includes(q.key));
    if(game.id==='build'){
     assert.ok(q.key.length>=3&&q.key.length<=6);
     assert.notEqual(q.letters.join(''),q.key);
     assert.equal([...q.letters].sort().join(''),[...q.key].sort().join(''));
     continue
    }
    assert.equal(q.options.length,3);
    assert.equal(new Set(q.options).size,3);
    assert.equal(q.options.filter(s=>s===q.key).length,1);
    if(q.prompt.includes('___'))continue;
    if(game.id==='bricks'){
     assert.equal(evaluate(q.key),+q.prompt.slice(5));
     assert.equal(new Set(q.options.map(evaluate)).size,3);
     if(!q.key.includes('×'))for(const term of q.options){
      assert.ok(term.split(/[+−]/).every(n=>+n>=1&&+n<=20));
      assert.ok(evaluate(term)>=1&&evaluate(term)<=20)
     }
     if(table)assert.ok(q.options.every(v=>v.startsWith(table+'×')))
    }else{
     assert.equal(evaluate(q.prompt.split('=')[0]),Number(q.key));
     assert.ok(q.options.every(n=>+n>0&&+n<=100&&Math.abs(n-q.key)<=3));
     if(table)assert.ok(q.prompt.startsWith(table+' ×'))
    }
   }
  }
 }
}
for(let i=0;i<10;i++){
 const {spawn,goals,shield,shadow}=mazeLayout(i);
 assert.equal(new Set([spawn,...goals,shield,shadow]).size,6);
 for(const goal of [...goals,shield]){
  const path=mazePath(spawn,goal,goals.filter(g=>g!==goal));
  assert.equal(path.at(-1),goal);
  let previous=spawn;
  for(const next of path){
   assert.equal(shadowMap[Math.floor(next/9)][next%9],'.');
   assert.ok([1,9].includes(Math.abs(next-previous)));
   assert.ok(Math.abs(next%9-previous%9)<=1);
   previous=next
  }
 }
 assert.ok(mazePath(shadow,spawn,goals).length)
}
assert.equal(mazePath(8,9).length>1,true);
assert.equal(mazePath(0,10).length,0);
assert.equal(bankX(110),84);
assert.equal(bankX(-10),16);
for(const dt of [8,16,33,60]){
 for(const [lane,x] of miniLane.entries()){
  const ball={x:50,y:82,vx:(x-50)*.051/60,vy:-.051,paddle:50,blocks:Array(6).fill(true)};
  let hit=null;
  for(let i=0;i<600&&hit===null;i++)hit=brickTick(ball,dt);
  assert.equal(ball.blocks.filter(x=>!x).length,1);
  if(hit===-1){
   Object.assign(ball,{x:50,y:82,vx:(x-50)*.051/60,vy:-.051});
   hit=null;
   for(let i=0;i<600&&hit===null;i++)hit=brickTick(ball,dt)
  }
  assert.equal(hit,lane)
 }
}
console.log('PASS · '+checked+' practice cards, maze routes, side bounces and three brick lanes at four frame intervals.');
