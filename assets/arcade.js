'use strict';
// Short reading tasks fit the snake's three food tiles.
const wordPairs=[
 ['She ___ a red kite.','has','have','is','One girl has a kite.'],
 ['The kittens ___ home.','run','runs','is','The kittens are “they”. They run.'],
 ['The cat ___ milk every day.','drinks','drink','are','One cat drinks. Two cats drink.'],
 ['Does he ___ here?','live','lives','is','Use the base verb after does.'],
 ['Do they ___ a ball?','have','has','does','Use have after do.'],
 ['We ___ at the fair now.','are','am','is','Say “we are” together.'],
 ['I ___ hungry!','am','is','are','Say “I am hungry.”'],
 ['I ___ an umbrella when it rains.','take','takes','taking','Use the base verb after I.'],
 ['Daddy ___ a snack every day.','eats','eat','are','Daddy is one person.'],
 ['___ she like cats?','Does','Do','Has','Use does for she.'],
 ['My sisters ___ happy.','are','is','am','My sisters means more than one.'],
 ['One bird ___ over the tree.','flies','fly','are','For one bird, change fly to flies.'],
 ['She ___ to school every day.','walks','walk','are','One girl walks. Two girls walk.'],
 ['The kids go there ___ bus.','by','to','for','We travel by bus.'],
 ['I ___ my teeth every night.','brush','brushes','is','Use the base verb with I.'],
 ['My book ___ on the desk.','is','are','am','My book is one thing.']
];
// Objective: Vary short missing-word tasks.
// Expected output: Shuffled prompts and choices with hints.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function wordCards(){
 return shuffle(wordPairs).map(([prompt,key,b,c,hint])=>({prompt,key,hint,options:shuffle([key,b,c])}))
}
// Objective: Practise one or several times tables.
// Expected output: Products with plausible nearby alternatives.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function starCards(table){
 const first=table?[Number(table)]:[2,3,4,5,6,7,8,9,10];
 const rows=first.flatMap(a=>Array.from({length:10},(_,i)=>{
  const b=i+1,n=a*b;
  const near=shuffle([...new Set([n-a,n+a,n-b,n+b,n-1,n+1,n-2,n+2])].filter(v=>v>0&&v!==n&&v<=100));
  const options=shuffle([n,...near.slice(0,2)]).map(String);
  return {prompt:a+' × '+b+' = ?',key:String(n),options,hint:'Count '+a+' groups of '+b+'. '+(a-1)+' × '+b+' is '+(n-b)+'. Add '+b+' more.'}
 }));
 return shuffle(rows)
}
// Objective: Mix short tasks and reading in the finale.
// Expected output: Six prompts across four subjects.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function wizardCards(){
 const science=shuffle(deck.cards.filter(q=>q.subject==='New Science'));
 const facts=shuffle(deck.cards.filter(q=>q.subject==='Humanities'));
 // Objective: Adapt a learning card to the wizard round.
 // Expected output: A shuffled choice list with the original key and explanation.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const spell=q=>({prompt:q.prompt,key:q.key,options:shuffle(q.options),hint:q.explanation});
 const words=wordCards(),maths=starCards(0);
 return [words[0],maths[0],spell(science[0]),words[1],spell(facts[0]),maths[1]]
}
// Routes around occupied food when a child taps a word. Arrow controls still steer freely.
// Objective: Find a path that avoids other words.
// Expected output: A sequence of grid steps or an empty route.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function snakeRoute(body,goal,food,rows){
 const start=body[0];
 const queue=[[start,[]]],seen=new Set([start]);
 while(queue.length){
  const [pos,path]=queue.shift();
  if((Array.isArray(goal)?goal:food[goal]).includes(pos))return path;
  for(const d of [1,-1,9,-9]){
   const next=pos+d;
   if(!insideGrid(pos,next,rows)||seen.has(next)||body.slice(1,-1).includes(next)||food.some((f,i)=>i!==goal&&f.includes(next)))continue;
   seen.add(next);queue.push([next,[...path,d]])
  }
 }
 return []
}
// Objective: Prevent crossing an edge of the board.
// Expected output: Whether the next step remains on the grid.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function insideGrid(a,b,rows){
 return b>=0&&b<rows*9&&Math.abs(a%9-b%9)<=1
}
const gameSeconds={snake:30,bolts:20,pairs:60,chips:30};
// Objective: Show remaining seconds.
// Expected output: Compact timer markup with a clock icon.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
const timeBadge=seconds=>'<span class="game-clock" role="timer" aria-label="Time left">'+badge('clock')+'<b>'+seconds+'s</b></span>';
// Objective: Measure only active decision time.
// Expected output: A cancellation function and one expiry callback at zero.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function gameCountdown(seconds,frozen,expired,update){
 const duration=seconds*1000;
 let remaining=duration,last=performance.now();
 // Objective: Synchronise the badge and any moving targets.
 // Expected output: An elapsed-time update unless play is suspended.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const tick=()=>{
  const now=performance.now(),dt=now-last;
  last=now;
  if(!active||document.hidden||popup.open||frozen())return;
  const previous=Math.ceil(remaining/1000);
  remaining=Math.max(0,remaining-dt);
  const secondsLeft=Math.ceil(remaining/1000);
  if(previous!==secondsLeft){
   const clock=$('.game-clock');
   clock.querySelector('b').textContent=secondsLeft+'s';
   clock.classList.toggle('urgent',secondsLeft<=5)
  }
  if(update)update(duration-remaining);
  if(!remaining){stop();expired()}
 };
 // Objective: Discard time spent away from the tab.
 // Expected output: A fresh timestamp when visibility changes.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const resetTick=()=>{last=performance.now()};
 const handle=setInterval(tick,40);
 document.addEventListener('visibilitychange',resetTick);
 // Objective: Release the countdown on expiry or cancellation.
 // Expected output: Interval and visibility listener removed.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const stop=()=>{
  clearInterval(handle);
  document.removeEventListener('visibilitychange',resetTick)
 };
 return stop
}
// Objective: Give each standalone game a full-size entry.
// Expected output: Links and available resume markers.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function miniGames(){
 app.innerHTML=nav('Mini Games')+`<section class="sheet minilist"><h1>Pick a game</h1>
 <p>Play a quick round whenever you like.</p>
 ${[
  ['snake','fluffy','Word Snake','Find a word · '+gameSeconds.snake+'s'],
  ['bolts','fuzzy','Star Patrol','Zap a number · '+gameSeconds.bolts+'s'],
  ['chips','fat_daddy_eat','Potato Chip Crunch','Make a number · '+gameSeconds.chips+'s'],
  ['wizard','dark_wizard','Dark Wizard','Break the spell · No timer'],
  ['pairs','frizzy','Frizzy’s Pairs','Match 4 pairs · '+gameSeconds.pairs+'s'],
  ['castle','furry','Castle Battle','Classic fight · 3 HP']
 ].map(([id,art,name,hint])=>{
  const href=id==='castle'?'games/ninja-kitties/index.html?quick=castle':'games/trail/index.html?game='+id+'&mini=1';
  return `<a class="mini-entry ${id}" href="${href}">
  ${picture(art)}<span><strong>${name}</strong>
  <small>${hint}</small>
  ${data.arcade?.['mini-'+id]?'<b>Continue round</b>':''}</span>${icon('play',24)}</a>`
 }).join('')}</section>`
}
// Objective: Run independent story and practice sessions.
// Expected output: A game selection or a playable, resumable round.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function startArcade(){
 if(!params.has('game'))return miniGames();
 if(params.get('game')==='chips')return startChips();
 if(params.get('game')==='pairs')return startPairs();
 const mini=params.get('mini')==='1';
 const id=['bolts','wizard'].includes(params.get('game'))?params.get('game'):'snake';
 const t=stopFor(id),isSnake=id==='snake',boss=id==='wizard',shooter=id==='bolts';
 let total=boss?6:5;
 const slot=(mini?'mini-':'')+id;
 const arcade=data.arcade??={};
 let run=arcade[slot],lane=1,motion=0,dir=0,route=[],locked=false,waiting=true,paused=false;
 let q,food=[],fall=0,body=[],animation,wrong='',gesture,swiped=false;
 const base=mini?'games/trail/index.html':'index.html';
 let rows=9,waypoint=null,stopClock,wordInFlight=false;
 // Objective: Keep navigation consistent during play.
 // Expected output: A header with pause, back and home controls.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const controls=()=>nav(t.name,base,true);
 // Objective: Preserve the current round.
 // Expected output: Saved position without moving a standalone player through the story.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const storeRun=()=>{arcade[slot]=run;if(!mini)data.story=id;save()};
 // Objective: Cancel the previous question’s work.
 // Expected output: Movement, route and countdown cleared.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const stop=()=>{clearInterval(motion);stopClock?.();dir=0;route=[];waypoint=null;wordInFlight=false};
 // Objective: Respect pause and reduced motion.
 // Expected output: A bounded frame sequence and a completion callback.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const animate=(duration,draw,done)=>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let elapsed=0,previous;
  // Objective: Advance only visible gameplay.
  // Expected output: An animation frame or one completion.
  // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
  const frame=now=>{
   if(!active)return;
   if(paused||popup.open||document.hidden)previous=undefined;
   else{
    elapsed+=previous===undefined?0:Math.min(now-previous,65);
    previous=now;
    if(draw)draw(reduced?duration:elapsed);
    if(elapsed>=(reduced&&draw?350:duration))return done()
   }
   animation=requestAnimationFrame(frame)
  };
  animation=requestAnimationFrame(frame)
 };
 const instructions=isSnake?'You have '+gameSeconds.snake+' seconds to find each missing word. Eat it to grow!':shooter?'Tap the answer in '+gameSeconds.bolts+' seconds. Three in a row without a retry earns a super spell!':'Answer a question, then choose a kitty spell. Break all six links in the curse!';
 // Objective: Explain timing and controls before play.
 // Expected output: Settings and a choice to start or resume.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const drawStart=()=>{
  app.innerHTML=nav(t.name,base)+`<section class="sheet playstart"><div class="encounter ${id}">${picture(isSnake?'fluffy':shooter?'fuzzy':'furry')+picture(isSnake?'shadow_beast':shooter?'hollow':'dark_wizard')}</div>
   <h1>${t.name}</h1><p>${instructions}</p>
   ${shooter?`<label>Times table <select id="tablepick"><option value="">Mixed</option>${Array.from({length:10},(_,i)=>`<option>${i+1}</option>`).join('')}</select></label>
    <label class="toggle"><input type="checkbox" id="relax" ${matchMedia('(prefers-reduced-motion: reduce)').matches?'checked':''}> Keep targets still</label>`:''}
    ${mini&&!boss?'<label>Round length <select id="roundsize"><option value="5">5 questions</option><option value="10">10 questions</option></select></label>':''}
   ${run?act('Continue · '+run.pos+' / '+run.questions.length,'resumeGame')+act('Start again','newGame','plain'):act('Play','newGame')}
   <small>${isSnake?'Tap a spot to lead the snake, or tap a word.':shooter?'Or aim with the arrow keys and press Space.':'There’s time to read. Mistakes give you a clue.'}</small></section>`
 };
 // Objective: Initialise the selected round.
 // Expected output: An active question or the next saved step.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const begin=resume=>{
  if(!resume){
   const table=$('#tablepick')?.value;
   total=Number($('#roundsize')?.value)||total;
   run={pos:0,first:0,streak:0,questions:(boss?wizardCards():isSnake?wordCards():starCards(table)).slice(0,total),still:!!$('#relax')?.checked,tries:0}
  }
  total=run.questions.length;active=true;waiting=false;storeRun();if(run.solved)finishTurn(false);else play()
 };
 // Objective: Show the current body and destination.
 // Expected output: A refreshed grid overlay.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const drawSnake=()=>{
  const spot=$('#spot');
  if(spot){
   spot.hidden=waypoint===null;
   if(waypoint!==null){
    spot.style.left=(waypoint%9+.5)*100/9+'%';
    spot.style.top=(Math.floor(waypoint/9)+.5)*100/rows+'%'
   }
  }
  const trace=body.map(p=>(p%9+.5)+','+(Math.floor(p/9)+.5)).join(' ');
  const cord='<svg class="snakecord" viewBox="0 0 9 '+rows+'" preserveAspectRatio="none"><polyline points="'+trace+'" fill="none" stroke="#70b944" stroke-width=".51" stroke-linejoin="round"/></svg>';
  $('#tail').innerHTML=cord+body.map((pos,i)=>`<i class="segment ${i?'':'snout'}" style="left:${(pos%9+.5)*100/9}%;top:${(Math.floor(pos/9)+.5)*100/rows}%;z-index:${16-i}">${i?'':'<b></b>'}</i>`).join('')
 };
 // Objective: Advance one safe grid step.
 // Expected output: Updated position or a single answer at the food tile.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const snakeMove=()=>{
  if(paused||document.hidden||popup.open||locked||!dir&&!route.length)return;
  if(route.length)dir=route.shift();
  const next=body[0]+dir;
  if(!insideGrid(body[0],next,rows)){dir=0;wordInFlight=false;return}
  const collision=body.slice(0,-1).indexOf(next);
  if(collision>0){if(collision===1&&!route.length){body.reverse();drawSnake()}dir=0;route=[];wordInFlight=false;return}
  const eaten=food.findIndex(f=>f.includes(next));
  body.unshift(next);if(eaten<0||q.options[eaten]!==q.key)body.pop();
  if(waypoint===next){dir=0;route=[];waypoint=null}
  drawSnake();
  if(eaten>=0){app.querySelectorAll('.food')[eaten].hidden=true;answer(eaten)}
 };
 // Objective: Highlight the keyboard target.
 // Expected output: A bounded active lane.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const aim=i=>{
  lane=Math.max(0,Math.min(q.options.length-1,i));
  app.querySelectorAll('.invader').forEach((b,n)=>b.classList.toggle('aimed',n===lane))
 };
 // Objective: Commit the star selection before the deadline.
 // Expected output: One launch with the countdown stopped.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const fire=()=>{
  cancelAnimationFrame(animation);
  if(!run.still&&fall<entryDuration){
   fall=entryDuration;
   drawWave(fall,false)
  }
  locked=true;clearInterval(motion);stopClock?.();
  const combo=run.streak===2&&q.options[lane]===q.key;
  launchPatrol(app.querySelectorAll('.invader')[lane],combo,animate,()=>answer(lane))
 };
 // Objective: Start or retry a prompt.
 // Expected output: A fresh board and the appropriate clock.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const play=(grow=false)=>{
  stop();q=run.questions[run.pos];lane=1;fall=0;locked=false;wrong='';
  const left=total-run.pos;
  let stage='';
  if(isSnake){
   if(!grow){
    rows=innerHeight>innerWidth*1.45?11:9;
    const middle=9*Math.floor(rows/2),tailLength=3+run.pos;
    body=Array.from({length:tailLength},(_,i)=>i<6?middle+5-i:middle+9+i-6)
   }
   const spots=shuffle([1,Math.floor(rows/2),rows-2].flatMap(y=>[0,3,6].map(x=>9*y+x)));
   food=[];
   for(const pos of spots){
    const cells=[pos,pos+1,pos+2];
    if(cells.some(cell=>body.includes(cell))||food.some(group=>Math.abs(group[0]-pos)===3))continue;
    const trial=[...food,cells];
    if(trial.every((_,i)=>snakeRoute(body,i,trial,rows).length))food=trial;
    if(food.length===3)break
   }
   if(food.length!==3){
    const middle=9*Math.floor(rows/2);
    body=Array.from({length:3+run.pos},(_,i)=>i<6?middle+5-i:middle+9+i-6);
    food=[[9,10,11],[15,16,17],[rows*9-15,rows*9-14,rows*9-13]]
   }
   stage=`<div class="snakeboard board" style="--rows:${rows}"><i id="spot" hidden></i><div id="tail"></div>${q.options.map((v,i)=>`<button class="food" style="left:${(food[i][0]%9)*100/9+1}%;top:${Math.floor(food[i][0]/9)*100/rows}%" data-game="word" data-i="${i}">${esc(v)}</button>`).join('')}</div>`;
  }else if(shooter){
   fillWave(q);storeRun();
   stage=flyingScene(q,patrolKitties[run.pos%3],run.still)
  }else{
   stage=wizardArena(left,total)+`
   <div class="answers" id="attacks">${q.options.map((o,i)=>`<button class="btn option answer" data-game="spell" data-i="${i}">${esc(o)}</button>`).join('')}</div>`
  }
  const streak=shooter?'<span class="streak" aria-label="Super spell '+(run.streak||0)+' of 3">'+[0,1,2].map(i=>'<i class="'+(i<run.streak?'full':'')+'">'+icon('star',23)+'</i>').join('')+'</span>':'';
  app.className=boss?'battlefield':'fullscreen '+id;
  app.innerHTML=controls()+`<section class="sheet arcade"><div class="roundline"><strong>${run.pos} / ${total}</strong><div class="steps">${run.questions.map((_,i)=>'<i class="'+(i<run.pos?'lit':'')+'"></i>').join('')}</div>${streak}${boss?'':timeBadge(gameSeconds[id])}</div>
   <h1 class="prompt">${esc(q.prompt)}</h1>${stage}<div id="verdict" role="status"></div>
   <small>${boss?'Choose the answer to charge a spell.':isSnake?'Tap a spot or a word to lead the snake.':'Tap the answer to send your kitty!'}</small></section>`;
  if(isSnake){drawSnake();motion=setInterval(snakeMove,195)}
  if(shooter)drawWave(0,run.still);
  if(!boss){
   const moving=shooter&&!run.still;
   // Objective: Wait until targets are visible.
   // Expected output: One countdown shared with the wave.
   // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
   const startClock=()=>{
    stopClock=gameCountdown(gameSeconds[id],()=>paused||locked||wordInFlight,()=>answer(-1),
     moving?ms=>{fall=entryDuration+ms;drawWave(fall,false)}:null)
   };
   if(moving){
    animate(entryDuration,ms=>{fall=ms;drawWave(fall,false)},startClock)
   }else startClock()
  }
  if(boss&&run.charged)chooseSpell()
 };
 // Objective: Advance after feedback.
 // Expected output: Next question or a completion star and summary.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const finishTurn=(grow=true)=>{
  run.pos++;run.tries=0;run.charged=false;run.solved=false;
  if(run.pos<total){storeRun();play(grow);return}
  active=false;waiting=true;delete arcade[slot];if(!mini)data.story=nextStop(id);stamp(slot);
  app.className='';
  app.innerHTML=nav(t.name,base)+`<section class="sheet playstart"><div class="score">${icon('star',52)} ${total} solved</div>
  ${run.first==null?'':'<p>On the first try · '+run.first+' / '+total+'</p>'}
  <h1>${boss?'Morning is back!':'Stage clear!'}</h1>${say(boss?'fat_daddy_eat':isSnake?'fluffy':'fuzzy',mini?(isSnake?'The snake grew '+total+' times!':shooter?'You lit up '+total+' stars!':'The curse is broken!'):t.ending)}
  ${mini?'':link(boss?'Back to the cave':'Go deeper',mapPath(data.story))}${link('Play again',trailLink(t)+(mini?'&mini=1':''),mini?'primary':'plain')+link('Mini Games','games/trail/index.html','text')}</section>`
 };
 // Objective: Reward a correct wizard answer.
 // Expected output: Spell choices without a countdown.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const chooseSpell=()=>{
  locked=false;
  $('.arcade>small').textContent=run.pos===total-1?'All three kitties will help!':'Each spell breaks one link.';
  $('#attacks').innerHTML='<h2>'+(run.pos===total-1?'Team spell! Pick the leader.':'Choose a spell!')+'</h2><div class="spells">'+['Fireball','Ice Spikes','Lightning'].map((v,i)=>`<button data-game="cast" data-i="${i}">${picture(['furry','fluffy','fuzzy'][i]+'_attack')}${v}</button>`).join('')+'</div>'
 };
 // Objective: Grade a single attempt.
 // Expected output: Recorded result, hint or success transition.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const answer=i=>{
  stop();locked=true;const ok=q.options[i]===q.key;
  chime(ok);
  data.attempts.push({type:'check',level:t.name,prompt:q.prompt,answer:q.options[i]??'Time ran out',ok,help:run.tries>0,repeat:data.attempts.some(a=>a.prompt===q.prompt),when:Date.now()});
  if(!ok){
   run.tries++;run.streak=0;storeRun();
   // Objective: Explain an incorrect or expired attempt.
   // Expected output: A dialog offering another try at the same task.
   // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
   const retry=()=>{
    wrong=i<0?'Time’s up!':'Try again.';
    dialog(`<h2>${wrong}</h2><p>${esc(q.hint)}</p>${act('Try again','retryGame')}${shooter&&!run.still?act('Keep targets still','holdStars','plain'):''}`)
   };
   if(boss)wizardCounter(animate,retry);
   else retry();
   return
  }
  if(run.tries===0&&run.first!=null)run.first++;
  if(boss){
   run.charged=true;storeRun();chooseSpell();
   return
  }
  $('.board').classList.add('win');
  if(shooter){
   const b=app.querySelectorAll('.invader')[i];
   b.classList.add('burst');
   $('.arcade>small').textContent='You caught it!';
   sprinkle($('.board'),parseFloat(b.style.left),parseFloat(b.style.top),$('.combo')?flames[$('#pilot').dataset.hero]:'vfx_star');
   const chain=run.tries===0?(run.streak||0)+1:0;
   run.streak=chain%3;
   app.querySelectorAll('.streak i').forEach((el,n)=>el.classList.toggle('full',n<chain));
  }
  run.solved=true;storeRun();
  const solved=isSnake?q.prompt.replace('___',q.key):q.prompt.replace('?',q.key);
  $('#verdict').innerHTML='<p class="feedback yes">'+($('.combo')?'Super spell! ':'')+esc(solved)+'</p>';
  animate(1000,null,finishTurn)
 };
 // Objective: Prevent repeat taps on a charged spell.
 // Expected output: Saved progress and one spell animation.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const cast=i=>{
  locked=true;run.solved=true;storeRun();
  $('#attacks').inert=true;
  wizardCast(i,total-run.pos-1,total,animate,finishTurn)
 };
 // Objective: Route keyboard and pointer actions.
 // Expected output: A valid game move while input is enabled.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const control=(action,n)=>{
  if(waiting||paused||locked||popup.open||wordInFlight)return;
  if(action==='steer'){
   waypoint=null;
   if(n===body[1]-body[0]){body.reverse();drawSnake()}
   dir=n;route=[];snakeMove()
  }
  if(action==='spot'){
   const foodAt=food.findIndex(f=>f.includes(n));
   if(foodAt>=0)return control('word',foodAt);
   dir=0;route=snakeRoute(body,[n],food,rows);
   waypoint=route.length?n:null;
   drawSnake();snakeMove()
  }
  if(action==='word'){waypoint=null;route=snakeRoute(body,n,food,rows);
   if(!route.length){body.reverse();drawSnake();route=snakeRoute(body,n,food,rows)}
   if(!route.length){play();return}
   dir=0;wordInFlight=true;snakeMove()}
  if(action==='aim'){
   if(Math.abs(n)===1&&Math.floor((lane+n)/3)!==Math.floor(lane/3))return;
   if(lane+n>=0&&lane+n<q.options.length)aim(lane+n)
  }
  if(action==='zap'){aim(n);fire()}
  if(action==='shoot')fire();
  if(action==='spell')answer(n);
  if(action==='cast')cast(n)
 };
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.game==='word'&&swiped){swiped=false;return}
  if(b.dataset.game)return control(b.dataset.game,+b.dataset.i);
  if(b.dataset.act==='newGame'||b.dataset.act==='resumeGame')return begin(b.dataset.act==='resumeGame');
  if(b.dataset.act==='holdStars'){run.still=true;storeRun()}
  if(['holdStars','retryGame'].includes(b.dataset.act))popup.close()
 });
 document.addEventListener('keydown',e=>{
  if(waiting||popup.open||boss||e.altKey||e.metaKey||e.ctrlKey)return;
  const d={ArrowUp:-9,ArrowLeft:-1,ArrowRight:1,ArrowDown:9}[e.key];
  if(isSnake&&d){e.preventDefault();if(!e.repeat)control('steer',d)}
  if(shooter&&(d||e.code==='Space')){
   e.preventDefault();
   const shift=Math.abs(d)===9?d/3:d;
   if(!e.repeat)control(d?'aim':'shoot',shift)
  }
 });
 app.onpointerdown=e=>{if(isSnake&&!locked&&!waiting&&e.target.closest('.snakeboard')){swiped=false;gesture=[e.clientX,e.clientY]}};
 app.onpointerup=e=>{
  if(!gesture||!isSnake)return;
  const x=e.clientX-gesture[0],y=e.clientY-gesture[1];gesture=null;
  if(Math.max(Math.abs(x),Math.abs(y))>15){
   swiped=true;control('steer',Math.abs(x)>Math.abs(y)?Math.sign(x):9*Math.sign(y))
  }else if(!e.target.closest('button')&&!locked){
   const board=$('.snakeboard'),area=board.getBoundingClientRect();
   const x=Math.floor((e.clientX-area.left-board.clientLeft)*9/board.clientWidth);
   const y=Math.floor((e.clientY-area.top-board.clientTop)*rows/board.clientHeight);
   if(x>=0&&x<9&&y>=0&&y<rows)control('spot',y*9+x)
  }
 };
 app.onpointercancel=()=>{gesture=null};
 document.addEventListener('visibilitychange',()=>{paused=document.hidden});
 window.addEventListener('blur',()=>{if(!popup.open&&!waiting&&active){paused=true;navAction('pause')}});
 window.addEventListener('focus',()=>{paused=document.hidden});
 popup.addEventListener('close',()=>{paused=document.hidden;if(wrong&&!popup.open)play()});
 window.addEventListener('pagehide',e=>{if(!e.persisted){stop();cancelAnimationFrame(animation)}});
 drawStart()
}


