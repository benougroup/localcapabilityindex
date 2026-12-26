'use strict';
const time=(v,period=true)=>(Math.floor(v/60)%12||12)+':'+String(v%60).padStart(2,'0')+(period?(v<720?' a.m.':' p.m.'):'');
const elapsedText=n=>[n>=60?Math.floor(n/60)+' h':'',n%60||!n?(n%60)+' min':''].filter(Boolean).join(' ');
const ask=(prompt,choices,key,hint,check=false)=>({kind:'ask',prompt,choices,key,hint,check});
const num=(prompt,key,hint,unit='minutes',check=true)=>({kind:'number',prompt,key:String(key),hint,unit,check});
const clock=(prompt,start,end,goal,hint,events)=>({kind:'clock',prompt,start,end,goal,hint,events});
const balance=(prompt,L,R,hint,check=false)=>({kind:'balance',prompt,L,R,hint,check});
const chapters=[
 {id:'time',subject:'Maths',title:'Clock Gate',icon:'clock',topic:'time',levels:[
 {id:'day',title:'My day',guide:'furry',intro:'The clock thinks it’s lunchtime at midnight! Let’s fix it.',steps:[
  clock('Set the clock to 7:35 a.m. Time to wake up!',420,1439,455,'Start at 7 o’clock. Move the long hand to 7 for 35 minutes.',true),
  clock('Set the clock for lunch at noon.',455,1439,720,'Noon is 12 p.m. The sun is high.',true),
  clock('Move on to bedtime at 10 p.m.',720,1439,1320,'The short hand points to 10. Is it morning or night?',true),
  ask('It is 12:01 a.m. What just happened?',['Lunch started','A new day began','It turned noon'],'A new day began','12:00 a.m. is midnight. It starts a new day.',true)
 ]},
 {id:'hour',title:'Catch the bus',guide:'fluffy',intro:'It’s 9:45. The bus leaves at 10:10. Daddy is still eating chips!',steps:[
  clock('Move from 9:45 to the next whole hour.',585,610,600,'Watch the long hand move up to 12.'),
  clock('Now go on to 10:10. How far did you move?',585,610,610,'It takes 15 minutes to reach 10:00. Add the next 10 minutes.'),
  num('How long from 9:45 to 10:10?',25,'Add the minutes before and after 10:00.','minutes',false),
  num('How many minutes pass from 8:47 a.m. to 9:16 a.m.?',29,'First count from 8:47 to 9:00. Then add 16 minutes.')
 ]},
 {id:'gap',title:'Snack time',guide:'furry',intro:'Daddy wants a snack. How long is the break?',steps:[
  {kind:'schedule',prompt:'Tap when Art ends. Then tap when Music starts.',hint:'Look at the last box in the Art row. Then look at the first time in the Music row.',cells:['10:05','10:50','11:10','11:55'],key:'10:50 → 11:10'},
  ask('Which word means how long the break lasts?',['Start','Finish','Duration'],'Duration','Duration means how long something lasts.'),
  clock('Move from the end of Art to the start of Music at 11:10.',650,670,670,'Go to 11:00 first. What is left?'),
  num('Music ends at 9:38 a.m.\nArt starts at 10:02 a.m.\nHow long is the break?',24,'Count up to 10:00. Then add 2 minutes.')
 ]},
 {id:'noon',title:'Before lunch',guide:'fuzzy',intro:'Daddy ate lunch for 45 minutes. He finished at 12:20 p.m.',steps:[
  ask('Which part is missing?',['Start','Finish','Duration'],'Start','We know how long he ate and when he finished.'),
  clock('Go back 20 minutes to noon.',740,695,720,'Turn the long hand backwards to 12.'),
  clock('Go back the last 25 minutes.',740,695,695,'Going back past noon takes you into the morning.'),
  num('A shop opens at 7:20 a.m.\nIt closes at 8:20 p.m.\nHow many hours is it open?',13,'It’s 12 hours from 7:20 a.m. to 7:20 p.m. Count on to 8:20 p.m.','hours')
 ]}]},
 {id:'equations',subject:'Maths',title:'Tipping Bridge',icon:'maths',topic:'numbers',levels:[
 {id:'scale',title:'Make it even',guide:'fuzzy',intro:'Watch the bridge tip. Can you make it stay flat?',steps:[
  balance('Pick a sign to make 15 on both sides.',[8,7],[10,5,'+'],'Adding joins the two groups.'),
  ask('8 + 7 and 10 + 5 both make 15. What goes between them?',['<','=','>'],'=','Both sides make 15. Pick the sign for “equal to”.'),
  ask('53 + 28 □ 92 − 12',['<','=','>'],'>','Work out each side. The wide end faces the bigger number.',true)
 ]},
 {id:'signs',title:'Missing signs',guide:'fluffy',intro:'Two signs fell off the bridge! Put them back.',steps:[
  balance('Choose two signs to balance the bridge.',[54,18],[4,9],'Try 4 groups of 9 on the right. Can you make the same number on the left?'),
  balance('Pick two signs to make both sides equal.',[48,12],[6,6],'Work out six groups of six first.',true)
 ]},
 {id:'flags',title:'Count the flags',guide:'furry',intro:'Let’s put flags on the bridge! We have 86 red flags and 19 fewer blue flags.',steps:[
  ask('Which colour has fewer flags?',['Red','Blue'],'Blue','Blue has 19 fewer than red.'),
  {...num('There are 19 fewer blue flags than red flags.\nHow many blue flags are there?',67,'Take 19 away from 86. Try taking away 20 and adding 1 back.','blue flags',false),bars:true},
  num('There are 86 red flags and 67 blue flags. How many altogether?',153,'Combine both colours.','flags',false),
  num('A shop has 153 green bags.\nIt has 37 fewer yellow bags.\nHow many bags are there in all?',269,'First find the yellow bags with 153 − 37. Add that number to 153.','bags')
 ]}]},
 {id:'english',subject:'English',title:'Secret Message',icon:'book',topic:'grammar',levels:[
 {id:'words',title:'Who, what, where?',guide:'fluffy',intro:'My glasses fell off at the fair! Can you tell me what happened?',steps:[
  {...ask('Who finds the glasses?',['Fluffy','Daddy','The glasses'],'Fluffy','Look at the white kitty beside them.'),scene:true},
  {...ask('What does Fluffy do?',['loses the glasses','find the glasses','finds the glasses'],'finds the glasses','One kitty finds them.'),scene:true},
  {...ask('Where does she find them?',['in the bus','at the fair','in the bath'],'at the fair','Look for the fair sign.'),scene:true},
  {kind:'tiles',prompt:'Who? Does what? Where?\nMake one sentence.',words:['Fluffy','finds','the glasses','at the fair.','lose','a bag'],key:'Fluffy finds the glasses at the fair.',scene:true,hint:'Start with Fluffy. Then say what she does and where.'},
  {kind:'write',prompt:'Ben puts a blue bag under the desk after lunch.\nWhere does Ben put the bag?\nWrite one sentence.',guide:'Look for “under the desk” with a subject and verb. Accept natural alternatives such as “He puts it under the desk.”',hint:'Say who, what he does and where.',check:true}
 ]},
 {id:'verbs',title:'Does she play?',guide:'fuzzy',intro:'Daddy can see again! Help him read the words on the map.',steps:[
  ask('One girl ___ in the park every day.',['play','plays','playing'],'plays','One girl is like “she”. Say “she plays”.'),
  ask('Two girls ___ in the park every day.',['play','plays','playing'],'play','Two girls are “they”. Say “they play”.'),
  ask('Does the girl ___ here every day?',['plays','play','playing'],'play','Say “Does she play?” There is no s on play.'),
  ask('___ the boy ___ a box every day?',['Do · carry','Does · carries','Does · carry'],'Does · carry','One boy is “he”. Try “Does he …?” Then use carry.',true)
 ]},
 {id:'join',title:'Join two ideas',guide:'fluffy',intro:'The last clue is in two pieces. Let’s join the words!',steps:[
  ask('Daddy is late ___ he missed the bus.',['because','but','so'],'because','Why is Daddy late? Pick the word that tells us why.'),
  ask('Daddy missed the bus, ___ he walked.',['so','because','but'],'so','He missed the bus. What did he do next?'),
  ask('Furry has a ticket, ___ Fuzzy does not.',['so','because','but'],'but','The two kitties are different here.'),
  {kind:'write',prompt:'It is raining. Mia takes an umbrella.\nJoin the two ideas with “because”.',guide:'Accept either clause order if rain is the reason. Check the capital and final stop.',hint:'Why does Mia take an umbrella?',check:true}
 ]}]}
];
const levels=chapters.flatMap(c=>c.levels.map((l,i)=>({...l,chapter:c,n:i+1})));
const storyPath=id=>'learn/'+(levels.find(l=>l.id===id)||levels[0]).chapter.id+'/index.html?level='+id;
let level,lesson,step;
// Objective: Resume an existing level where possible.
// Expected output: A valid step even if the old index is out of range.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
function openLesson(){
 level=levels.find(l=>l.id===params.get('level'))||levels.find(l=>page.endsWith('/'+l.chapter.id));
 data.story=level.id;
 lesson=data.lessons[level.id]??={i:0};
 if(!Number.isInteger(lesson.i)||!level.steps[lesson.i]||(lesson.done&&lesson.i===level.steps.length-1))lesson=data.lessons[level.id]={i:0};
 renderLesson();
}
// Objective: Show one task with its source and learning model.
// Expected output: Lesson controls wired to the saved step.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
function renderLesson(){
 active=true;step=level.steps[lesson.i];
 const c=level.chapter;
 let back='stages/index.html?subject='+c.subject+'&stage='+c.id;
 const name=level.id==='words'?'fat_daddy_sit':level.guide;
 app.classList.remove('finished');
 const note=level.source?'<small class="refline">'+level.source+'</small>':'';
 const intro=lesson.i===0?say(name,level.intro)+note:note;
 const ticks=level.steps.map((s,i)=>'<i class="'+(i<=lesson.i?'lit':'')+'"></i>').join('');
 app.innerHTML=nav('Level '+level.n+' · '+level.title,back,true)+`<section class="sheet lesson ${level.id}"><div class="steps">${ticks}</div>
 ${intro}<div class="instruction">${step.check?'Try it yourself':step.kind==='clock'?'Turn the long hand or tap a button':step.kind==='number'?'Type your answer':step.kind==='write'?'Your sentence':'Your turn'}</div>
 <h1 class="prompt">${esc(step.prompt)}</h1>
 <div id="model">${model()}</div><div id="message" aria-live="polite"></div>
 <div class="actions" id="buttons">${act('Hint','hint','plain')+act('Check','check')}</div></section>`;
 wireModel();if(lesson.help)feedback('hint',step.hint);
 if(lesson.done)completeStep();
 save()
}
function feedback(kind,message){
 $('#message').innerHTML='<p class="feedback '+kind+'">'+esc(message)+'</p>';
}
// Objective: Connect lesson completion to the cave route.
// Expected output: A saved star on the final step and the appropriate next link.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
function completeStep(){
 const final=lesson.i===level.steps.length-1;
 const next=levels[levels.indexOf(level)+1];
 const chapterEnd=!next||next.chapter!==level.chapter;
 if(final){stamp(level.id);data.story=chapterEnd?nextStop(level.chapter.id):next.id;active=false}
 $('#model').inert=true;
 if(final)$('#app').classList.add('finished');
 feedback('yes',step.kind==='write'?'Saved for a grown-up to read.':step.kind==='clock'&&!step.events?'That’s it! '+elapsedText(Math.abs(lesson.minute-step.start))+' from the start.':final?'You earned a star!':'That’s right!');
 $('#buttons').innerHTML=final?act('Replay','replay','plain')+link((chapterEnd?'Go deeper':'Next level')+' '+icon('next',18),chapterEnd?mapPath(data.story):storyPath(next.id)):act('Next '+icon('next',18),'next');
 if(final){
   $('#message p').insertAdjacentHTML('afterbegin',icon('star',24));
   if(chapterEnd){
    $('#buttons').insertAdjacentHTML('beforebegin','<div class="chapter-end">'+say(level.guide,stopFor(level.chapter.id).ending)+'</div>');
    $('#buttons').insertAdjacentHTML('afterend',link('Try a quiz','quizzes/index.html?topic='+level.chapter.topic,'gold'))
   }
 }
 save()
}


