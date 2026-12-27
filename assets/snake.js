'use strict';
// Keep map coordinates small at the wrap seam. One turn takes effect per grid cell.
const snakeStep=260,wordLead=8;
const meadowSide=48,compass=[[0,-1],[1,0],[0,1],[-1,0]];
// Objective: Measure the short way across a wrapping meadow.
// Expected output: A signed displacement in cells from the camera to a point.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function meadowDelta(value,origin){
 return value-origin-meadowSide*Math.round((value-origin)/meadowSide)
}
// Objective: Move across map boundaries in either direction.
// Expected output: A coordinate pair in the meadow.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function meadowPoint([x,y],dx,dy){
 return [(x+dx+meadowSide)%meadowSide,(y+dy+meadowSide)%meadowSide]
}
// Objective: Check contact and safe spawning using wrapped distances.
// Expected output: Distance in cells along the greater axis.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function snakeDistance([x,y],[a,b]){
 return Math.max(Math.abs(meadowDelta(x,a)),Math.abs(meadowDelta(y,b)))
}
// Objective: Start a round or retry with earned length, two rivals and scattered hazards.
// Expected output: A northbound snake on a 48 × 48 field with a safe first approach.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-RIVALS
function newSnake(score){
 const hazards=[];
 for(let x=0;x<meadowSide;x+=6){
  for(let y=0;y<meadowSide;y+=6){
   const at=[x+1+Math.floor(Math.random()*4),y+1+Math.floor(Math.random()*4)];
   if(snakeDistance(at,[24,24])<11)continue;
   hazards.push({at,type:(x+y)%12?'rock':'bomb'})
  }
 }
 hazards.push({at:[18,20],type:'rock'},{at:[29,23],type:'bomb'},{at:[20,28],type:'bomb'},{at:[30,29],type:'rock'});
 const rivals=[{heading:2,body:Array.from({length:7},(_,i)=>[16,26-i])},
  {heading:0,body:Array.from({length:8},(_,i)=>[32,24+i])}];
 return {body:Array.from({length:7+score},(_,i)=>[24,24+i]),heading:0,turns:[],food:[],hazards,rivals,
  ticks:0,shield:false,grace:0,clear:6}
}
// Objective: Buffer two corners while preventing reversals into the neck.
// Expected output: A perpendicular turn applied on the next available cell.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function steerSnake(snake,direction){
 const last=snake.turns.at(-1)??snake.heading;
 if(last%2!==direction%2&&snake.turns.length<2)snake.turns.push(direction)
}
// Objective: Count a touch on the edge of a bubble, including across the wrap seam.
// Expected output: The word index or -1 for clear ground.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function snakeWordAt(food,[x,y]){
 return food.findIndex(([fx,fy])=>Math.abs(meadowDelta(fx,x))<=1&&Math.abs(meadowDelta(fy,y))<=1)
}
// Objective: Scatter one copy of each choice on each side and leave the centre lane open.
// Expected output: Six separated, reachable pickups on the current field with no immediate answer.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-RIVALS
function placeSnakeWords(snake,count=3){
 const [x,y]=snake.body[0],[dx,dy]=compass[snake.heading];
 const lanes=[[wordLead,3],[2,7],[-4,5]];
 const order=shuffle(Array.from({length:count},(_,i)=>i));
 const shift=1+Math.floor(Math.random()*(count-1));
 snake.food=[];snake.picks=[];
 lanes.slice(0,count).forEach(([ahead,side],i)=>{
  for(const s of [-side,side]){
   snake.food.push(meadowPoint([x,y],dx*ahead+dy*s,dy*ahead-dx*s));
   snake.picks.push(order[(i+(s>0?shift:0))%count])
  }
 });
 // Objective: Reserve the centre path and all word locations.
 // Expected output: True for protected cells, also across a wrap.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
 // Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-RIVALS
 const approach=([px,py])=>{
  const a=meadowDelta(px,x),b=meadowDelta(py,y);
  const ahead=a*dx+b*dy,side=Math.abs(a*dy-b*dx);
  return (ahead>0&&ahead<=wordLead+1&&side<=3)||snakeWordAt(snake.food,[px,py])>=0
 };
 if(snake.body.slice(1).some(approach)){
  snake.body=snake.body.map((_,i)=>meadowPoint([x,y],-dx*i,-dy*i))
 }
 for(const h of snake.hazards){
  if(approach(h.at))h.gone=true
 }
 for(const rival of snake.rivals){
  if(!rival.respawn&&rival.body.some(p=>snakeWordAt(snake.food,p)>=0))respawnRival(snake,rival)
 }
 planRivals(snake)
}
// Objective: Offer the same words again after the player passes the entire set.
// Expected output: True only when all choices are well behind or far away.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-RIVALS
function passedWords(snake){
 const [x,y]=snake.body[0],[dx,dy]=compass[snake.heading];
 return snake.food.every(p=>snakeDistance(p,[x,y])>15||
  meadowDelta(p[0],x)*dx+meadowDelta(p[1],y)*dy<=-6)
}
// Objective: Return defeated rivals away from the head and the words.
// Expected output: A fresh opponent in a clear lane or another attempt on a later tick.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-RIVALS
function respawnRival(snake,rival){
 const side=snake.rivals.indexOf(rival)?1:-1;
 const heading=side>0?0:2;
 for(const shift of [0,-3,3,6,-6]){
  const body=rival.body.map((_,i)=>meadowPoint(snake.body[0],side*10,shift+side*i));
  if(body.some(p=>snakeWordAt(snake.food,p)>=0||snake.body.some(c=>!snakeDistance(p,c))||
   snake.hazards.some(h=>!h.gone&&!snakeDistance(p,h.at))||
   snake.rivals.some(r=>r!==rival&&!r.respawn&&r.body.some(c=>!snakeDistance(c,p)))))continue;
  Object.assign(rival,{heading,body,respawn:0,plan:null});return
 }
 rival.respawn=1
}
// Objective: Aim one rival at the next head position and let the other cut in farther ahead.
// Expected output: A legal move per snake, visible before the next collision check.
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Created | NK-20261227-RIVALS
function planRivals(snake){
 const head=snake.body[0],[dx,dy]=compass[snake.heading];
 const nextHead=meadowPoint(head,dx,dy);
 const taken=[];
 snake.rivals.forEach((r,i)=>{
  r.plan=null;
  if(r.respawn)return;
  if(snakeDistance(r.body[0],head)>14)respawnRival(snake,r);
  if(r.respawn||(snake.ticks+2*i)%5===4)return;
  const lead=i?5:2;
  const target=meadowPoint(head,lead*dx,lead*dy);
  const moves=[0,1,3].map(turn=>{
   const heading=(r.heading+turn)%4,next=meadowPoint(r.body[0],...compass[heading]);
   const distance=snakeDistance(next,nextHead);
   const score=distance?Math.abs(meadowDelta(next[0],target[0]))+Math.abs(meadowDelta(next[1],target[1]))+
    (turn ? .25 : 0)+Math.random()*.5:-10;
   return {heading,next,distance,score}
  }).filter(({next,distance})=>distance>=(snake.clear||snake.grace?3:0)&&
   snakeWordAt(snake.food,next)<0&&!taken.some(p=>!snakeDistance(p,next))&&
   !snake.hazards.some(h=>!h.gone&&!snakeDistance(next,h.at))&&
   !snake.rivals.some(other=>!other.respawn&&other.body.some(p=>!snakeDistance(next,p))));
  if(moves.length){
   r.plan=moves.sort((a,b)=>a.score-b.score)[0];
   taken.push(r.plan.next)
  }
 })
}
// Objective: Resolve both directions of contact after the player moves.
// Expected output: One head impact or a shield earned by cutting off a rival.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-RIVALS
function moveRivals(snake){
 let defeated=false,hit=false;
 for(const r of snake.rivals){
  if(r.respawn){r.respawn--;if(!r.respawn)respawnRival(snake,r);continue}
  if(!r.plan)continue;
  const {next,heading}=r.plan;
  r.plan=null;
  if(!snakeDistance(snake.body[0],next)){
   hit=true;r.respawn=10
  }else if(snake.body.slice(1).some(p=>!snakeDistance(p,next))){
   r.respawn=10;defeated=true
  }else{
   r.heading=heading;r.body=[next,...r.body.slice(0,-1)]
  }
 }
 return {hit,defeated}
}
// Objective: Resolve contact without treating a navigation error as a missed English answer.
// Expected output: The eaten word, a possible impact, and any rival bonus for this step.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-RIVALS
function advanceSnake(snake,correct){
 const next=meadowPoint(snake.body[0],...compass[snake.heading]);
 const pickup=snakeWordAt(snake.food,next);
 const word=pickup<0?-1:snake.picks?.[pickup]??pickup;
 const grow=word>=0&&word===correct;
 let impact='';
 if(snake.body.some((p,i)=>(grow||i<snake.body.length-1)&&!snakeDistance(p,next)))impact='Tail';
 const hazard=snake.hazards.find(h=>!h.gone&&!snakeDistance(h.at,next));
 if(hazard){hazard.gone=true;impact=hazard.type==='rock'?'Rock':'Bomb'}
 const enemy=snake.rivals.find(r=>!r.respawn&&r.body.some(p=>!snakeDistance(p,next)));
 if(enemy){enemy.respawn=8;impact='Rival'}
 if(!grow)snake.body.pop();
 snake.body.unshift(next);
 const {hit,defeated}=moveRivals(snake);
 if(hit)impact='Rival';
 if(snake.grace){impact='';snake.grace--}
 if(impact){
  if(snake.shield){snake.shield=false;impact='Blocked'}
  snake.grace=6
 }
 if(snake.clear)snake.clear--;
 if(defeated)snake.shield=true;
 snake.ticks++;
 snake.heading=snake.turns.shift()??snake.heading;
 planRivals(snake);
 return {word,impact,defeated,blast:hazard?.type==='bomb'}
}
// Objective: Restore the third choice for saved pairs when the original question is known.
// Expected output: Three distinct choices, or the original pair for a retired question.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-RIVALS
function snakeChoices(q){
 if(q.options.length===3)return;
 const source=wordPairs.find(row=>row[0]===q.prompt&&row[1]===q.key);
 if(source)q.options=shuffle(source.slice(1,4))
}
// Objective: Draw each snake with a continuous tapered tail and a distinct head.
// Expected output: Reusable segment nodes, with one head per snake.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function snakeParts(body){
 return body.map((_,i)=>`<i class="segment${i?'':' snout'}">${i?'':'<b></b>'}</i>`).join('')
}
// Objective: Keep the player and all six words in focus on a larger scrolling field.
// Expected output: The meadow, hazards, opponents, local player and offscreen directions.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-RIVALS
function snakeScene(q,snake){
 return `<div class="snakeboard board" aria-label="Steer the green snake with swipes, taps or arrows">
  <div class="meadow"></div>
  <div class="hazards" aria-hidden="true">${snake.hazards.map(h=>'<i class="hazard '+h.type+'"></i>').join('')}</div>
  ${snake.rivals.map(r=>`<div class="rival" aria-hidden="true">${snakeParts(r.body)}</div>`).join('')}
  <div id="tail">${snakeParts(snake.body)}</div>
  ${Array.from({length:6},(_,i)=>`<span class="food" data-i="${i}">${esc(q.options[snake.picks[i]]??'')}</span><span class="trail-arrow" aria-hidden="true" hidden></span>`).join('')}
  <div class="snake-notice" role="status"></div>
 </div>`
}
// Objective: Position a whole snake relative to the player's head, including corners and wrap points.
// Expected output: Interpolated body segments and a head facing the direction of travel.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function drawBody(group,actor,x,y,cell,t){
 group.hidden=!!actor.respawn;
 if(group.hidden)return;
 const [dx,dy]=compass[actor.heading];
 actor.body.forEach(([px,py],i)=>{
  const [nx,ny]=i?actor.body[i-1]:[px+dx,py+dy];
  const rx=meadowDelta(px,x)+t*meadowDelta(nx,px);
  const ry=meadowDelta(py,y)+t*meadowDelta(ny,py);
  const part=group.children[i];
  if(!part)return;
  part.style.transform='translate('+cell*rx+'px,'+cell*ry+'px) rotate('+(i?0:actor.heading*90)+'deg)'
 })
}
// Objective: Pop the entire visible set before showing fresh labels on the moving field.
// Expected output: Short-lived rings at the old word positions, with no extra hit targets.
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Created | NK-20261227-RIVALS
function popSnakeWords(){
 const board=$('.snakeboard');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 board.querySelectorAll('.trail-arrow').forEach(a=>a.hidden=true);
 for(const food of board.querySelectorAll('.food:not([hidden])')){
  food.hidden=true;
  if(reduced)continue;
  const puff=document.createElement('i');
  puff.className='word-pop';
  puff.style.left=food.style.left;puff.style.top=food.style.top;
  puff.setAttribute('aria-hidden','true');
  board.append(puff);
  puff.addEventListener('animationend',()=>puff.remove(),{once:true})
 }
}
// Objective: Track the player while showing only nearby hazards and the word bearings.
// Expected output: A responsive renderer for one board, including reduced-motion and rotation.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-RIVALS
function snakeCamera(snake){
 const board=$('.snakeboard'),terrain=board.querySelector('.meadow');
 const body=$('#tail'),labels=board.querySelectorAll('.food'),arrows=board.querySelectorAll('.trail-arrow');
 const hazards=board.querySelectorAll('.hazard'),rivals=board.querySelectorAll('.rival');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let width,height,cell;
 return (fraction,words)=>{
  if(words)labels.forEach((label,i)=>{
   label.getAnimations().forEach(a=>a.cancel());
   if(i>=snake.food.length){label.hidden=true;arrows[i].hidden=true;return}
   label.textContent=words[snake.picks[i]];
   if(!reduced&&board.querySelector('.word-pop'))label.animate([{scale:'.25',opacity:0},{scale:'1.1',offset:.75},{scale:'1',opacity:1}],{duration:220,delay:160,fill:'backwards'})
  });
  if(width!==board.clientWidth||height!==board.clientHeight){
   width=board.clientWidth;height=board.clientHeight;
   cell=Math.min(width/22,height/20,(width-68)/16,(height-40)/16);
   board.style.setProperty('--cell',cell+'px')
  }
  const [hx,hy]=snake.body[0],t=reduced?0:fraction;
  const [dx,dy]=compass[snake.heading];
  const x=hx+dx*t,y=hy+dy*t;
  terrain.style.backgroundPosition=(-x*cell)+'px '+(-y*cell)+'px';
  drawBody(body,snake,x,y,cell,t);
  board.classList.toggle('shielded',snake.shield);
  board.classList.toggle('grace',!!snake.grace);
  snake.rivals.forEach((r,i)=>{
   const actor=r.plan?{body:r.body,heading:r.plan.heading}:r;
   drawBody(rivals[i],actor,x,y,cell,r.plan?t:0);
   rivals[i].classList.toggle('strike',!!r.plan&&!r.plan.distance)
  });
  snake.hazards.forEach(({at,gone},i)=>{
   const rx=meadowDelta(at[0],x)*cell,ry=meadowDelta(at[1],y)*cell;
   const node=hazards[i],hidden=!!gone||Math.abs(rx)>width/2+cell||Math.abs(ry)>height/2+cell;
   if(node.hidden!==hidden)node.hidden=hidden;
   if(!hidden)node.style.transform='translate('+rx+'px,'+ry+'px)'
  });
  snake.food.forEach(([fx,fy],i)=>{
   const rx=meadowDelta(fx,x)*cell,ry=meadowDelta(fy,y)*cell;
   labels[i].style.left=width/2+rx+'px';labels[i].style.top=height/2+ry+'px';
   const edge=Math.max(Math.abs(rx)/(width/2-Math.max(cell*2.1,29)),Math.abs(ry)/(height/2-Math.max(cell*1.18,17)));
   const arrow=arrows[i];
   arrow.hidden=edge<=1;
   labels[i].hidden=edge>1;
   if(edge>1){
    arrow.style.left=width/2+rx/edge+'px';arrow.style.top=height/2+ry/edge+'px';
    arrow.style.rotate=Math.atan2(ry,rx)+'rad'
   }
  })
 }
}