// Frizzy’s Pairs keeps the question and answer sides separate for early readers.
// Objective: Offer visible or hidden arithmetic pairs.
// Expected output: A resumable four-pair board.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function startPairs(){
 const slots=data.arcade??={},base='games/trail/index.html',slot='mini-pairs';
 let run=slots[slot],left=null,right=null,busy=false,delay,stopClock;
 // Objective: Count completed matches.
 // Expected output: The number of pairs already solved.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const pairs=()=>run.matches.length;
 // Objective: Choose four different answers.
 // Expected output: An independent shuffled board in the selected mode.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const begin=()=>{
  const times=$('#pairType').value==='times';
  const used=new Set(),choices=[];
  for(const q of times?starCards(0):shuffle(Array.from({length:18},(_,i)=>{
   const n=i+3,a=1+Math.floor(Math.random()*(n-1));
   return {prompt:a+' + '+(n-a),key:String(n)}
  }))){
   if(used.has(q.key))continue;
   used.add(q.key);choices.push({sum:q.prompt.replace(' = ?',''),answer:q.key});
   if(choices.length===4)break
  }
  run=slots[slot]={choices,order:shuffle([0,1,2,3]),memory:$('#memory').checked,matches:[],turns:0};
  save();startBoard()
 };
 // Objective: Start a fresh minute without losing matches.
 // Expected output: A running clock that pauses during feedback.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const startBoard=()=>{
  stopClock?.();
  draw(true);
  stopClock=gameCountdown(gameSeconds.pairs,()=>busy,()=>{
   left=right=null;
   dialog('<h2>Time’s up!</h2><p>'+pairs()+' of 4 pairs found. Keep your pairs and try another minute.</p>'+act('Keep going','dismiss'));
   popup.addEventListener('close',startBoard,{once:true})
  })
 };
 // Objective: Reflect pair selections without restarting time.
 // Expected output: Updated cards with the existing badge.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const draw=(reset=false)=>{
  active=true;
  const timer=reset?null:$('.game-clock');
  // Objective: Hide unrevealed values in memory mode.
  // Expected output: One accessible sum or answer control.
  // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
  const card=(i,side)=>{
   const matched=run.matches.includes(i);
   const open=!run.memory||matched||(side==='sum'?left:right)===i;
   const label=open?run.choices[i][side]:side==='sum'?'Sum '+(i+1):'Answer '+(run.order.indexOf(i)+1);
   return `<button data-pair="${side}" data-i="${i}" class="pair-card ${matched?'matched':''}" aria-label="${label}" aria-pressed="${(side==='sum'?left:right)===i}" ${matched?'disabled':''}>${open?label:icon('paw',32)}${matched?icon('check',21):''}</button>`
  };
  app.innerHTML=nav('Frizzy’s Pairs',base,true)+`<section class="sheet paired">
   <div class="roundline"><strong>${pairs()} / 4</strong><div class="steps">${run.choices.map((_,i)=>'<i class="'+(i<pairs()?'lit':'')+'"></i>').join('')}</div>${timeBadge(gameSeconds.pairs)}</div>
   <h1 class="prompt">Match each sum to its answer.</h1>
   <div class="pair-grid"><div><h2>Sums</h2>${run.choices.map((_,i)=>card(i,'sum')).join('')}</div>
   <div><h2>Answers</h2>${run.order.map(i=>card(i,'answer')).join('')}</div></div>
   <div id="pair-note" role="status">${say('frizzy',left===null&&right===null?'Pick one card from each side.':left===null?'Now find the sum.':'Now find the answer.')}</div>
  </section>`;
  if(timer)$('.game-clock').replaceWith(timer)
 };
 // Objective: Resolve pair feedback after pauses.
 // Expected output: The next selection or a completed round.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const finish=()=>{
  if(popup.open||document.hidden){delay=setTimeout(finish,150);return}
  left=right=null;busy=false;
  if(pairs()<4)return draw();
  active=false;stopClock?.();delete slots[slot];stamp(slot);
  app.innerHTML=nav('Frizzy’s Pairs',base)+`<section class="sheet paired"><div class="score">${icon('star',50)} 4 pairs!</div>
  ${say('frizzy','You matched them all in '+run.turns+' turns!')}
  ${run.choices.map(c=>'<h2>'+c.sum+' = '+c.answer+'</h2>').join('')}
  ${link('Play again',base+'?game=pairs&mini=1')+link('Mini Games',base,'plain')}</section>`
 };
 app.innerHTML=nav('Frizzy’s Pairs',base)+`<section class="sheet playstart"><div class="encounter">${picture('frizzy')+picture('fluffy')}</div>
  <h1>Frizzy’s Pairs</h1><p>Find four pairs in ${gameSeconds.pairs} seconds. Tap a sum and the number that goes with it.</p>
  <label>Practise <select id="pairType"><option value="add">Addition to 20</option><option value="times">Times tables</option></select></label>
  <label class="toggle"><input type="checkbox" id="memory"> Hide cards for a memory game</label>
  ${run?act('Continue · '+pairs()+' / 4','resumePairs')+act('Start again','newPairs','plain'):act('Play','newPairs')}</section>`;
 app.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled||busy||popup.open)return;
  if(b.dataset.act==='newPairs')return begin();
  if(b.dataset.act==='resumePairs')return pairs()===4?finish():startBoard();
  const side=b.dataset.pair;if(!side||!active)return;
  if(side==='sum')left=+b.dataset.i;else right=+b.dataset.i;
  draw();
  if(left===null||right===null){
   app.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});return
  }
  busy=true;
  const ok=left===right,c=run.choices[left];
  run.turns++;chime(ok);
  if(ok)run.matches.push(left);
  save();
  $('#pair-note').innerHTML='<p class="feedback '+(ok?'yes':'no')+'">'+(ok?c.sum+' = '+c.answer:'Try again. '+c.sum+' is not '+run.choices[right].answer+'.')+'</p>';
  delay=setTimeout(finish,ok?800:1400)
 });
 window.addEventListener('pagehide',()=>clearTimeout(delay))
}
