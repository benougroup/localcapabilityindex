'use strict';
// Standalone rounds share the existing site save. Their IDs never become story stops.
const miniShelf=[
 {id:'river',hero:'frizzy',name:'River Hopper',short:'Hop from log to log',seconds:25,
  intro:'Help Frizzy cross the river. Jump onto the moving log with the right answer.',
  tip:'Tap a log or use ← → and Space.'},
 {id:'bricks',hero:'furry',name:'Brick Breaker',short:'Bounce a fireball',seconds:30,
  intro:'Smash the little blocks, then hit the brick with the answer. Catch the ball on your paddle to bounce it back.',
  tip:'Tap to aim. Slide the paddle or use ← → and Space.'},
 {id:'cart',hero:'fuzzy',name:'Mine Cart Rush',short:'Switch tracks',seconds:25,
  intro:'Ride through the gate with the right answer. You can switch tracks until the gate reaches you.',
  tip:'Tap a track twice to zoom! Or use ← → and Space.'},
 {id:'bubbles',hero:'fluffy',name:'Bubble Pop',short:'Aim an ice pearl',seconds:25,
  intro:'Pop the bubble with the answer. You can bounce a shot off the side too!',
  tip:'Hold to aim, lift to fire. Or use ← → and Space.'},
 {id:'maze',hero:'furry',name:'Shadow Maze',short:'Outrun the shadow',seconds:35,
  intro:'Find the answer in the maze. Grab the blue shield to sneak past the shadow.',
  tip:'Tap a path, swipe or use the arrow keys.'},
 {id:'snacks',hero:'fat_daddy_eat',name:'Daddy’s Snack Catch',short:'Catch the right chip',seconds:25,
  intro:'Daddy is hungry! Catch the chip with the right answer. Dodge the red cans. Missed a chip? It comes back!',
  tip:'Tap, slide or use ← → to move the basket.'},
 {id:'build',hero:'frizzy',name:'Word Builder',short:'Catch letters and spell',seconds:40,
  intro:'Read the clue. Catch the falling letters in order. Tap two letters in your word to swap them.',
  tip:'Tap or type letters. Check with Enter.'}
];
const miniClues=[
 ['cat','I say “meow” and have whiskers.'],['sun','I light up the sky in the day.'],['bus','I take many children to school.'],
 ['bed','You sleep in me at night.'],['pen','I use ink to write.'],['egg','A chick hatches from me.'],
 ['hat','You wear me on your head.'],['dog','I bark and wag my tail.'],['jam','Spread me on bread. I am made of fruit.'],
 ['fish','I swim and breathe with gills.'],['shoe','You put me on over a sock.'],['moon','I shine at night and can look like a banana.'],
 ['book','Open my pages to read a story.'],['milk','A cow gives us this white drink.'],['bird','I have feathers and a beak.'],
 ['rain','I fall from clouds in drops.'],['kite','Hold my string and fly me in the wind.'],['frog','I hop and say “ribbit”.'],
 ['leaf','I grow on a tree and turn sunlight into food.'],['ball','You can kick me or bounce me.'],['star','I twinkle in the night sky.'],
 ['clock','I have hands that tell the time.'],['apple','I am a red or green fruit with a core.'],['train','I run on tracks and stop at stations.'],
 ['grass','I am green and grow on a lawn.'],['brush','Use me to tidy your hair.'],['bread','Use two slices of me to make a sandwich.'],
 ['cloud','I float in the sky and can bring rain.'],['teeth','You brush us and use us to chew.'],['light','Turn me on to see in a dark room.'],
 ['rabbit','I hop and have two long ears.'],['school','You go here to learn with your class.'],['pencil','I write and have a point you can sharpen.']
];
// Objective: Make one number challenge with close, distinct alternatives.
// Expected output: A prompt, choices, clue and completed equation.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function miniMath(op,index,table){
 const times=op==='times',minus=op==='minus';
 const a=times?(table||2+Math.floor(Math.random()*9)):minus?10+index:2+index;
 const b=times?index:minus?1+Math.floor(Math.random()*(a-1)):1+Math.floor(Math.random()*(20-a));
 const n=times?a*b:minus?a-b:a+b,sign=times?'×':minus?'−':'+';
 const near=shuffle([-3,-2,-1,1,2,3].map(d=>n+d).filter(k=>k>=(op==='add'?2:1)&&k<=(times?100:minus?19:20)));
 const options=shuffle([n,...near.slice(0,2)]).map(String);
 const hint=times?`Try ${a} × ${b-1} first. Then add ${a}.`:minus?`Start at ${a}. Count back ${b}.`:`Start at ${Math.max(a,b)}. Count on ${Math.min(a,b)}.`;
 return {prompt:`${a} ${sign} ${b} = ?`,options,key:String(n),hint}
}
// Objective: Build independent practice sets without repeating a prompt.
// Expected output: Five or ten cards with stable answers across retries.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function miniDeck(id,mode,size,table){
 if(id==='build')return shuffle(miniClues).slice(0,size).map(([key,prompt])=>{
  const letters=shuffle([...key]);
  if(letters.join('')===key)letters.push(letters.shift());
  return {key,prompt,letters,hint:`It starts with “${key[0]}” and ends with “${key.at(-1)}”.`}
 });
 const english=wordCards(),numbers=shuffle(Array.from({length:10},(_,i)=>i+1));
 const ops=shuffle(['add','minus','times']);
 return numbers.slice(0,size).map((n,i)=>{
  if(mode==='english'||(mode==='mix'&&i%2===1))return english.pop();
  const op=mode==='maths'||mode==='mix'?ops[i%3]:mode;
  const q=miniMath(op,n,table);
  if(id==='bricks'){
   // Offer three equations. Only one makes the goal.
   const terms=[q.key,...q.options.filter(v=>v!==q.key)].map((v,i)=>{
    if(i===0)return q.prompt.split(' =')[0].replaceAll(' ','');
    const value=+v;
    if(op==='times'){
     const other=n<=8?n+i:n-i;
     return q.prompt.split(' ')[0]+'×'+other
    }
    const seed=Number(q.prompt.split(' ')[0])+(i===1?-1:1);
    if(op==='minus'){
     const top=miniClamp(seed,value+1,20);
     return top+'−'+(top-value)
    }
    const part=miniClamp(seed,1,value-1);
    return part+'+'+(value-part)
   });
   return {prompt:'Make '+q.key,key:terms[0],options:shuffle(terms),hint:'Work out each brick. Which one makes '+q.key+'?'}
  }
  return q
 })
}
// Objective: Make the solution readable as a whole sentence or equation.
// Expected output: Short text for the success cue and review.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function miniSolution(q){
 if(q.letters)return q.key;
 if(q.prompt.includes('___'))return q.prompt.replace('___',q.key);
 if(q.prompt.startsWith('Make '))return q.key+' = '+q.prompt.slice(5);
 return q.prompt.replace('?',q.key)
}
// Objective: Draw a distinct small badge on each game card.
// Expected output: An inline illustration with no external assets.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function miniMark(id){
 const marks={
  river:'<path d="M6 48q7-6 14 0t14 0 14 0 14 0" fill="none" stroke="#9befff"/><path fill="#ae542d" d="M8 24h40v18H8z"/><ellipse cx="49" cy="33" rx="9" ry="10" fill="#ffc272"/><path d="M49 36q-5-4 0-6" fill="none"/><path fill="#90e968" d="M24 24Q9 23 12 10q16-1 12 14Q26 8 40 9q-3 16-16 15"/>',
  bricks:'<rect x="7" y="11" width="22" height="12" rx="4" fill="#ffbe48"/><rect x="34" y="11" width="22" height="12" rx="4" fill="#ff7865"/><rect x="7" y="28" width="22" height="12" rx="4" fill="#58d9cf"/><circle cx="42" cy="36" r="7" fill="#fff6be"/><rect x="25" y="49" width="30" height="7" rx="3" fill="#87caff"/>',
  cart:'<path fill="#95e5ff" d="M15 22 24 7l11 12 8-7 6 11"/><path fill="#dc7949" d="M6 22h51l-6 22H14z"/><path d="M9 28h45M28 35h6"/><g fill="#f6c668"><circle cx="20" cy="50" r="6"/><circle cx="44" cy="50" r="6"/></g>',
  bubbles:'<circle cx="24" cy="36" r="18" fill="#80ebff"/><circle cx="47" cy="17" r="11" fill="#ffb9ed"/><path stroke="white" d="M14 32q0-6 7-7M42 17l3-4"/>',
  maze:'<path fill="none" stroke="#d9ceff" stroke-width="5" d="M7 21V8h48v47H7V35h14v9m0-36v14h20v13h-7v20"/><circle cx="14" cy="29" r="6" fill="#ffd659"/>',
  snacks:'<path fill="#ffcf59" d="M11 27Q2 9 18 7q12-2 12 18Q35 3 47 9q10 7 0 18"/><path d="M7 22h50l-6 35H13Z" fill="#ff7667"/><path fill="#fff4b3" d="m32 27 4 7 9 1-6 7 1 9-8-4-8 4 1-9-6-7 9-1z"/>',
  build:'<rect x="6" y="19" width="34" height="35" rx="6" fill="#ffda69"/><path fill="none" d="m14 45 8-18 9 18m-13-6h10"/><rect x="33" y="7" width="25" height="26" rx="5" fill="#b9edff"/><path fill="none" d="M41 26V13h5q9 2 1 6 9 4 0 7z"/>'
 };
 return `<svg class="mini-mark" viewBox="0 0 64 64" fill="none" stroke="#392a46" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${marks[id]}</svg>`
}

