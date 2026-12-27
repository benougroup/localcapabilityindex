'use strict';
// The wizard and Word Snake use all three choices.
const wordPairs=[
 ['She ___ a red kite.','has','have','is','One girl has a kite.'],
 ['The kittens ___ home.','run','runs','is','The kittens are “they”. They run.'],
 ['The cat ___ milk every day.','drinks','drink','are','One cat drinks. Two cats drink.'],
 ['Does he ___ here?','live','lives','is','Say “Does he live here?” Leave off the s.'],
 ['Do they ___ a ball?','have','has','does','Say “Do they have …?”'],
 ['We ___ at the fair now.','are','am','is','Say “we are” together.'],
 ['I ___ hungry!','am','is','are','Say “I am hungry.”'],
 ['I ___ an umbrella when it rains.','take','takes','taking','Say “I take” and “she takes”.'],
 ['Daddy ___ a snack every day.','eats','eat','are','Daddy is one person.'],
 ['___ she like cats?','Does','Do','Has','Start with “Does she …?”'],
 ['My sisters ___ happy.','are','is','am','Two sisters are “they”. Say “they are”.'],
 ['One bird ___ over the tree.','flies','fly','are','For one bird, change fly to flies.'],
 ['She ___ to school every day.','walks','walk','are','One girl walks. Two girls walk.'],
 ['The kids go there ___ bus.','by','to','for','We travel by bus.'],
 ['I ___ my teeth every night.','brush','brushes','is','Say “I brush” and “she brushes”.'],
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
const gameSeconds={snake:30,bolts:20,pairs:60,chips:30};
// Objective: Show remaining seconds.
// Expected output: Compact timer markup with a clock icon.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
const timeBadge=seconds=>'<span class="game-clock" role="timer" aria-label="Time left">'+badge('clock')+'<b>'+seconds+'s</b></span>';
// Objective: Measure only active decision time.
// Expected output: A cancellation function and one expiry callback at zero.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
function gameCountdown(seconds,frozen,expired,update){
 const duration=seconds*1000;
 let remaining=duration,last=performance.now(),stopped=false;
 // Objective: Synchronise the badge and any moving targets.
 // Expected output: An elapsed-time update unless play is suspended.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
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
  if(!remaining&&!stopped){stop();expired()}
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
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
 const stop=()=>{
  stopped=true;clearInterval(handle);
  document.removeEventListener('visibilitychange',resetTick)
 };
 return stop
}
// Objective: Give each standalone game a full-size entry.
// Expected output: Links and available resume markers.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-SEVEN
function miniGames(){
 app.innerHTML=nav('Mini Games')+`<section class="sheet minilist"><h1>Pick a game</h1>
 <p>Choose a game to start or carry on.</p>
 <h2>Arcade</h2>
 ${miniShelf.map(g=>`<a class="mini-entry new-mini ${g.id}" href="games/trail/index.html?game=${g.id}&mini=1">
  ${miniMark(g.id)}<span><strong>${g.name}</strong><small>${g.short} · ${g.seconds}s</small>
  ${data.arcade?.['mini-'+g.id]?'<b>Continue round</b>':''}</span>${icon('play',24)}</a>`).join('')}
 <h2>More games</h2>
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
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-SEVEN
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-RIVALS
function startArcade(){
 if(!params.has('game'))return miniGames();
 const standalone=miniShelf.find(g=>g.id===params.get('game'));
 if(standalone)return startMiniRound(standalone);
 if(params.get('game')==='chips')return startChips();
 if(params.get('game')==='pairs')return startPairs();
 const mini=params.get('mini')==='1';
 const id=['bolts','wizard'].includes(params.get('game'))?params.get('game'):'snake';
 const t=stopFor(id),isSnake=id==='snake',boss=id==='wizard',shooter=id==='bolts';
 let total=boss?6:5;
 const slot=(mini?'mini-':'')+id;
 const arcade=data.arcade??={};
 let run=arcade[slot],lane=1,locked=false,waiting=true,paused=false;
 let q,snake,drawSnake,cells,noticeUntil,animation,wrong='',gesture,stopClock;
 const base=mini?'games/trail/index.html':'index.html';
 // Objective: Keep navigation consistent during play.
 // Expected output: A header with pause, back and home controls.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const controls=()=>nav(t.name,base,true);
 // Objective: Preserve the current round.
 // Expected output: Saved position without moving a standalone player through the story.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const storeRun=()=>{arcade[slot]=run;if(!mini)data.story=id;save()};
 // Objective: Cancel the previous question’s work.
 // Expected output: Motion, pointer gestures and countdown cleared.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
 const stop=()=>{stopClock?.();stopClock=null;gesture=null};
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
 const instructions=isSnake?'Find the missing word. Each word floats in two bubbles. Eat either one! Dodge bombs, rocks and rival snakes. Let a rival hit your tail to win a shield.':shooter?'Find the answer on a star. Shoot it before it hits your kitty! A miss costs one heart.':'Get one answer right. Pick a kitty to cast a spell. Six spells bring back the sun!';
 // Objective: Explain timing and controls before play.
 // Expected output: Settings and a choice to start or resume.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
 const drawStart=()=>{
  app.innerHTML=nav(t.name,base)+`<section class="sheet playstart"><div class="encounter ${id}">${picture(isSnake?'fluffy':shooter?'fuzzy':'furry')+sceneFriend(isSnake?'snake':shooter?'hollow':'dark_wizard')}</div>
   <h1>${t.name}</h1><p>${instructions}</p>
   ${shooter?`<label>Times table <select id="tablepick"><option value="">Mixed</option>${Array.from({length:10},(_,i)=>`<option>${i+1}</option>`).join('')}</select></label>
    <label class="toggle"><input type="checkbox" id="relax" ${matchMedia('(prefers-reduced-motion: reduce)').matches?'checked':''}> Keep stars still</label>`:''}
    ${mini&&!boss?'<label>Round length <select id="roundsize"><option value="5">5 questions</option><option value="10">10 questions</option></select></label>':''}
   ${run?act('Continue · '+run.pos+' / '+run.questions.length,'resumeGame')+act('Start again','newGame','plain'):act('Play','newGame')}
   <small>${isSnake?'Your green snake keeps moving. Swipe, tap or use the arrow keys to turn. 30 seconds per word.':shooter?'Slide to aim and lift to fire, or use ← → and Space. 20 seconds per wave.':'There’s time to read. Mistakes give you a clue.'}</small></section>`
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
 // Objective: Move independently of taps and keep arcade collisions separate from grading.
 // Expected output: One turn per cell, shield or heart loss on impact and one grade per word.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
 // Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-RIVALS
 const snakeMove=elapsed=>{
  const steps=elapsed/snakeStep;
  while(cells<Math.floor(steps)){
   const {word,impact,defeated,blast}=advanceSnake(snake,q.options.indexOf(q.key));
   cells++;
   if(blast){
    const board=$('.snakeboard');
    board.querySelector('.sparks')?.remove();
    sprinkle(board,50,50,'flame_red')
   }
   if(impact||defeated){
    const hurt=impact&&impact!=='Blocked';
    if(hurt&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     $('.snakeboard').animate([{boxShadow:'inset 0 0 42px 12px #ff5351'},{boxShadow:'inset 0 0 0 transparent'}],{duration:480})
    }
    if(hurt){
     run.hearts--;
     $('.hearts').outerHTML=patrolHearts(run.hearts);storeRun()
    }
    const notice=$('.snake-notice');
    notice.textContent=hurt?impact+'! −1 ♥':defeated?'Rival out! +1 shield':'Shield saved you!';
    notice.classList.toggle('hurt',!!hurt);
    noticeUntil=elapsed+1450;
    if(!run.hearts){
     drawSnake(0);stop();locked=true;wrong='Bump!';
     dialog('<h2>Take a breather!</h2><p>You kept your words. Steer clear of the other snakes, rocks and bombs.</p>'+act('Refill hearts and retry','retryGame'));
     return
    }
   }
   if(word>=0){
    if(q.options[word]===q.key)$('#tail').insertAdjacentHTML('beforeend','<i class="segment"></i>');
    drawSnake(0);
    popSnakeWords();
    return answer(word)
   }
   if(passedWords(snake)){
    popSnakeWords();
    placeSnakeWords(snake,q.options.length);
    drawSnake(0,q.options)
   }
  }
  if(elapsed>=noticeUntil&&noticeUntil){$('.snake-notice').textContent='';noticeUntil=0}
  drawSnake(steps-cells)
 };
 // Objective: Move the kitty to the currently aimed lane.
 // Expected output: An aligned cat, sight and target for keyboard or touch.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
 const aim=i=>{
  const previous=lane;
  lane=Math.max(0,Math.min(q.options.length-1,i));
  $('.sky').style.setProperty('--lane',12.5+lane*25+'%');
  if(previous!==lane)$('#pilot').style.setProperty('--face',lane<previous?-1:1);
  app.querySelectorAll('.invader').forEach((b,n)=>b.classList.toggle('aimed',n===lane))
 };
 // Objective: Lock a shot to the selected star before the deadline.
 // Expected output: One launch with the countdown stopped.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
 const fire=()=>{
  locked=true;stop();
  const combo=run.streak===2&&q.options[lane]===q.key;
  launchPatrol(app.querySelectorAll('.invader')[lane],combo,animate,()=>answer(lane))
 };
 // Objective: Start or retry a prompt.
 // Expected output: An updated board and timer, keeping the live snake field between bubbles.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
 // Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-RIVALS
 const play=(keepField=false)=>{
  stop();q=run.questions[run.pos];lane=1;locked=false;wrong='';
  const left=total-run.pos;
  let stage='';
  if(!boss&&!run.hearts)run.hearts=3;
  if(isSnake){
   snakeChoices(q);
   if(!keepField)snake=newSnake(run.pos);
   placeSnakeWords(snake,q.options.length);
   cells=0;noticeUntil=keepField?1800:0;
   storeRun();
   if(keepField){
    // Keep the field, rivals, body and any queued turns alive between pickups.
    $('.prompt').textContent=q.prompt;
    $('.roundline strong').textContent=run.pos+' / '+total;
    $('.steps').children[run.pos-1]?.classList.add('lit');
    $('.game-clock b').textContent=gameSeconds.snake+'s';
    $('.game-clock').classList.remove('urgent');
    const prev=run.questions[run.pos-1],notice=$('.snake-notice');
    notice.classList.toggle('hurt',!!run.tries);
    notice.textContent=run.tries?q.hint:prev.prompt.replace('___',prev.key);
    drawSnake(0,q.options);
    stopClock=gameCountdown(gameSeconds.snake,()=>paused||locked,()=>answer(-1),snakeMove);
    return
   }
   stage=snakeScene(q,snake)
  }else if(shooter){
   fillWave(q);
   storeRun();
   stage=flyingScene(q,patrolKitties[run.pos%3],run.still)
  }else{
   stage=wizardArena(left,total)+`
   <div class="answers" id="attacks">${q.options.map((o,i)=>`<button class="btn option answer" data-game="spell" data-i="${i}">${esc(o)}</button>`).join('')}</div>`
  }
  const streak=shooter?'<span class="streak" aria-label="Super spell '+(run.streak||0)+' of 3">'+[0,1,2].map(i=>'<i class="'+(i<run.streak?'full':'')+'">'+icon('star',23)+'</i>').join('')+'</span>':'';
  app.className=boss?'battlefield':'fullscreen '+id;
  app.innerHTML=controls()+`<section class="sheet arcade"><div class="roundline"><strong>${run.pos} / ${total}</strong><div class="steps">${run.questions.map((_,i)=>'<i class="'+(i<run.pos?'lit':'')+'"></i>').join('')}</div>${boss?'':patrolHearts(run.hearts)+streak+timeBadge(gameSeconds[id])}</div>
   <h1 class="prompt">${esc(q.prompt)}</h1>${stage}<div id="verdict" role="status"></div>
   <small>${boss?'Choose the answer to charge a spell.':isSnake?'Swipe or tap to turn the green snake.':'Slide to aim. Lift to fire!'}</small></section>`;
  if(isSnake){
   drawSnake=snakeCamera(snake);drawSnake(0,q.options)
  }
  if(shooter){aim(lane);drawWave(0,run.still)}
  if(!boss){
   stopClock=gameCountdown(gameSeconds[id],()=>paused||locked,()=>answer(-1),
    isSnake?snakeMove:ms=>drawWave(ms,run.still))
  }
  if(boss&&run.charged)chooseSpell()
 };
 // Objective: Advance after feedback.
 // Expected output: Next question or a completion star and summary.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
 const finishTurn=(keepField=true)=>{
  run.pos++;run.tries=0;run.charged=false;run.solved=false;
  if(run.pos<total){storeRun();play(keepField);return}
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
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
 // Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-RIVALS
 const answer=i=>{
  if(isSnake&&i<0)popSnakeWords();
  stop();locked=true;const ok=q.options[i]===q.key;
  chime(ok);
  data.attempts.push({type:'check',level:t.name,prompt:q.prompt,answer:q.options[i]??'Time ran out',ok,help:run.tries>0,repeat:data.attempts.some(a=>a.prompt===q.prompt),when:Date.now()});
  if(!ok){
   run.tries++;run.streak=0;
   if(isSnake&&i>=0)return play(true);
   if(shooter)run.hearts--;
   storeRun();
   // Objective: Explain an incorrect or expired attempt.
   // Expected output: A dialog offering another try at the same task.
   // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
   // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
   const retry=()=>{
    wrong=shooter&&!run.hearts?'Rest your kitty!':i<0?'Time’s up!':'Try again.';
    dialog(`<h2>${wrong}</h2><p>${esc(q.hint)}</p>${act(shooter&&!run.hearts?'Refill hearts and retry':'Try again','retryGame')}${shooter&&!run.still?act('Keep stars still','holdStars','plain'):''}`)
   };
   if(boss)wizardCounter(animate,retry);
   else if(shooter)patrolInjury(lane,run.hearts,animate,retry);
   else retry();
   return
  }
  if(run.tries===0&&run.first!=null)run.first++;
  if(boss){
   run.charged=true;storeRun();chooseSpell();
   return
  }
  if(!isSnake||run.pos+1===total)$('.board').classList.add('win');
  if(shooter){
   const b=app.querySelectorAll('.invader')[i];
   b.classList.add('burst');
   $('.arcade>small').textContent='Great shot!';
   sprinkle($('.board'),parseFloat(b.style.left),parseFloat($('.sky').style.getPropertyValue('--row')),$('.combo')?flames[$('#pilot').dataset.hero]:'vfx_star');
   const chain=run.tries===0?(run.streak||0)+1:0;
   run.streak=chain%3;
   app.querySelectorAll('.streak i').forEach((el,n)=>el.classList.toggle('full',n<chain));
  }
  run.solved=true;storeRun();
  if(isSnake&&run.pos+1<total)return finishTurn();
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
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
 const control=(action,n)=>{
  if(waiting||paused||locked||popup.open)return;
  if(action==='steer')steerSnake(snake,n);
  if(action==='aim')aim(lane+n);
  if(action==='zap'){aim(n);fire()}
  if(action==='shoot')fire();
  if(action==='spell')answer(n);
  if(action==='cast')cast(n)
 };
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.game)return control(b.dataset.game,+b.dataset.i);
  if(b.dataset.act==='newGame'||b.dataset.act==='resumeGame')return begin(b.dataset.act==='resumeGame');
  if(b.dataset.act==='holdStars'){run.still=true;storeRun()}
  if(['holdStars','retryGame'].includes(b.dataset.act))popup.close()
 });
 document.addEventListener('keydown',e=>{
  if(waiting||popup.open||boss||e.altKey||e.metaKey||e.ctrlKey)return;
  const d=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key);
  if(isSnake&&d>=0){e.preventDefault();if(!e.repeat)control('steer',d)}
  if(shooter&&(d===1||d===3||e.code==='Space')){
   e.preventDefault();
   if(!e.repeat)control(d<0?'shoot':'aim',d===1?1:-1)
  }
 });
 // Objective: Use the whole sky for touch aiming, including below the moving row.
 // Expected output: A lane index before clamping at the edges.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
 const targetLane=e=>{
  const rect=gesture.board.getBoundingClientRect();
  return Math.floor((e.clientX-rect.left)*q.options.length/rect.width)
 };
 app.onpointerdown=e=>{
  const board=e.target.closest('.board');
  if(!board||!e.isPrimary||e.button!==0||waiting||locked||paused||popup.open)return;
  gesture={board,id:e.pointerId,x:e.clientX,y:e.clientY};
  board.setPointerCapture(e.pointerId);
  if(shooter)aim(targetLane(e))
 };
 app.onpointermove=e=>{
  if(gesture?.id===e.pointerId&&shooter&&!paused&&!locked&&!popup.open)aim(targetLane(e))
 };
 app.onpointerup=e=>{
  if(gesture?.id!==e.pointerId)return;
  if(shooter){
   const index=targetLane(e);gesture=null;return control('zap',index)
  }
  const rect=gesture.board.getBoundingClientRect();
  let x=e.clientX-gesture.x,y=e.clientY-gesture.y;gesture=null;
  if(Math.max(Math.abs(x),Math.abs(y))<15){
   x=e.clientX-rect.left-rect.width/2;y=e.clientY-rect.top-rect.height/2;
   if(Math.max(Math.abs(x),Math.abs(y))<8)return
  }
  control('steer',Math.abs(x)>Math.abs(y)?(x>0?1:3):(y>0?2:0))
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
