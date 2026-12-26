/** Objective: Check arcade timing and arithmetic independently of browser animation speed.
 * Expected output: A nonzero exit for an invalid move, countdown or generated board.
 * Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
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
for(const file of ['ui','patrol','arcade','chips']){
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
for(const card of context.starCards(0)){
 context.fillWave(card);
 assert.equal(new Set(card.options).size,6);
 assert.ok(card.options.includes(card.key));
}
console.log('PASS · '+tested+' solvable 8 × 8 boards, swaps, chains, four-chip bursts, four timers and six-choice waves.');