// Objective: Match the visual aid to the task.
// Expected output: Markup for the active exercise, including plant observations.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
function model(){
 let s=step;
 const choice=(v,i)=>act(esc(v),'choose','option',`data-i="${i}" aria-pressed="${lesson.answer===v}"`);
 if(s.kind==='clock')return clockModel();
 if(s.kind==='schedule'){
  const picked=lesson.picks||[];
  return '<div class="schedule"><span></span><b>Starts</b><b>Ends</b>'+s.cells.map((v,i)=>(i%2===0?'<strong>'+(i?'Music':'Art')+'</strong>':'')+act(v,'pick','option',`data-i="${i}" aria-pressed="${picked.includes(v)}"`)).join('')+'</div><p>Break · '+(picked[0]||'___')+' → '+(picked[1]||'___')+'</p>'+act('Undo','undo','plain')
 }
 if(s.kind==='balance')return balanceModel();
 if(s.kind==='write')return '<textarea rows="3" aria-label="Your sentence" placeholder="Write here…" maxlength="400">'+esc(lesson.answer)+'</textarea>';
 if(s.kind==='number')return (s.bars?'<div class="bars"><div>86 red</div><div> ? blue <b>19</b></div></div>':'')+
 '<label class="numeric"><input inputmode="numeric" type="text" maxlength="5" value="'+esc(lesson.answer)+'" aria-label="Answer"> '+s.unit+'</label>';
 const scene=s.diagram?scienceScene(s.diagram):s.scene?`<div class="fair"><strong>School Fair</strong>${picture('fluffy')}<svg viewBox="0 0 90 38" width="60" aria-label="Glasses"><g stroke="#283353" stroke-width="4" fill="#c4eaff"><circle cx="24" cy="19" r="15"/><circle cx="65" cy="19" r="15"/><path d="M39 19q5-5 11 0M9 18 1 9m79 9 8-9"/></g></svg></div>`:'';
 if(s.kind==='tiles'){
  lesson.tiles??=[];lesson.order??=shuffle(s.words);
  return scene+'<div class="sentence">'+(lesson.tiles.join(' ')||'Tap the words in order.')+'</div><div class="choices">'+lesson.order.map((w,i)=>act(w,'tile','plain','data-i="'+i+'" '+(lesson.tiles.includes(w)?'disabled':''))).join('')+act('Undo','undo','plain')+'</div>'
 }
 return scene+'<div class="choices">'+(lesson.order??=shuffle(s.choices)).map(choice).join('')+'</div>'
}
// Objective: Show events at their exact time.
// Expected output: A clock and a timeline with one-minute resolution.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
function clockModel(){
 const s=step;
 const m=lesson.minute??=s.events?s.start:(lesson.i>0&&level.steps[lesson.i-1].kind==='clock'?level.steps[lesson.i-1].goal:s.start);
 const lo=s.events?0:Math.min(s.start,s.end), hi=s.events?1439:Math.max(s.start,s.end);
 const stops=[0,455,720,1140,1320];
 const markers=s.events?'<div class="events">'+['Sleep','Wake up','Lunch','Dinner','Bed'].map((word,i)=>act(word,'setTime','event','data-time="'+stops[i]+'"')).join('')+'</div>':'';
 const marks=Array.from({length:60},(_,i)=>`<path transform="rotate(${6*i} 100 100)" d="M100 12v${i%5?3:7}" stroke="${i%5?'#a3b7bf':'#284466'}" stroke-width="${i%5?1:2.6}"/>`).join('');
 const digits=Array.from({length:12},(_,i)=>`<text x="${100+69*Math.sin(i*Math.PI/6)}" y="${106-69*Math.cos(i*Math.PI/6)}">${i||12}</text>`).join('');
 return `<div class="timebox"><svg id="clock" viewBox="0 0 200 200" aria-label="Clock with movable hands"><circle cx="100" cy="100" r="96" fill="#fff" stroke="#35877f" stroke-width="7"/>${marks+digits}
 <path id="short" stroke="#233957" stroke-width="8" stroke-linecap="round" d="M100 105V57"/>
 <path id="long" stroke="#ee6149" stroke-width="5" stroke-linecap="round" d="M100 110V27"/>
 <circle cx="100" cy="100" r="7" fill="#233957"/><circle cx="100" cy="100" r="3" fill="#fff"/></svg>
 <div class="timeinfo"><strong id="digital"></strong><div id="parts"></div>
 <div class="choices">${act(s.events?'−1 h':'−1 min','tick','plain','data-add="-1"')+act(s.events?'+1 h':'+1 min','tick','plain','data-add="1"')}</div></div></div>
 <input aria-label="Timeline" type="range" id="line" min="${lo}" max="${hi}" value="${m}" step="1">
 <div class="timeends"><span>${s.events?'Midnight':time(lo)}</span><span>${s.events?'Noon':time(Math.ceil(lo/60)*60)}</span><span>${s.events?'Night':time(hi)}</span></div>
 ${s.events?markers:'<div class="choices jumps">'+([s.start,Math.ceil(lo/60)*60,s.end].map(v=>[v,time(v,false)])).map(([v,t])=>act(t,'setTime','plain','data-time="'+v+'"')).join('')+'</div>'}`
}
// Objective: Update the lesson clock and its explanation together.
// Expected output: A bounded minute value saved with the current step.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
function setMinute(v){
 const line=$('#line');

 const m=lesson.minute=Math.max(+line.min,Math.min(+line.max,v));
 line.value=m;
 $('#long').setAttribute('transform','rotate('+m*6+' 100 100)');
 $('#short').setAttribute('transform','rotate('+m/2+' 100 100)');
 $('#digital').textContent=time(m);
 const border=Math.ceil(Math.min(step.start,step.end)/60)*60;
 const before=Math.abs(border-step.start),moved=Math.abs(m-step.start);
 if(step.events)document.querySelectorAll('.event').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.time===m)));
 $('#parts').textContent=step.events?(m===0?'Midnight':m===720?'Noon':m<720?'Morning':m<1080?'Afternoon':'Evening')+' · '+String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'):
 (moved>before?before+' + '+(moved-before)+' = ':'')+moved+' min'+(m<step.start?' back':'');
 save()
}
// Objective: Connect the interactive models to the current step.
// Expected output: Clock, number or balance controls ready for input.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
function wireModel(){
 const line=$('#line');
 if(line){
  setMinute(lesson.minute);
  line.oninput=()=>setMinute(+line.value);
  const face=$('#clock');
  let last,unit;
  const angle=(e)=>{
   const b=face.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2;
   return (Math.atan2(x,-y)/(2*Math.PI)+1)%1
  };
  face.onpointerdown=e=>{
   face.setPointerCapture(e.pointerId);last=angle(e);const b=face.getBoundingClientRect();
   unit=60
  };
  face.onpointermove=e=>{
   if(!face.hasPointerCapture(e.pointerId))return;
   const delta=((angle(e)-last+1.5)%1)-.5,minutes=Math.round(delta*unit);
   if(minutes){last=(last+minutes/unit+1)%1;setMinute(lesson.minute+minutes)}
  }
 }
 const input=$('#model input[type=text],#model textarea');
 if(input)input.oninput=()=>{lesson.answer=input.value;save()}
}
function balanceModel(){
 const s=step,ops=lesson.ops??=[s.L[2]||'',s.R[2]||''];
 const calc=([a,b],op)=>op==='+'?a+b:op==='−'?a-b:op==='×'?a*b:null;
 const values=[calc(s.L,ops[0]),calc(s.R,ops[1])];
 const tilt=values.includes(null)?0:Math.sign(values[1]-values[0])*6;
 const trays=[s.L,s.R].map(([a,b,fixed],i)=>{
  const v=values[i];
  let display='';
  if(!s.check&&v!==null){
   if(ops[i]==='×'&&v<=90)display=Array.from({length:a},()=>'<i>'+'●'.repeat(b)+'</i>').join('');
   else if(v>90||v<0)display='<b>'+a+' '+ops[i]+' '+b+'</b>';
   else display='<i>'+'▮'.repeat(Math.floor(v/10))+'●'.repeat(v%10)+'</i>';
  }
  return `<div class="tray"><strong>${a} ${ops[i]||'□'} ${b}</strong><div class="choices">${fixed?'': ['+','−','×'].map(op=>act(op,'op','option',`data-i="${i}" data-op="${op}" aria-pressed="${ops[i]===op}"`)).join('')}</div>
  ${s.check?'':'<div class="objects">'+display+'</div><b>'+(v??'?')+'</b>'}</div>`
 }).join('');
 return '<div class="balance">'+trays+'</div>'+(s.check?'':'<div class="beam" style="transform:rotate('+tilt+'deg)"></div><div class="pivot"></div><small>▮ = ten &nbsp; ● = one</small>')
}
// Objective: Process lesson choices and checks.
// Expected output: Updated selection, feedback or progress as required by the action.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
function lessonAction(a,b){
 if(!['setTime','tick','tile','choose','pick','op','undo','check','replay','hint','next'].includes(a))return false;
 if(a==='next'||a==='replay'){
  lesson=data.lessons[level.id]={i:a==='next'?lesson.i+1:0};data.story=level.id;
  renderLesson();scrollTo(0,0);return true
 }
 if(a==='hint'){
  lesson.help=true;save();feedback('hint',step.hint);return true
 }
 if(a==='tick'||a==='setTime'){
  setMinute(a==='tick'?lesson.minute+(step.events?60:1)*Number(b.dataset.add):+b.dataset.time);return true
 }
 if(a==='check'){
  const s=step;
  let answer=(lesson.answer||'').trim(), expected=s.key;
  if(s.kind==='number'&&/^\d+$/.test(answer))answer=String(Number(answer));
  if(s.kind==='clock'){answer=time(lesson.minute);expected=time(s.goal)}
  if(s.kind==='schedule')answer=lesson.picks?.length===2?lesson.picks.join(' → '):'';
  if(s.kind==='balance'){
   answer=lesson.ops.every(Boolean)?lesson.ops.join(' '):'';
   expected=level.id==='scale'?'+ +':'− ×'
  }
  if(s.kind==='tiles')answer=lesson.tiles.join(' ');
  if(!answer){feedback('hint','Try an answer first.');return true}
  const writing=s.kind==='write';
  const ok=writing||answer===expected;
  const log={type:writing?'writing':s.check?'check':'guided',level:level.title,prompt:s.prompt,answer,guide:s.guide,ok:writing?null:ok,help:!!lesson.help,repeat:data.attempts.some(x=>x.prompt===s.prompt),when:Date.now()};
  data.attempts.push(log);save();chime(ok);
  if(ok){lesson.done=true;completeStep()}
  else{lesson.help=true;save();feedback('no','Try again. '+(s.kind==='clock'&&s.events?'Look at the hour and the a.m. or p.m. label.':s.hint))}
  $('#buttons').scrollIntoView({block:'nearest'});return true
 }
 if(a==='choose'){
  lesson.answer=lesson.order[b.dataset.i];
  app.querySelectorAll('[data-act=choose]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
  $('#message').innerHTML='';save();return true
 }
 if(a==='tile')lesson.tiles.push(lesson.order[b.dataset.i]);
 if(a==='op')lesson.ops[b.dataset.i]=b.dataset.op;
 if(a==='pick'){lesson.picks??=[];const v=step.cells[b.dataset.i];if(lesson.picks.length===2)lesson.picks=[];if(!lesson.picks.includes(v))lesson.picks.push(v)}
 if(a==='undo')(lesson.picks||lesson.tiles||[]).pop();
 $('#model').innerHTML=model();$('#message').innerHTML='';save();return true
}
