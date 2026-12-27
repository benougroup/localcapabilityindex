/** Objective: Check arcade timing and arithmetic independently of browser animation speed.
 * Expected output: A nonzero exit for an invalid move, countdown or generated board.
 * Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 * Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
 * Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-RIVALS
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

let now=0,seed=8272,tick,visible,expiry=0;
const label={},warning={};
const context=vm.createContext({
 performance:{now:()=>now},active:true,popup:{open:false},
 document:{hidden:false,addEventListener:(name,fn)=>{visible=fn},removeEventListener:()=>{visible=null}},
 setInterval:fn=>{tick=fn;return 1},clearInterval:()=>{tick=null},
 $:()=>({querySelector:()=>label,classList:{toggle:(_,on)=>{warning.on=on}}}),
 random:()=>((seed=1664525*seed+1013904223>>>0)/2**32)
});
vm.runInContext("Math.random=random",context);
for(const file of ['ui','patrol','snake','arcade','chips']){
 const text=fs.readFileSync(new URL('../assets/'+file+'.js',import.meta.url),'utf8');
 const source=file==='ui'?text.slice(text.indexOf('const shuffle ='),text.indexOf('function stamp')):text;
 vm.runInContext(source,context,{filename:file+'.js'});
}
const {gameSeconds,chipSide,chipPaths,chipNeighbours,chipRecipes}=vm.runInContext('({gameSeconds,chipSide,chipPaths,chipNeighbours,chipRecipes})',context);
const {chipHint,chipTotal,chipMatches,chipBoard,chipRounds,swapChips,dropChips}=context;
assert.equal(chipSide,8);
assert.equal(chipNeighbours.length,112);
assert.equal(chipPaths.length,288);
assert.equal(chipTotal([9,9],'+'),18);
assert.equal(chipTotal([9,6],'−'),3);
assert.equal(chipTotal([16,5,3,2],'−'),6);
assert.equal(chipTotal([2,3,2,3],'×'),36);
const tiles=Array(64).fill(null);
tiles[7]=tiles[8]=9;
assert.equal(chipMatches(tiles,{op:'+',goal:18}).length,0);
tiles[7]=null;tiles[8]=6;tiles[16]=9;
assert.deepEqual([...chipMatches(tiles,{op:'−',goal:3})[0]],[16,8]);
const task={op:'+',goal:18,recipe:[9,9]};
const burst=dropChips(Array(64).fill(2),[[0,1,2,3]],task);
assert.deepEqual([...burst.cleared].sort((a,b)=>a-b),[0,1,2,3,4,8,9,10,11]);
assert.equal(burst.falls[8],2);
const column=Array.from({length:64},(_,i)=>i);
const fall=dropChips(column,[[24,25]],task);
assert.equal(fall.next[24],16);
assert.equal(fall.next[32],32);
assert.equal(fall.next[26],26);

let tested=0;
for(const [op,groups] of Object.entries(chipRecipes)){
 for(const recipe of groups.flat()){
  const target={op,recipe,goal:chipTotal(recipe,op)};
  for(let i=0;i<100;i++){
   const board=chipBoard(target);
   assert.equal(board.length,64);
   assert.ok(board.every(n=>Number.isInteger(n)&&n>0&&n<100));
   assert.equal(chipMatches(board,target).length,0);
   const hint=chipHint(board,target,recipe.length);
   assert.ok(hint,'Missing move for '+recipe.join(op));
   const solved=swapChips(board,...hint.pair);
   const hits=chipMatches(solved,target);
   assert.ok(hits.length&&hits[0].length>=recipe.length);
   for(const match of hits)assert.equal(chipTotal(match.map(i=>solved[i]),op),target.goal);
   assert.equal(dropChips(solved,hits,target).next.length,64);
   tested++
  }
 }
}
for(const mode of ['mix','+','−','×']){
 const targets=chipRounds(mode);
 assert.equal(targets.length,5);
 assert.equal(new Set(targets.map(t=>t.op)).size,mode==='mix'?3:1);
}
for(const [id,limit] of Object.entries({snake:30,bolts:20,pairs:60,chips:30})){
 let frozen=false;
 expiry=0;
 assert.equal(gameSeconds[id],limit);
 context.gameCountdown(limit,()=>frozen,()=>expiry++);
 now+=1300;tick();assert.equal(label.textContent,(limit-1)+'s');
 frozen=true;now+=10000;tick();frozen=false;
 context.popup.open=true;now+=10000;tick();context.popup.open=false;
 context.document.hidden=true;now+=30000;context.document.hidden=false;visible();
 now+=limit*1000-6300;tick();
 assert.equal(label.textContent,'5s');assert.equal(warning.on,true);
 now+=4999;tick();assert.equal(expiry,0);assert.equal(label.textContent,'1s');
 now++;tick();assert.equal(expiry,1);assert.equal(tick,null);assert.equal(visible,null)
}
assert.equal(gameSeconds.wizard,undefined);
for(let table=0;table<=10;table++){
 for(const card of context.starCards(table)){
  context.fillWave(card);
  assert.equal(card.options.length,4);
  assert.equal(new Set(card.options).size,4);
  assert.ok(card.options.includes(card.key));
  assert.ok(card.options.every(n=>+n>0&&+n<=100&&Math.abs(n-card.key)<=4));
  const order=card.options.slice();
  context.fillWave(card);
  assert.deepEqual(card.options,order);
 }
}
const {newSnake,steerSnake,advanceSnake,placeSnakeWords,meadowPoint,planRivals,snakeWordAt}=context;
for(const card of context.wordCards()){
 context.snakeChoices(card);
 assert.equal(new Set(card.options).size,3);
 card.options=[card.key,card.options.find(w=>w!==card.key)];
 context.snakeChoices(card);
 assert.equal(new Set(card.options).size,3);
 assert.ok(card.options.includes(card.key));
}
const demo=newSnake(0);
assert.equal(demo.body.length,7);
assert.equal(demo.rivals.length,2);
assert.ok(demo.hazards.some(h=>h.type==='bomb'));
assert.ok(demo.hazards.some(h=>h.type==='rock'));
assert.deepEqual([...meadowPoint([0,47],-1,1)],[47,0]);
assert.equal(snakeWordAt([[0,0]],[47,47]),0);
steerSnake(demo,2);
assert.equal(demo.turns.length,0);
steerSnake(demo,1);
steerSnake(demo,3);
steerSnake(demo,2);
steerSnake(demo,1);
assert.deepEqual([...demo.turns],[1,2]);
advanceSnake(demo,0);
assert.equal(demo.heading,1);
advanceSnake(demo,0);
assert.equal(demo.heading,2);

// Check every bubble's answer index and wrap edges independently of the moving rivals.
for(let d=0;d<4;d++)for(let index=0;index<6;index++){
 const s=newSnake(0);
 s.heading=d;s.rivals=[];s.hazards=[];
 s.body=[[0,0]];
 placeSnakeWords(s);
 assert.equal(new Set(s.food.map(p=>p.join(','))).size,6);
 assert.deepEqual([...s.picks].sort(),[0,0,1,1,2,2]);
 for(const side of [0,1])assert.equal(new Set(s.picks.filter((_,i)=>i%2===side)).size,3);
 const [x,y]=s.food[index];
 s.heading=0;s.body=[meadowPoint([x,y],0,2)];
 const result=advanceSnake(s,s.picks[index]);
 assert.equal(result.word,s.picks[index]);
 assert.equal(s.body.length,2);
}
// Try both front approaches over ten consecutive prompts, with the fixed hazards.
for(let pattern=0;pattern<1024;pattern++){
 const player=newSnake(0);player.rivals=[];
 for(let i=0;i<10;i++){
  const pick=(pattern>>i)&1;
  placeSnakeWords(player);
  assert.equal(player.food.length,6);
  let result;
  for(let step=1;step<=10;step++){
   if(step===8)steerSnake(player,(player.heading+(pick?3:1))%4);
   result=advanceSnake(player,player.picks[pick]);
   assert.equal(result.impact,'','Blocked path in round '+pattern+' step '+i);
   if(result.word>=0)break
  }
  assert.equal(result.word,player.picks[pick]);
  assert.equal(player.body.length,8+i);
 }
}
const drift=newSnake(0);
placeSnakeWords(drift);
assert.equal(context.passedWords(drift),false);
for(let tick=0;tick<14;tick++)assert.equal(advanceSnake(drift,0).word,-1);
assert.equal(context.passedWords(drift),true);
const before=drift.food;
placeSnakeWords(drift);
assert.notDeepEqual(drift.food,before);
assert.equal(context.passedWords(drift),false);
const hurt=newSnake(0);
hurt.hazards=[{at:[24,23],type:'bomb'},{at:[24,22],type:'rock'}];
const bomb=advanceSnake(hurt,0);
assert.equal(bomb.impact,'Bomb');assert.equal(bomb.blast,true);
assert.equal(hurt.grace,6);
assert.equal(advanceSnake(hurt,0).impact,'');
assert.equal(hurt.body.length,7);
const cut=newSnake(0);
cut.rivals=[{body:[[25,27],[26,27]],heading:3,plan:{next:[24,27],heading:3}}];
assert.ok(advanceSnake(cut,0).defeated);
assert.equal(cut.shield,true);
assert.ok(cut.rivals[0].respawn);
cut.hazards=[{at:[24,22],type:'rock'}];
assert.equal(advanceSnake(cut,0).impact,'Blocked');
assert.equal(cut.shield,false);
const attack=newSnake(0);
attack.rivals=[{body:[[25,23],[26,23]],heading:3}];
planRivals(attack);
assert.ok(!attack.rivals[0].plan);
attack.clear=0;
planRivals(attack);
assert.equal(attack.rivals[0].plan.distance,0);
assert.equal(advanceSnake(attack,0).impact,'Rival');
assert.equal(attack.grace,6);
assert.ok(attack.rivals[0].respawn);
const collision=newSnake(0);
collision.body=[[5,5],[5,6],[4,6],[4,5],[4,4],[5,4],[6,4]];
collision.hazards=[];
assert.equal(advanceSnake(collision,0).impact,'Tail');
const crash=newSnake(0);
crash.rivals=[{body:[[24,23],[25,23]],heading:3}];
assert.equal(advanceSnake(crash,0).impact,'Rival');
const miss=newSnake(0);
miss.food=[[24,23],[31,22]];
assert.equal(advanceSnake(miss,1).word,0);
assert.equal(miss.body.length,7);
console.log('PASS · '+tested+' chip boards, four timers, four-star waves, 1,024 ten-word routes, growth, hazards, rivals and shields.');
