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
 const rivals=[{heading:2,body:Array.from({length:7},(_,i)=>[17,24-i])},
  {heading:0,body:Array.from({length:8},(_,i)=>[31,22+i])}];
 return {body:Array.from({length:7+score},(_,i)=>[24,24+i]),heading:0,turns:[],food:[],hazards,rivals,
  ticks:0,shield:false,grace:0,clear:0}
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
// Objective: Clear the path to two words, one on each side of the current course.
// Expected output: A protected approach with no answer or obstacle underneath the player.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function placeSnakeWords(snake){
 const [x,y]=snake.body[0],[dx,dy]=compass[snake.heading];
 const pair=[-3,3].map(side=>meadowPoint([x,y],dx*wordLead+dy*side,dy*wordLead-dx*side));
 // Objective: Leave both approach lanes clear when the next question starts.
 // Expected output: Whether a cell is in front of the player or under a word.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
 const approach=([px,py])=>{
  const a=meadowDelta(px,x),b=meadowDelta(py,y);
  const ahead=a*dx+b*dy,side=Math.abs(a*dy-b*dx);
  return (ahead>0&&ahead<=wordLead+1&&side<=3)||snakeWordAt(pair,[px,py])>=0
 };
 if(snake.body.slice(1).some(approach)){
  // A tight coil can straddle both choices. Keep its length and straighten the body.
  snake.body=snake.body.map((_,i)=>meadowPoint([x,y],-dx*i,-dy*i))
 }
 snake.food=pair;
 snake.clear=wordLead+3;
 for(const h of snake.hazards){
  if(approach(h.at))h.gone=true
 }
 for(const rival of snake.rivals){
  if(!rival.respawn&&rival.body.some(approach))rival.respawn=4
 }
}
// Objective: Offer the same two words again after the player passes both.
// Expected output: True only when both choices are well behind or far away.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function passedWords(snake){
 const [x,y]=snake.body[0],[dx,dy]=compass[snake.heading];
 return snake.food.every(p=>snakeDistance(p,[x,y])>15||
  meadowDelta(p[0],x)*dx+meadowDelta(p[1],y)*dy<=-6)
}
// Objective: Return defeated rivals away from the head and the two answers.
// Expected output: A fresh opponent in a clear lane or another attempt on a later tick.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function respawnRival(snake,rival){
 const side=snake.rivals.indexOf(rival)?1:-1;
 const heading=side>0?0:2;
 for(const shift of [0,-3,3,6,-6]){
  const body=rival.body.map((_,i)=>meadowPoint(snake.body[0],side*10,shift+side*i));
  if(body.some(p=>snakeWordAt(snake.food,p)>=0||snake.body.some(c=>!snakeDistance(p,c))||
   snake.hazards.some(h=>!h.gone&&!snakeDistance(p,h.at))||
   snake.rivals.some(r=>r!==rival&&!r.respawn&&r.body.some(c=>!snakeDistance(c,p)))))continue;
  Object.assign(rival,{heading,body,respawn:0,previous:null});return
 }
 rival.respawn=1
}
// Objective: Let opponents circle the player and lose when cut off by the player's body.
// Expected output: One movement per enemy tick and one shield for a successful cut-off.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function moveRivals(snake){
 let defeated=false;
 for(const r of snake.rivals){
  if(r.respawn){r.respawn--;if(!r.respawn)respawnRival(snake,r);continue}
  if(snakeDistance(r.body[0],snake.body[0])>13){respawnRival(snake,r);continue}
  const target=snake.body[3];
  const moves=[0,1,3].map(turn=>{
   const heading=(r.heading+turn)%4;
   const next=meadowPoint(r.body[0],...compass[heading]);
   const distance=snakeDistance(next,snake.body[0]);
   const score=snakeDistance(next,target)+(turn ? .45 : 0)+Math.random()*.8;
   return {heading,next,distance,score}
  }).filter(({next,distance})=>distance>=(snake.clear?4:1)&&snakeWordAt(snake.food,next)<0&&
    !snake.hazards.some(h=>!h.gone&&!snakeDistance(next,h.at))&&
    !snake.rivals.some(other=>!other.respawn&&other.body.some(p=>!snakeDistance(next,p))));
  if(!moves.length){r.respawn=3;continue}
  const {next,heading}=moves.sort((a,b)=>a.score-b.score)[0];
  if(snake.body.slice(1).some(p=>!snakeDistance(p,next))){
   r.respawn=9;snake.shield=true;defeated=true
  }else{
   r.heading=heading;r.previous=r.body;r.body=[next,...r.body.slice(0,-1)]
  }
 }
 return defeated
}
// Objective: Resolve contact without treating a navigation error as a missed English answer.
// Expected output: The eaten word, a possible impact, and any rival bonus for this step.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function advanceSnake(snake,correct){
 const next=meadowPoint(snake.body[0],...compass[snake.heading]);
 const word=snakeWordAt(snake.food,next),grow=word>=0&&word===correct;
 let impact='';
 if(snake.body.some((p,i)=>(grow||i<snake.body.length-1)&&!snakeDistance(p,next)))impact='Tail';
 const hazard=snake.hazards.find(h=>!h.gone&&!snakeDistance(h.at,next));
 if(hazard){hazard.gone=true;impact=hazard.type==='rock'?'Rock':'Bomb'}
 const enemy=snake.rivals.find(r=>!r.respawn&&r.body.some(p=>!snakeDistance(p,next)));
 if(enemy){enemy.respawn=8;impact='Rival'}
 if(!grow)snake.body.pop();
 snake.body.unshift(next);
 if(snake.grace){impact='';snake.grace--}
 if(impact){
  if(snake.shield){snake.shield=false;impact='Blocked'}
  snake.grace=6
 }
 if(snake.clear)snake.clear--;
 const defeated=++snake.ticks%2===0&&moveRivals(snake);
 snake.heading=snake.turns.shift()??snake.heading;
 return {word,impact,defeated,blast:hazard?.type==='bomb'}
}
// Objective: Upgrade older three-choice saves without changing the prompt or answer.
// Expected output: Exactly the target and one different word in a stable order on retry.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function snakeChoices(q){
 if(q.options.length!==2)q.options=shuffle([q.key,q.options.find(v=>v!==q.key)])
}
// Objective: Draw each snake with a continuous tapered tail and a distinct head.
// Expected output: Reusable segment nodes, with one head per snake.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function snakeParts(body){
 return body.map((_,i)=>`<i class="segment${i?'':' snout'}">${i?'':'<b></b>'}</i>`).join('')
}
// Objective: Keep the player and two words in focus on a larger scrolling field.
// Expected output: The meadow, hazards, opponents, local player and offscreen directions.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function snakeScene(q,snake){
 return `<div class="snakeboard board" aria-label="Steer the green snake with swipes, taps or arrows">
  <div class="meadow"></div>
  <div class="hazards" aria-hidden="true">${snake.hazards.map(h=>'<i class="hazard '+h.type+'"></i>').join('')}</div>
  ${snake.rivals.map(r=>`<div class="rival" aria-hidden="true">${snakeParts(r.body)}</div>`).join('')}
  <div id="tail">${snakeParts(snake.body)}</div>
  ${q.options.map((v,i)=>`<span class="food" data-i="${i}">${esc(v)}</span><span class="trail-arrow" aria-hidden="true" hidden></span>`).join('')}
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
// Objective: Track the player while showing only nearby hazards and the two word bearings.
// Expected output: A responsive renderer for one board, including reduced-motion and rotation.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function snakeCamera(snake){
 const board=$('.snakeboard'),terrain=board.querySelector('.meadow');
 const body=$('#tail'),labels=board.querySelectorAll('.food'),arrows=board.querySelectorAll('.trail-arrow');
 const hazards=board.querySelectorAll('.hazard'),rivals=board.querySelectorAll('.rival');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let width,height,cell;
 return (fraction,words)=>{
  if(words)labels.forEach((label,i)=>{
   label.textContent=words[i];
   if(!reduced)label.animate([{scale:'.5',opacity:.3},{scale:'1.1',offset:.75},{scale:'1',opacity:1}],{duration:220})
  });
  if(width!==board.clientWidth||height!==board.clientHeight){
   width=board.clientWidth;height=board.clientHeight;
   cell=Math.min(width/22,height/20);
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
   if(!reduced&&r.previous&&!r.respawn){
    drawBody(rivals[i],{body:r.previous,heading:r.heading},x,y,cell,(snake.ticks%2+t)/2)
   }else drawBody(rivals[i],r,x,y,cell,0)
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
   const edge=Math.max(Math.abs(rx)/(width/2-Math.max(cell*2.2,31)),Math.abs(ry)/(height/2-Math.max(cell*1.18,18)));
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
