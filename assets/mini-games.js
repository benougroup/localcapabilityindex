'use strict';
// All positions are percentages of the local playfield. Inputs use the same coordinates.
const miniLane=[17,50,83];
// Objective: Place a transparent tile from the local arcade sheet.
// Expected output: A decorative prop with no pointer capture.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
const miniProp=cls=>`<i aria-hidden="true" class="treasure ${cls}"></i>`;
// Objective: Keep a position within the playfield.
// Expected output: A bounded coordinate.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
const miniClamp=(n,lo=0,hi=100)=>Math.min(hi,Math.max(lo,n));
// Objective: Place artwork by its centre.
// Expected output: Updated absolute position.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function miniPlace(el,x,y){
 el.style.left=x+'%';el.style.top=y+'%'
}
// Objective: Use a common three-choice keyboard layout.
// Expected output: A zero-based lane, or null for an unrelated key.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function miniArrow(key,lane){
 if(key==='ArrowLeft')return Math.max(0,lane-1);
 if(key==='ArrowRight')return Math.min(2,lane+1);
 return /^[123]$/.test(key)?Number(key)-1:null
}
// Objective: Draw labels and expose accessible answer buttons.
// Expected output: Three targets in their question order.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function miniChoices(q,cls){
 return q.options.map((v,i)=>`<button data-pick="${i}" class="piece ${cls}" ${v.length>5?'data-long':''} style="left:${miniLane[i]}%">${esc(v)}</button>`).join('')
}
// Objective: Scatter highlights, reeds or stars around the scene.
// Expected output: A decorative layer with deterministic positions.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function glints(n){
 return `<div class="glints" aria-hidden="true">${Array.from({length:n},(_,i)=>`<i style="left:${(i*37+4)%100}%;top:${(i*i*7+i*23+6)%100}%;animation-delay:-${i*.31}s"></i>`).join('')}</div>`
}
// Objective: Hop towards the far bank, landing on a moving log.
// Expected output: One grade after the jump finishes.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function riverHop({board,q,run,motion,grade}){
 const progress=run.pos%5;
 const base=83-progress*11,target=base-17;
 let t=0,jump=0,lane=1,chosen=-1;
 const startX=progress?miniLane[run.lastLane??1]:50;
 board.innerHTML=glints(40)+`<div class="shore far"></div><div class="shore near"></div>
  ${Array.from({length:8},(_,i)=>`<i class="pad" style="top:${11+i*10}%;left:${i%2?89:3}%"></i>`).join('')}
  ${miniProp('koi fish-a')+miniProp('koi fish-b')+miniProp('lotus bloom-a')+miniProp('lotus bloom-b')}
  <div class="crossing">${[0,1,2,3,4].map(i=>`<i class="${i<progress?'done':''}"></i>`).join('')}</div>
  <i class="log piece old-log" style="left:${startX}%;top:${base+5}%"></i>
  ${miniChoices(q,'log')+picture('frizzy','piece hopper')}`;
 const logs=[...board.querySelectorAll('button.log')],cat=board.querySelector('.hopper');
 // Objective: Move the three logs and the jumping cat.
 // Expected output: Contact with the chosen log at the end of the arc.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function step(dt){
  t+=dt;
  const drift=motion?Math.sin(t/820)*3.2:0;
  logs.forEach((log,i)=>{
   miniPlace(log,miniLane[i]+drift,target+(motion?Math.sin(t/440+i)*.7:0));
   log.classList.toggle('focus',i===lane&&chosen<0)
  });
  if(chosen<0)return miniPlace(cat,startX,base);
  jump+=dt;
  cat.classList.add('hopping');
  const f=Math.min(1,jump/(motion?470:120));
  miniPlace(cat,startX+(miniLane[chosen]+drift-startX)*f,base+(target-base-6)*f-(motion?Math.sin(f*Math.PI)*11:0));
  if(f===1){
   logs[chosen].classList.add('landed');
   board.querySelectorAll('.crossing i')[progress].classList.add('done');
   cat.insertAdjacentHTML('afterend',miniProp('splash piece'));
   miniPlace(board.querySelector('.splash'),miniLane[chosen]+drift,target+1);
   if(q.options[chosen]===q.key)run.lastLane=chosen;
   grade(q.options[chosen])
  }
 }
 // Objective: Lock a landing until the hop ends.
 // Expected output: No repeated jump during flight.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function pick(i){if(chosen<0)chosen=i}
 step(0);
 return {step,pick,key(k,repeat){
  if(repeat)return false;
  if(k===' '||k==='Enter'||k==='ArrowUp'){pick(lane);return true}
  const next=miniArrow(k,lane);if(next===null)return false;
  lane=next;return true
 }}
}
// Objective: Send a mine cart through one of three advancing gates.
// Expected output: A switchable track and one collision when the gate arrives.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function cartRide({board,q,motion,grade,tip}){
 const rail=miniLane.map(x=>`<g>
 <path d="M${50+(x-50)*.12} 12L${x+(x-50)*.3} 103" stroke="#392432" stroke-width="7"/>
 ${[-1,1].map(d=>`<path d="M${50+(x-50)*.12+d} 12L${x+(x-50)*.3+9*d} 103" stroke="#8f6142" stroke-width="3"/><path d="M${50+(x-50)*.12+d} 12L${x+(x-50)*.3+9*d} 103" stroke="#ffe4b0" stroke-width="1"/>`).join('')}</g>`).join('');
 board.innerHTML=`<svg class="rails" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
 <path fill="#261734" stroke="#80517a" stroke-width="3" d="M27 22V10Q50 -7 73 10V22Z"/>
 <path fill="#533546" d="M35 12H65L125 100H-25Z"/>
 <g stroke="#a06d50" stroke-width="2.2">${Array.from({length:12},(_,i)=>`<path d="M0 0H100"/>`).join('')}</g>
 ${rail}</svg>${glints(17)}${miniChoices(q,'gate')}
 ${miniProp('lamp lamp-l')+miniProp('lamp lamp-r')+miniProp('gem shard-l')+miniProp('gem shard-r')}
 <div class="piece wagon">${picture('fuzzy')+miniProp('trolley')}</div>`;
 const gates=[...board.querySelectorAll('.gate')],cart=board.querySelector('.wagon');
 const sleepers=board.querySelector('g').children;
 let lane=1,x=50,ready=false,boost=false,t=0,travel=0;
 // Objective: Switch tracks or confirm an already chosen rail.
 // Expected output: Visible track selection and an optional speed boost.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function choose(i,confirm){
  if(ready&&lane===i&&confirm){boost=true;board.classList.add('rushing')}
  lane=i;ready=true;
  tip(boost?'Here we go!':'Tap this track again to zoom!')
 }
 // Objective: Scroll the rail ties and advance the row of answer signs.
 // Expected output: Check the selected gate on contact.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function step(dt){
  t+=dt;
  if(boost)travel+=dt/430;
  // Near the deadline the gates must reach the cart even without a boost.
  const f=boost?Math.min(1,travel):Math.min(1,t/24500);
  if(!boost)travel=f;
  x+=(miniLane[lane]-x)*Math.min(1,dt/55);
  miniPlace(cart,x,83);
  if(motion)Array.from(sleepers).forEach((tie,i)=>{
   const z=((i+(t%460)/460)/12)**1.6;
   tie.setAttribute('transform','translate('+(42-61*z)+' '+(13+87*z)+') scale('+(.16+1.22*z)+' 1)')
  });
  gates.forEach((g,i)=>{
   const d=motion?f:0;
   miniPlace(g,50+(miniLane[i]-50)*(.91+.09*d),23+46*d);
   g.classList.toggle('focus',ready&&lane===i)
  });
  if(f===1&&ready)grade(q.options[lane])
 }
 step(0);
 return {step,pick:i=>choose(i,true),point(kind,x){if(kind==='down')choose(miniClamp(Math.floor(x*.03),0,2),true)},
  key(k,repeat){
   if(repeat)return false;
   if(k===' '||k==='Enter'){ready=true;choose(lane,true);return true}
   const i=miniArrow(k,lane);if(i===null)return false;
   choose(i,false);return true
  }}
}
// Objective: Move a basket under staggered chips and dodge a falling can.
// Expected output: Only a caught chip is recorded as an answer.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function snackPlay({board,q,grade,bump,motion}){
 board.innerHTML=`<div class="awning"></div>${glints(18)}
  ${miniChoices(q,'treat')}<div class="piece junk" aria-label="Empty can">×</div>
  <div class="piece catcher">${picture('fat_daddy_eat')+miniProp('hamper')}</div>`;
 const treats=[...board.querySelectorAll('.treat')],basket=board.querySelector('.catcher'),can=board.querySelector('.junk');
 let t=0,x=50,want=50,moved=false;
 const order=shuffle([0,1,2]),canLane=order[2];
 const items=order.map((lane,i)=>({lane,node:treats[lane],offset:-1450-i*1620}));
 items.push({lane:canLane,node:can,offset:0});
 // Objective: Follow the finger or a keyboard lane.
 // Expected output: A clamped catch position.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function move(v){want=miniClamp(v,13,87);moved=true}
 // Objective: Repeat missed snacks and distinguish them from rubbish.
 // Expected output: One catch at basket height or a harmless miss.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function step(dt){
  t+=dt;
  x+=(want-x)*Math.min(1,dt/45);
  miniPlace(basket,x,88);
  for(const item of items){
   const period=8200;
   const phase=(t+period-item.offset)%period;
   const y=-10+phase/period*123;
   const px=miniLane[item.lane]+(motion?Math.sin(phase/550)*1.8:0);
   miniPlace(item.node,px,y);
   if(y<0){item.hit=false;item.node.hidden=false}
   if(!item.hit&&moved&&y>=79&&y<=86&&Math.abs(x-px)<12){
    item.hit=true;item.node.hidden=true;
    if(item.node===can){
     basket.classList.remove('oops');void basket.offsetWidth;basket.classList.add('oops');
     bump('Oops! An empty can.');return}
    basket.classList.add('snacking');return grade(q.options[item.lane])
   }
  }
 }
 step(0);
 return {step,point(kind,px){if(kind==='down'||kind==='move')move(px)},
  pick:i=>move(miniLane[i]),key(k){
   const lane=miniArrow(k,Math.round((want-17)/33));if(lane===null)return false;
   move(miniLane[lane]);return true
  }}
}

