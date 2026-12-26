'use strict';
const chipSide=8;
const chipOps={'+':'Add','−':'Subtract','×':'Multiply'};
// Each recipe guarantees one move even after an unlucky cascade.
const chipRecipes={
 '+':[[[9,9],[5,7],[6,4],[8,6]],[[4,5,6],[3,4,5],[7,4,5],[6,3,4]],[[2,4,5,7],[5,3,8,4],[3,2,1,6]]],
 '−':[[[9,6],[12,4],[15,9],[14,7]],[[13,3,5],[12,4,2],[15,6,4]],[[18,2,4,5],[14,1,3,4],[16,5,3,2]]],
 '×':[[[3,4],[6,3],[5,4],[7,3]],[[2,3,4],[2,2,5],[3,3,3]],[[2,2,2,3],[2,3,2,3],[2,2,2,5]]]
};
// Objective: Evaluate the line in its reading direction.
// Expected output: The result of one repeated operation.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function chipTotal(numbers,op){
 return numbers.reduce((a,b)=>op==='+'?a+b:op==='−'?a-b:a*b)
}
// Objective: Vary target size and operation.
// Expected output: Five targets with a guaranteed recipe for each.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function chipRounds(mode){
 const used=new Set();
 const ops=mode==='mix'?['+','−','×',...shuffle(['+','−','×']).slice(0,2)]:Array(5).fill(mode);
 return ops.map((op,i)=>{
  const list=chipRecipes[op][Math.floor(i/2)];
  const options=shuffle(list);
  const recipe=i===0?list[0]:options.find(r=>!used.has(op+chipTotal(r,op)))||options[0];
  const goal=chipTotal(recipe,op);
  used.add(op+goal);
  return {op,recipe,goal}
 })
}
// Objective: Enumerate horizontal and vertical matches.
// Expected output: Contiguous runs of two to four cells, longest first.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function chipLines(){
 const lines=[];
 for(let size=4;size>=2;size--){
  for(let start=0;start<chipSide**2;start++){
   for(const d of [1,chipSide]){
    const left=d===1?chipSide-start%chipSide:chipSide-Math.floor(start/chipSide);
    if(size<=left)lines.push(Array.from({length:size},(_,i)=>start+d*i))
   }
  }
 }
 return lines
}
const chipPaths=chipLines();
const chipNeighbours=chipPaths.filter(line=>line.length===2);
const chipThrough=Array.from({length:chipSide**2},(_,i)=>chipPaths.filter(line=>line.includes(i)));
// Objective: Accept either reading direction for subtraction.
// Expected output: All valid lines, optionally limited to the changed cells.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function chipMatches(board,{op,goal},touch){
 const hits=[];
 for(const line of touch?.length===1?chipThrough[touch[0]]:chipPaths){
  if(touch?.length===2&&!touch.some(cell=>line.includes(cell)))continue;
  const values=line.map(i=>board[i]);
  if(values.includes(null))continue;
  if(chipTotal(values,op)===goal)hits.push(line);
  else if(op==='−'&&chipTotal(values.reverse(),op)===goal)hits.push([...line].reverse())
 }
 return hits
}
// Objective: Preview a possible move.
// Expected output: A new board with two values exchanged.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function swapChips(board,a,b){
 const next=board.slice();
 next[a]=board[b];next[b]=board[a];
 return next
}
// Objective: Find a legal swap for the current target.
// Expected output: A pair, resulting line and equation, or null if blocked.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function chipHint(board,task,min=2){
 let longer=null;
 for(const pair of chipNeighbours){
  if(board[pair[0]]===board[pair[1]])continue;
  const swapped=swapChips(board,...pair);
  const lines=chipMatches(swapped,task,pair);
  const line=lines[0];
  if(!line||line.length<min)continue;
  const hint={pair,line,equation:line.map(i=>swapped[i]).join(' '+task.op+' ')+' = '+task.goal};
  if(line.length===min)return hint;
  if(!longer||line.length<longer.line.length)longer=hint
 }
 return longer
}
// Objective: Refill an empty cell while controlling cascades.
// Expected output: A positive chip value, avoiding matches if requested.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function fillChip(board,cell,task,allowMatches){
 const first=task.op==='×'?2:1,limit=task.op==='−'?18:task.op==='+'?12:10;
 const choices=shuffle(Array.from({length:limit-first+1},(_,i)=>first+i));
 for(const n of choices){
  board[cell]=n;
  if(allowMatches||!chipMatches(board,task,[cell]).length)return
 }
 // A crowded crossing can exclude every small value. Try another two-digit chip.
 for(let n=limit+1;n<100;n++){
  board[cell]=n;
  if(!chipMatches(board,task,[cell]).length)return
 }
}
// Objective: Prepare a target with a known solution.
// Expected output: A settled tray with one operand available beside the line.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function chipBoard(task){
 const {recipe}=task,board=Array(chipSide**2).fill(null);
 const line=shuffle(chipPaths.filter(path=>path.length===recipe.length))[0];
 const step=line[1]-line[0]===1?chipSide:1;
 const gap=line[Math.floor(Math.random()*line.length)];
 const move=step===1?gap%chipSide:Math.floor(gap/chipSide);
 const neighbour=gap+(move<chipSide/2?step:-step);
 line.forEach((cell,i)=>board[cell===gap?neighbour:cell]=recipe[i]);
 for(const i of board.keys())if(board[i]===null)fillChip(board,i,task,false);
 return board
}
// Objective: Resolve matched lines and four-chip blasts.
// Expected output: Cleared cells, compacted columns, fresh chips and drop distances.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function dropChips(board,lines,task,allowMatches=true){
 const cleared=new Set(lines.flat()),next=board.slice(),falls=Array(board.length).fill(0);
 for(const line of lines){
  if(line.length!==4)continue;
  for(const i of line){
   for(const n of [i-chipSide,i+chipSide,i-1,i+1]){
    if(n>=0&&n<board.length&&Math.abs(n%chipSide-i%chipSide)<=1)cleared.add(n)
   }
  }
 }
 for(let col=0;col<chipSide;col++){
  let to=board.length-chipSide+col;
  for(let i=to;i>=0;i-=chipSide){
   if(cleared.has(i))continue;
   next[to]=board[i];falls[to]=(to-i)/chipSide;to-=chipSide
  }
  const count=Math.floor(to/chipSide)+1;
  for(;to>=0;to-=chipSide){next[to]=null;falls[to]=count}
 }
 for(const cell of next.keys())if(next[cell]===null)fillChip(next,cell,task,allowMatches);
 return {cleared,next,falls}
}