// Objective: Start a standalone game without changing the trail bookmark.
// Expected output: A setup screen, one live board and a saved result for this game.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
function startMiniRound(game){
 const home='games/trail/index.html',slot='mini-'+game.id;
 const slots=data.arcade??={},motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 let run=slots[slot],board,scene,frame,prev,clockStop,review=false,busy=false,delay=0;
 const modes={mix:'Maths + English',english:'English',maths:'Maths',add:'Addition',minus:'Subtraction',times:'Times tables'};
 const build=game.id==='build';
 app.innerHTML=nav(game.name,home)+`<section class="sheet playstart new-start">
  <div class="game-banner ${game.id}">${picture(game.hero)}${miniMark(game.id)}</div>
  <h1>${game.name}</h1><p>${game.intro}</p>
  ${run?act('Continue · '+run.pos+' / '+run.questions.length,'miniContinue','gold'):''}
  ${build?'':`<label>Practise <select id="focusPick">${Object.entries(modes).map(([key,name])=>`<option value="${key}">${name}</option>`).join('')}</select></label>
  <label id="timesPick" hidden>Table <select id="miniTable"><option value="0">Mixed</option>${Array.from({length:10},(_,i)=>`<option>${i+1}</option>`).join('')}</select></label>`}
  <label>Round <select id="miniLength"><option value="5">5 questions</option><option value="10">10 questions</option></select></label>
  ${act(run?'Start again':'Play','miniBegin')}<small>${game.tip} ${game.seconds}s each.</small>
 </section>`;
 if(!build)$('#focusPick').onchange=e=>{$('#timesPick').hidden=e.target.value!=='times'};
 // Objective: End movement and release pending timers and input.
 // Expected output: No callbacks from previous questions.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function stop(){
  clockStop?.();clockStop=null;
  cancelAnimationFrame(frame);prev=null;scene=null
 }
 // Objective: Show the last correct answer and total.
 // Expected output: A single completion star and replay or menu links.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function finish(){
  stop();active=false;
  app.className='';
  app.innerHTML=nav(game.name,home)+`<section class="sheet playstart">
   ${miniProp('star-award')}<div class="score">${icon('star',52)} ${run.pos} solved</div>
   <h1>Round complete!</h1>
   ${say(game.hero,'You got '+run.first+' out of '+run.pos+' on your first try!')}
   ${link('Play again',home+'?game='+game.id+'&mini=1')+link('Mini Games',home,'plain')}
   <h2>Quick review</h2>
   ${run.questions.map(q=>`<p class="mini-review">${esc(q.letters?q.prompt+' '+q.key:miniSolution(q))}</p>`).join('')}
  </section>`
 }
 // Objective: Recover after three bumps without recording movement as a wrong answer.
 // Expected output: A retry at the same question.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function rest(message){
  stop();review=true;busy=true;
  dialog('<h2>Take a break!</h2><p>'+esc(message)+'</p>'+act('Refill hearts and retry','dismiss'))
 }
 // Objective: Handle a hazard, leaving the academic grade alone.
 // Expected output: A short warning or a refill dialog.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function bump(message){
  if(busy)return;
  run.hearts--;save();
  $('.hearts').outerHTML=patrolHearts(run.hearts);
  if(!run.hearts)return rest(message+' You kept your answers.');
  $('#miniTip').textContent=message+' −1 ♥';chime(false)
 }
 // Objective: Grade only the selected answer or an expired clock.
 // Expected output: One record plus feedback and retry or advancement.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function grade(value){
  if(busy||!active||popup.open)return;
  busy=true;clockStop?.();
  const q=run.questions[run.pos],ok=value===q.key;
  chime(ok);
  data.attempts.push({type:'check',level:game.name,prompt:q.prompt,answer:value??'Time ran out',ok,
   help:run.tries>0,repeat:data.attempts.some(a=>a.prompt===q.prompt),when:Date.now()});
  if(!ok){
   run.tries++;run.hearts=Math.max(0,run.hearts-1);save();
   $('.hearts').outerHTML=patrolHearts(run.hearts);
   stop();review=true;
   dialog(`<h2>${value==null?'Time’s up!':'Try again'}</h2><p>${esc(q.prompt)}</p>
    <p class="mini-hint">${esc(q.hint)}</p>${act(run.hearts?'Try again':'Refill hearts and retry','dismiss')}`);
   return
  }
  if(!run.tries)run.first++;
  run.pos++;run.tries=0;
  if(run.pos===run.questions.length){delete slots[slot];stamp(slot)}else save();
  $('.roundline strong').textContent=run.pos+' / '+run.questions.length;
  $('.steps').children[run.pos-1].classList.add('lit');
  board.classList.add('win');
  board.insertAdjacentHTML('beforeend',miniProp('piece star-win'));
  $('#miniResult').textContent=miniSolution(q);
  delay=1100
 }
 // Objective: Advance play only during active frames.
 // Expected output: Paused action during dialogs, background tabs and feedback.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function animate(now){
  if(!scene)return;
  const dt=prev===null?0:Math.min(60,now-prev);
  prev=now;
  if(!popup.open&&!document.hidden){
   if(busy){
    delay-=dt;
    if(delay<=0)return run.pos===run.questions.length?finish():play()
   }else scene.step?.(dt)
  }
  if(scene)frame=requestAnimationFrame(animate)
 }
 // Objective: Mount the next game board and bind its own inputs.
 // Expected output: Fresh play clock and no input from previous turns.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-SEVEN
 function play(){
  stop();active=true;review=false;busy=false;
  if(!run.hearts)run.hearts=3;
  save();
  const q=run.questions[run.pos];
  app.className='fullscreen mini-round';
  app.innerHTML=nav(game.name,home,true)+`<section class="sheet arcade">
   <div class="roundline"><strong>${run.pos} / ${run.questions.length}</strong>
   <div class="steps">${run.questions.map((_,i)=>'<i class="'+(i<run.pos?'lit':'')+'"></i>').join('')}</div>
   ${patrolHearts(run.hearts)}${timeBadge(game.seconds)}</div>
   <h1 class="prompt">${esc(q.prompt)}</h1>
   <div class="board mini-field ${game.id}" role="group" aria-label="${game.name}"></div>
   <small id="miniTip" role="status">${game.tip}</small><div id="miniResult" role="status"></div>
  </section>`;
  board=$('.mini-field');
  const actions={river:riverHop,bricks:brickPlay,cart:cartRide,bubbles:bubblePlay,maze:shadowRun,snacks:snackPlay,build:wordDrop};
  scene=actions[game.id]({board,q,run,motion,grade,bump,tip:msg=>{$('#miniTip').textContent=msg}});
  let finger=null;
  for(const kind of ['down','move','up','cancel']){
   board.addEventListener('pointer'+kind,e=>{
    if(!scene||busy||popup.open||!e.isPrimary||e.button>0)return;
    if(kind==='down'){
     finger=e.pointerId;
     if(scene.point)board.setPointerCapture(finger)
    }
    if(finger!==e.pointerId)return;
    if(kind==='cancel'||kind==='up')finger=null;
    const rect=board.getBoundingClientRect();
    const x=(e.clientX-rect.left)*100/rect.width,y=(e.clientY-rect.top)*100/rect.height;
    scene.point?.(kind,x,y,e.target)
   })
  }
  board.addEventListener('click',e=>{
   const b=e.target.closest('[data-pick]');
   if(b&&!busy&&!popup.open&&scene&&(!scene.point||!e.detail))scene.pick?.(+b.dataset.pick)
  });
  frame=requestAnimationFrame(animate);
  clockStop=gameCountdown(game.seconds,()=>busy,()=>grade(null))
 }
 app.addEventListener('click',e=>{
  const a=e.target.closest('[data-act]')?.dataset.act;
  if(active||popup.open)return;
  if(a==='miniBegin'){
   const mode=build?'spelling':$('#focusPick').value;
   const table=mode==='times'?Number($('#miniTable').value):0;
   const questions=miniDeck(game.id,mode,Number($('#miniLength').value),table);
   run=slots[slot]={questions,mode,table,pos:0,first:0,tries:0,hearts:3};
   play()
  }else if(a==='miniContinue'&&run)play()
 });
 document.addEventListener('keydown',e=>{
  if(!active||busy||popup.open||!scene||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.target.closest('button')&&(e.key==='Enter'||e.key===' '))return;
  if(e.key==='Escape'){navAction('pause');return}
  if(scene.key?.(e.key,e.repeat))e.preventDefault()
 });
 popup.addEventListener('close',()=>{if(review&&!popup.open)play()});
 window.addEventListener('blur',()=>{if(active&&!popup.open)navAction('pause')});
 window.addEventListener('pagehide',stop)
}