// Floors form two loops joined by a central passage. The target cells change from one question to the next.
const shadowMap=[
 '.........',
 '.##.#.##.',
 '....#....',
 '.#.###.#.',
 '.#.....#.',
 '...#.#...',
 '.#.....#.',
 '.#.###.#.',
 '....#....',
 '.##.#.##.',
 '.........'
];
// Objective: Search a grid without walking through an unchosen answer.
// Expected output: A shortest sequence of cells, or an empty route for blocked targets.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function mazePath(start,goal,blocked=[]){
 const queue=[start],from=new Map([[start,-1]]);
 for(const i of queue){
  if(i===goal){
   const path=[];
   for(let j=i;j!==start;j=from.get(j))path.unshift(j);
   return path
  }
  for(const delta of [-9,1,9,-1]){
   const j=i+delta;
   if(from.has(j)||Math.abs(j%9-i%9)>1||blocked.includes(j))continue;
   if(shadowMap[Math.floor(j/9)]?.[j%9]!=='.')continue;
   from.set(j,i);queue.push(j)
  }
 }
 return []
}
// Objective: Keep answer labels away from narrow corridors and spread them across the map.
// Expected output: Three reachable cells, a spawn and a shield.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function mazeLayout(pos){
 const goals=[[19,25,73],[46,7,79],[73,7,52],[19,52,91],[46,1,79]];
 return {spawn:94,shadow:4,shield:49,goals:goals[pos%5]}
}
// Objective: Walk one tile at a time and let the shadow chase slowly.
// Expected output: A word or number pickup, a one-hit shield and a restart on contact.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function shadowRun({board,q,run,grade,bump,tip}){
 const {spawn,shadow,shield,goals}=mazeLayout(run.pos);
 let cat=spawn,ghost=shadow,power=false,available=true,route=[],elapsed=0,chase=0,pointer;
 board.innerHTML=`${miniProp('lamp lamp-l')+miniProp('lamp lamp-r')+miniProp('gem shard-l')+miniProp('gem shard-r')}<div class="labyrinth">${shadowMap.join('').split('').map(c=>'<i class="'+(c==='#'?'stone':'floor')+'"></i>').join('')}
  ${miniProp('piece token')}${miniChoices(q,'prize')}
  <span class="sprite piece scout"></span>${picture('hollow','piece pursuer')}</div>`;
 const grid=board.querySelector('.labyrinth'),player=grid.querySelector('.scout'),enemy=grid.querySelector('.pursuer'),star=grid.querySelector('.token');
 // Objective: Translate a cell index to the centre of a floor tile.
 // Expected output: Player, star and answer locations.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function place(el,i){miniPlace(el,(i%9+.5)*100/9,(Math.floor(i/9)+.5)*100/11)}
 grid.querySelectorAll('button').forEach((el,i)=>place(el,goals[i]));
 place(star,shield);place(player,cat);place(enemy,ghost);
 // Objective: Plot a path without touching other answers.
 // Expected output: A queued walk or an invitation to choose open floor.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function goTo(i){
  route=mazePath(cat,i,goals.filter(n=>n!==i));
  if(!route.length&&cat!==i)tip('Tap a light path to walk.')
 }
 // Objective: Check a landing after every player or ghost step.
 // Expected output: A protected pickup, lost heart or question result.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function contact(){
  if(available&&cat===shield){
   available=false;power=true;star.hidden=true;player.classList.add('guarded');tip('Shield on! One free bump.')
  }
  if(ghost===cat){
   ghost=shadow;chase=-1200;place(enemy,ghost);
   if(power){power=false;player.classList.remove('guarded');tip('The shield saved you!')}
   else{cat=spawn;route=[];place(player,cat);bump('The shadow caught you!')}
   return true
  }
  const reached=goals.indexOf(cat);
  if(reached>=0){grade(q.options[reached]);return true}
  return false
 }
 // Objective: Run independent movement intervals on the shared clock.
 // Expected output: One step per interval with no surprise movement after pause.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function step(dt){
  elapsed+=dt;chase+=dt;
  if(route.length&&elapsed>145){
   elapsed=0;
   const next=route.shift(),direction=next-cat;
   player.style.backgroundPositionY=direction===9?'0%':direction===-9?'100%':'50%';
   player.style.scale=direction===-1?'-1 1':'1 1';
   player.classList.add('walking');
   cat=next;place(player,cat);
   if(contact()){player.classList.remove('walking');return}
  }else if(elapsed>145)player.classList.remove('walking');
  if(chase>900){
   chase=0;
   const path=mazePath(ghost,cat,goals);
   if(path.length){ghost=path[0];place(enemy,ghost);contact()}
  }
 }
 // Objective: Move one tile by key or swipe without crossing a wall.
 // Expected output: A legal one-step route.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function turn(d){
  const next=cat+d;
  if(Math.abs(next%9-cat%9)<=1&&shadowMap[Math.floor(next/9)]?.[next%9]==='.')route=[next]
 }
 return {step,pick:i=>goTo(goals[i]),key(k){
   const dir={ArrowUp:-9,ArrowRight:1,ArrowDown:9,ArrowLeft:-1}[k];
   if(!dir)return false;
   turn(dir);return true
  },point(kind,x,y,node){
   if(kind==='down'){pointer={x,y,node};return}
   if(kind!=='up'||!pointer)return;
   const dx=x-pointer.x,dy=y-pointer.y;
   if(Math.max(Math.abs(dx),Math.abs(dy))>4)return turn(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):9*Math.sign(dy));
   const answer=pointer.node.closest('[data-pick]');
   if(answer)return goTo(goals[+answer.dataset.pick]);
   const box=grid.getBoundingClientRect(),field=board.getBoundingClientRect();
   const col=Math.floor(9*(field.left+field.width*x/100-box.left)/box.width);
   const row=Math.floor(11*(field.top+field.height*y/100-box.top)/box.height);
   if(col>=0&&col<9&&row>=0&&row<11)goTo(row*9+col)
  }}
}
// Objective: Build a word with a separate tile for each letter, including doubles.
// Expected output: Tap, swap, undo, type and check the arranged word.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function wordDrop({board,q,motion,grade,tip}){
 const chosen=[],n=q.letters.length;
 let time=0,swap=null;
 board.innerHTML=glints(24)+miniProp('star-friend')+`<div class="letter-rain">
  ${q.letters.map((letter,i)=>`<button class="block piece tint${i%4}" data-pick="${i}">${letter}</button>`).join('')}
  </div><div class="workbench">${picture('frizzy')}
  <div class="slots">${q.letters.map((_,i)=>`<button aria-label="Letter ${i+1}" data-pick="${i+n}"></button>`).join('')}</div>
  <div class="word-tools"><button class="btn plain" data-pick="${n*2}">Undo</button>
   <button class="btn primary" data-pick="${n*2+1}">Check</button></div></div>`;
 const blocks=[...board.querySelectorAll('.block')],slots=[...board.querySelectorAll('.slots button')];
 // Objective: Reflect used tiles and the word in progress.
 // Expected output: A visible slot for each expected letter.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function draw(){
  blocks.forEach((b,i)=>{b.disabled=chosen.includes(i)});
  slots.forEach((s,i)=>{
   s.textContent=q.letters[chosen[i]]||'';
   s.classList.toggle('filled',i<chosen.length);
   s.classList.toggle('marked',i===swap)
  });
  board.querySelector('.primary').disabled=chosen.length!==n;
  board.querySelector('.plain').disabled=!chosen.length;
  if(swap===null)tip(chosen.length===n?'Tap Check or press Enter.':'Tap or type the letters in order.')
 }
 // Objective: Arrange tile identities without losing repeated letters.
 // Expected output: An edited word or a submitted answer.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function pick(i){
  if(i===n*2+1){
   if(chosen.length===n)grade(chosen.map(j=>q.letters[j]).join(''));
   return
  }
  if(i===n*2){chosen.pop();swap=null}
  else if(i<n){
   if(!chosen.includes(i))chosen.push(i);
   swap=null
  }else{
   const j=i-n;
   if(j>=chosen.length)return;
   if(swap===null){swap=j;tip('Tap another letter to swap. Tap it again to put it back.')}
   else{
    if(j===swap)chosen.splice(j,1);
    else [chosen[j],chosen[swap]]=[chosen[swap],chosen[j]];
    swap=null
   }
  }
  draw()
 }
 // Objective: Drop the two letter rows slowly, keeping them apart.
 // Expected output: Repeating, reachable tiles even on small screens.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function step(dt){
  time+=dt;
  const cols=Math.ceil(n/2);
  blocks.forEach((b,i)=>{
   const row=Math.floor(i/cols);
   const phase=(time+i*160)%6200/6200;
   miniPlace(b,(i%cols+1)*100/((row?n-cols:cols)+1),row*48+14+(motion?phase*23:10))
  })
 }
 draw();step(0);
 return {step,pick,key(k,repeat){
  if(repeat)return false;
  if(k==='Enter')pick(n*2+1);
  else if(k==='Backspace')pick(n*2);
  else if(/^[a-z]$/i.test(k)){
   const i=q.letters.findIndex((l,j)=>l===k.toLowerCase()&&!chosen.includes(j));
   if(i>=0)pick(i);else tip('Try a letter you can see.')
  }else return false;
  return true
 }}
}