// A curled potato slice with a darker rim, ridges and flecks of seasoning.
// Objective: Draw a numbered ridged potato chip.
// Expected output: A coloured slice with a separate upright number.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function potatoChip(n){
 return `<svg aria-hidden="true" viewBox="0 0 100 100">
 <path d="M5 57Q4 30 36 14C65 -2 92 13 95 36Q99 49 91 63Q81 82 56 87Q24 99 13 77Q8 72 5 57" fill="var(--rim)" stroke="var(--rim)" stroke-width="3"/>
 <path d="M5 52Q5 30 32 17Q43 9 57 9Q89 3 94 34Q99 50 88 62Q76 75 55 81Q26 93 15 72Q4 67 5 52" fill="var(--crisp)" stroke="var(--rim)" stroke-width="3"/>
 <path d="M9 57Q8 32 35 19Q66 2 83 21Q63 12 41 25Q17 35 9 57M19 68Q31 78 56 74Q32 91 19 68" fill="#fff9d6" opacity=".75"/>
 <path d="M17 42Q18 55 34 72M24 34Q24 55 43 73M32 28Q34 55 53 72M41 23Q44 55 63 70M51 19Q56 52 72 64M61 17Q66 47 81 58M72 17Q77 40 88 48" stroke="var(--rim)" stroke-width="3" stroke-linecap="round" fill="none" opacity=".22"/>
 <path d="M16 74Q67 95 94 35Q90 59 77 69Q49 91 23 81Z" fill="var(--rim)" opacity=".6"/>
 <g fill="var(--rim)"><circle cx="19" cy="57" r="2"/><circle cx="26" cy="68" r="1.8"/><circle cx="77" cy="30" r="2.2"/><circle cx="72" cy="24" r="1.4"/></g>
 </svg><b>${n}</b>`
}
// Objective: Run a standalone arithmetic swapping game.
// Expected output: A saved five-target round and a summary of solved equations.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function startChips(){
 const base='games/trail/index.html',slot='mini-chips',title='Potato Chip Crunch',slots=data.arcade??={};
 let run=slots[slot],selected=null,drag,busy=false,stopClock,frame;
 // Objective: Read the current recipe.
 // Expected output: The active operation and goal.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const task=()=>run.tasks[run.pos];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 // Objective: Access the live tray in grid order.
 // Expected output: Current cell controls.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const chipButtons=()=>[...app.querySelectorAll('.crisp')];
 // Objective: Announce the next action or match.
 // Expected output: Status text under the board.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const note=msg=>{$('#chipNote').textContent=msg};
 // Objective: Suspend transitions while away or paused.
 // Expected output: A single deferred step during active play.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const wait=(ms,done)=>{
  let elapsed=0,last=performance.now();
  // Objective: Measure visible animation time.
  // Expected output: A scheduled frame or completion.
  // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
  const step=now=>{
   if(!active)return;
   if(!popup.open&&!document.hidden)elapsed+=Math.min(80,now-last);
   last=now;
   if(elapsed>=ms)done();else frame=requestAnimationFrame(step)
  };
  frame=requestAnimationFrame(step)
 };
 // Objective: Draw numbered chips after a refill.
 // Expected output: A tray with fall distances and the current score.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const render=(falls=[])=>{
  $('#crispTray').innerHTML=run.board.map((n,i)=>
   `<button class="crisp flavour${n%6}${falls[i]?' dropping':''}" style="--fall:${falls[i]||0};--tilt:${(i*37+n*19)%31-15}deg" data-cell="${i}" aria-label="${n}, row ${1+Math.floor(i/chipSide)}, column ${1+i%chipSide}" aria-pressed="false">${potatoChip(n)}</button>`
  ).join('');
  $('#crunchCount').textContent=run.crunched
 };
 // Objective: Complete the snack challenge.
 // Expected output: One star, a cleared bookmark and the equations solved.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const end=()=>{
  active=false;stopClock?.();delete slots[slot];stamp(slot);
  app.innerHTML=nav(title,base)+`<section class="sheet playstart"><h1>All five targets!</h1>
  ${say('fat_daddy_eat','You crunched '+run.crunched+' chips. Did you save one for me?')}
  ${run.solves.map(s=>'<h2>'+esc(s)+'</h2>').join('')}
  ${link('Play again',base+'?game=chips&mini=1')+link('Mini Games',base,'plain')}</section>`
 };
 // Objective: Help find a legal move.
 // Expected output: Two outlined neighbouring chips.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const highlight=()=>{
  const hint=chipHint(run.board,task());
  if(!hint)return;
  const buttons=chipButtons();
  selected=null;
  buttons.forEach((b,i)=>{b.classList.toggle('clue',hint.pair.includes(i));b.setAttribute('aria-pressed','false')});
  note('Swap the two outlined chips.')
 };
 // Objective: Start the decision window after automatic clears.
 // Expected output: A saved playable board and a retry hint at zero.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const ready=()=>{
  busy=false;selected=null;drag=null;save();
  note(task().op==='−'?'Start at the bigger end. Subtract the other chips.':'Swap two neighbours. Make a row or column.');
  $('#chipHelp').disabled=false;
  stopClock?.();
  stopClock=gameCountdown(gameSeconds.chips,()=>busy,()=>{
   busy=true;drag=null;
   const hint=chipHint(run.board,task());
   dialog('<h2>Time’s up!</h2><p>Try making this line.</p><h2>'+esc(hint.equation)+'</h2>'+act('Show me the swap','dismiss'));
   popup.addEventListener('close',()=>{showTarget();highlight()},{once:true})
  })
 };
 // Objective: Animate matches and cascades.
 // Expected output: Refilled cells with progress awarded only for a player move.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const resolve=(hits,player,depth=0)=>{
  const {op,goal}=task(),line=hits[0];
  const equation=line.map(i=>run.board[i]).join(' '+op+' ')+' = '+goal;
  const boom=line.length===4,buttons=chipButtons();
  const {cleared,next,falls}=dropChips(run.board,hits,task(),depth===0);
  if(player&&depth===0)run.solves.push(equation);
  const prefix=boom?'Boom! ':depth?'Chain! ':player?'Crunch! ':'Free crunch! ';
  note(prefix+equation);
  for(const i of line)buttons[i].classList.add('match');
  chime(true);
  wait(650,()=>{
   for(const i of cleared){
    buttons[i].classList.add('pop');
    if(boom&&line.includes(i)){
     const el=buttons[i];
     el.insertAdjacentHTML('beforeend','<span class="crumbs" aria-hidden="true">'+Array.from({length:8},(_,k)=>'<i style="--turn:'+45*k+'deg"></i>').join('')+'</span>')
    }
   }
   wait(reduced?60:380,()=>{
    run.crunched+=cleared.size;run.board=next;render(falls);
    wait(425,()=>{
     const more=chipMatches(run.board,task());
     if(more.length&&depth<2)return resolve(more,player,depth+1);
     if(more.length){run.board=chipBoard(task());render()}
     if(!player){
      ensureMove();
      return ready()
     }
     run.pos++;
     if(run.pos===run.tasks.length)return end();
     showTarget()
    })
   })
  })
 };
 // Objective: Keep at least one reachable recipe.
 // Expected output: A fresh solvable tray when needed.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const ensureMove=()=>{
  if(!chipHint(run.board,task(),task().recipe.length)){
   run.board=chipBoard(task());render()
  }
 };
 // Objective: Present the next operation and goal.
 // Expected output: An automatic clear or the full timed turn.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const showTarget=()=>{
  const {op,goal}=task();
  if(!run.board||run.board.length!==chipSide**2)run.board=chipBoard(task());
  busy=true;drag=null;selected=null;save();
  app.innerHTML=nav(title,base,true)+`<section class="crunch">
   <div class="roundline"><strong>${run.pos} / 5</strong><div class="steps">${run.tasks.map((_,i)=>'<i class="'+(i<run.pos?'lit':'')+'"></i>').join('')}</div>${timeBadge(gameSeconds.chips)}</div>
   <div class="recipe"><h1><span class="chipSign">${op}</span><span>${chipOps[op]} to make</span> <b>${goal}</b></h1></div>
   <div id="crispTray" style="--side:${chipSide}" role="group" aria-label="Potato chip board"></div>
   <div class="crunchFoot"><strong><span id="crunchCount"></span> chips</strong><button class="btn plain" id="chipHelp" disabled>Hint</button></div>
   <div id="chipNote" role="status"></div>
   <small>Line up 2, 3 or 4 chips. Any colour works.</small></section>`;
  render();
  const hits=chipMatches(run.board,task());
  if(hits.length)return resolve(hits,false);
  ensureMove();ready()
 };
 // Objective: Test an adjacent swap.
 // Expected output: A valid crunch or a reversible move.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const attempt=(a,b)=>{
  if(busy||popup.open||a===b)return;
  const dx=b%chipSide-a%chipSide,dy=Math.floor(b/chipSide)-Math.floor(a/chipSide);
  if(Math.abs(dx)+Math.abs(dy)!==1)return;
  busy=true;selected=null;
  const moved=swapChips(run.board,a,b),hits=chipMatches(moved,task(),[a,b]);
  const buttons=chipButtons();
  buttons.forEach(button=>button.classList.remove('clue'));
  for(const i of [a,b]){
   buttons[i].setAttribute('aria-pressed','false');
   buttons[i].style.translate=(i===a?1:-1)*dx*100+'% '+(i===a?1:-1)*dy*100+'%';
   buttons[i].style.zIndex=2
  }
  if(hits.length){stopClock();$('#chipHelp').disabled=true}
  wait(reduced?20:195,()=>{
   if(!hits.length){
    for(const i of [a,b])buttons[i].style.translate='0 0';
    note('Try another swap. Look across or down.');
    wait(reduced?20:195,()=>{busy=false;for(const i of [a,b])buttons[i].style.zIndex=''});
    return
   }
   run.board=moved;render();resolve(hits,true)
  })
 };
 // Objective: Support tap and keyboard selection.
 // Expected output: One highlighted cell or a swap with a neighbour.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const pick=i=>{
  if(busy||popup.open)return;
  if(selected!==null&&i!==selected&&chipNeighbours.some(line=>line.includes(selected)&&line.includes(i)))return attempt(selected,i);
  selected=selected===i?null:i;
  chipButtons().forEach((button,n)=>{
   button.classList.remove('clue');button.setAttribute('aria-pressed',String(n===selected))
  });
  note(selected===null?'Swap two neighbours. Make a row or column.':'Tap a chip beside it, above it or below it.')
 };
 app.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button||popup.open||busy)return;
  if(button.dataset.act==='newChips'){
   const mode=$('#chipMode').value,tasks=chipRounds(mode);
   run=slots[slot]={tasks,board:chipBoard(tasks[0]),pos:0,solves:[],crunched:0};
   active=true;showTarget()
  }else if(button.dataset.act==='resumeChips'){active=true;showTarget()}
  else if(button.id==='chipHelp')highlight();
  else if(button.dataset.cell!==undefined&&e.detail===0)pick(+button.dataset.cell)
 });
 app.addEventListener('pointerdown',e=>{
  const chip=e.target.closest('.crisp');
  if(!chip||busy||popup.open||!e.isPrimary||e.button!==0)return;
  chip.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,a:+chip.dataset.cell,x:e.clientX,y:e.clientY}
 });
 app.addEventListener('pointercancel',()=>{drag=null});
 app.addEventListener('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId||busy||popup.open)return;
  const {a,x,y}=drag;drag=null;
  const dx=e.clientX-x,dy=e.clientY-y;
  if(Math.max(Math.abs(dx),Math.abs(dy))<14)return pick(a);
  const b=a+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):chipSide*Math.sign(dy));
  if(b>=0&&b<chipSide**2)attempt(a,b)
 });
 window.addEventListener('pagehide',()=>{stopClock?.();cancelAnimationFrame(frame)});
 app.innerHTML=nav(title,base)+`<section class="sheet playstart chipIntro">
  <div class="encounter">${picture('fat_daddy_eat')+picture('furry')}</div>
  <h1>${title}</h1><p>Daddy wants a snack! Swap two chips next to each other. Tap both or swipe.</p>
  <div class="exampleChips">${[9,9].map(n=>'<span class="crisp flavour3">'+potatoChip(n)+'</span>').join('<b>+</b>')}<b>= 18</b></div>
  <p>Line up 2, 3 or 4 numbers across or down. Read either way. Four chips go boom!</p>
  <label>Practise <select id="chipMode"><option value="mix">Mixed</option>${Object.entries(chipOps).map(([op,name])=>'<option value="'+op+'">'+name+' ('+op+')</option>').join('')}</select></label>
  <small>${gameSeconds.chips} seconds for each target</small>
  ${run?act('Continue · '+run.pos+' / 5','resumeChips')+act('Start again','newChips','plain'):act('Play','newChips')}</section>`
}