// Objective: Reflect an aim line off the side rails.
// Expected output: A coordinate within the playable width.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function bankX(x,min=3,max=97){
 const span=max-min,phase=((x-min)%(span*2)+span*2)%(span*2);
 return min+Math.min(phase,2*span-phase)
}
// Objective: Aim a pearl directly or bank a shot off either wall.
// Expected output: A popping target or a fresh pearl for a missed shot.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function bubblePlay({board,q,grade,tip,motion}){
 board.innerHTML=glints(34)+miniProp('koi fish-a')+miniProp('koi fish-b')+miniProp('gem reef')+`<div class="foam">${Array.from({length:12},(_,i)=>`<i style="left:${i*9-3}%;top:${i%2?0:-5}%"></i>`).join('')}</div>
  <div class="guide-dots">${'<i class="piece"></i>'.repeat(17)}</div>${miniChoices(q,'orb')}
  ${picture('fluffy_attack','piece launcher')}<i class="piece pearl"></i>`;
 const dots=board.querySelectorAll('.guide-dots i'),orbs=[...board.querySelectorAll('button')],pearl=board.querySelector('.pearl');
 let destination=50,fly=null,t=0,aim=1,tap=null;
 // Objective: Project the finger through the release point to the target height.
 // Expected output: A direct or reflected trajectory with a visible guide.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function point(kind,x,y,node){
  if(fly!==null||kind==='cancel')return;
  // A short tap anywhere on the actual orb should land in its centre.
  if(kind==='down'){
   const button=node.closest('[data-pick]');
   tap=button?{index:+button.dataset.pick,x,y}:null
  }
  if(tap&&Math.hypot(x-tap.x,y-tap.y)>4)tap=null;
  destination=tap?miniLane[tap.index]:miniClamp(50+(x-50)*57/miniClamp(80-y,22,57),-43,143);
  if(kind==='up')fly=0
 }
 // Objective: Fire a keyboard shot towards a lane.
 // Expected output: A launched projectile when the previous shot has ended.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function pick(i){
  if(fly===null){aim=i;destination=miniLane[i];fly=0}
 }
 // Objective: Animate the pearl and test the actual impact against the bubbles.
 // Expected output: Contact grades one target while empty space allows another shot.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function step(dt){
  t+=dt;
  const drift=motion?2*Math.sin(t/1250):0;
  orbs.forEach((o,i)=>miniPlace(o,miniLane[i]+drift,23));
  dots.forEach((dot,i)=>{
   const u=(i+1)/18;
   miniPlace(dot,bankX(50+(destination-50)*u),80-57*u)
  });
  if(fly!==null)fly+=dt;
  const f=fly===null?0:Math.min(1,fly/(motion?530:120));
  const x=bankX(50+(destination-50)*f);
  miniPlace(pearl,x,80-57*f);
  if(f<1)return;
  const hit=miniLane.findIndex(v=>Math.abs(v+drift-x)<=13);
  if(hit<0){tip('Aim the dots at a bubble.');fly=null;return}
  board.insertAdjacentHTML('beforeend',miniProp('splash piece'));
  miniPlace(board.querySelector('.splash'),x,23);
  orbs[hit].classList.add('pop-hit');pearl.hidden=true;
  grade(q.options[hit])
 }
 step(0);
 return {point,pick,step,key(k,repeat){
  if(repeat||fly!==null)return false;
  if(k===' '||k==='Enter'){pick(aim);return true}
  const next=miniArrow(k,aim);
  if(next===null)return false;
  aim=next;destination=miniLane[aim];return true
 }}
}
// Objective: Simulate a bouncing shot, destructible cover and the paddle in field coordinates.
// Expected output: One hit index or a continuing rebound, without skipped collisions.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function brickTick(s,dt){
 const steps=Math.ceil(dt/8);
 for(let i=0;i<steps;i++){
  const y0=s.y;
  s.x+=s.vx*dt/steps;
  s.y+=s.vy*dt/steps;
  if(s.x<3||s.x>97){s.x=bankX(s.x);s.vx=-s.vx}
  if(s.vy<0&&y0>40&&s.y<=40){
   const index=miniClamp(Math.floor(s.x/100*6),0,5);
   if(s.blocks[index]){s.blocks[index]=false;s.vy=-s.vy;s.y=40}
  }
  if(s.vy<0&&s.y<=22)return Math.min(2,Math.floor(s.x*.03));
  if(s.vy>0&&s.y>=84){
   if(Math.abs(s.x-s.paddle)>18)return -1;
   s.vy=-s.vy;
   s.y=84;
   s.vx=miniClamp((s.x-s.paddle)*.0022,-.032,.032)
  }
 }
 return null
}
// Objective: Let the child aim from a paddle, crack cover and keep the ball in play.
// Expected output: A moving paddle, six breakable blocks and three labelled bricks.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function brickPlay({board,q,grade,tip}){
 board.innerHTML=glints(24)+miniProp("lamp lamp-l")+miniProp("lamp lamp-r")+`${miniChoices(q,'answer-brick')}
 <div class="block-row">${'<i></i>'.repeat(6)}</div>
 <div class="brick-aim">${'<i class="piece"></i>'.repeat(12)}</div>
 <div class="piece paddle">${picture('furry')}</div><i class="piece fire-marble"></i>`;
 const paddle=board.querySelector('.paddle'),ball=board.querySelector('.fire-marble'),blocks=board.querySelectorAll('.block-row i');
 const dots=board.querySelector('.brick-aim'),targets=board.querySelectorAll('.answer-brick');
 const state={x:50,y:82,vx:0,vy:0,paddle:50,blocks:Array(6).fill(true)};
 let lane=1,aim=50;
 // Objective: Set the trajectory from the current paddle to a target.
 // Expected output: A launched ball or an updated paddle for a rebound.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function fire(x){
  if(state.vy!==0)return;
  state.x=state.paddle;state.y=82;state.vy=-.051;
  state.vx=(x-state.x)*.051/60;
  dots.hidden=true;tip('Slide the paddle to catch the ball!')
 }
 // Objective: Move the paddle or line up a new shot.
 // Expected output: Bounded movement, including taps on labelled targets.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function point(kind,x,y){
  if(kind==='cancel')return;
  if(state.vy!==0||y>68)state.paddle=miniClamp(x,15,85);
  if(!state.vy){
   aim=miniClamp(x,3,97);
   if(kind==='up')fire(aim)
  }
 }
 // Objective: Draw the brick and paddle simulation.
 // Expected output: A catch, a relaunch or an answer brick broken.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function step(dt){
  const outcome=state.vy===0?null:brickTick(state,dt);
  if(outcome===-1){
   state.vy=0;dots.hidden=false;
   tip('Tap the answer brick to try again.')
  }else if(outcome!==null){
   targets[outcome].classList.add('pop-hit');grade(q.options[outcome]);return
  }
  if(!state.vy){
   state.x=state.paddle;state.y=82;
   Array.from(dots.children).forEach((el,i)=>miniPlace(el,state.x+(aim-state.x)*(i+1)/13,82-60*(i+1)/13))
  }
  blocks.forEach((b,i)=>{
   if(!state.blocks[i]&&!b.classList.contains('cracked')){
    b.classList.add('cracked');
    board.querySelector('.brick-spark')?.remove();
    board.insertAdjacentHTML('beforeend',miniProp('piece brick-spark'));
    miniPlace(board.querySelector('.brick-spark'),(i+.5)*100/6,34)
   }
  });
  ball.classList.toggle('flying',!!state.vy);
  if(state.vy){
   const angle=Math.atan2(state.vy*board.clientHeight,state.vx*board.clientWidth);
   ball.style.setProperty('--angle',angle+'rad')
  }
  miniPlace(paddle,state.paddle,88);miniPlace(ball,state.x,state.y)
 }
 step(0);
 return {step,point,pick:i=>fire(miniLane[i]),key(k){
   if(k===' '||k==='Enter'){fire(aim);return true}
   if(state.vy&&['ArrowLeft','ArrowRight'].includes(k)){
    state.paddle=miniClamp(state.paddle+(k==='ArrowLeft'?-7:7),15,85);return true
   }
   const i=miniArrow(k,lane);if(i===null)return false;
   lane=i;aim=miniLane[i];return true
 }}
}

