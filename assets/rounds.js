'use strict';
const cards = new Map(deck.cards.map(c=>[c.id,c]));
const isTime=c=>c.id.startsWith('OD')&&c.subject==='Maths'&&c.id!=='OD03';
const topics=[
 ['time','Time','Maths',isTime,'clock'],
 ['numbers','Number workshop','Maths',c=>c.map==='Number Workshop','maths'],
 ['fair','Money and stories','Maths',c=>c.id.startsWith('SF')||c.id.startsWith('OD03'),'maths'],
 ['groups','Equal groups','Maths',c=>c.map==='Training Academy'&&c.deck==='mission','maths'],
 ['dates','Calendar camp','Maths',c=>c.map==='Calendar Camp','clock'],
 ['maps','Maps and shapes','Maths',c=>['Town Trail','Build and Discover'].includes(c.map),'map'],
 ...['multiplication','addition','subtraction'].map(d=>[d,capDeck(d),'Maths',c=>c.deck===d,'maths',true]),
 ['grammar','Grammar','English',c=>c.map==='Training Academy','book'],
 ['stories','Reading clues','English',c=>['Open Day','Lost Property','School Fair'].includes(c.map)&&c.deck==='mission','book'],
 ['explore','Places and dates','English',c=>['Build and Discover','Calendar Camp','Town Trail'].includes(c.map),'map'],
 ...[3,4,6].map(n=>['unit'+n,'Unit '+n+' words','English',c=>c.id.startsWith('U'+n+'-'),'book']),
 ['science','Living things','New Science',()=>true,'book'],
 ['humanities','Textbook and news','Humanities',()=>true,'book'],
 ['writing','Writing','Writing',()=>true,'book']
].map(([id,title,subject,test,art,fast])=>({id,title,subject,art,fast,items:deck.cards.filter(c=>c.subject===subject&&test(c))}));
function capDeck(s){return s[0].toUpperCase()+s.slice(1)}
const missed=()=>{const wrong=new Set();for(let r of data.reports)for(let x of r.items)x.answer===cards.get(x.id)?.key?wrong.delete(x.id):wrong.add(x.id);return [...wrong].map(id=>cards.get(id)).filter(Boolean)};
let round,question,started=0;
const mode=()=>page==='quizzes'?'quiz':'practice';
// Objective: Offer practice and quizzes across subjects.
// Expected output: Subject and topic links with relevant saved rounds.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
function library(){
 const quiz=mode()==='quiz',title=quiz?'Quizzes':'Questions',id=params.get('topic'),subject=params.get('subject');
 const topic=topics.find(t=>t.id===id);
 const here=pathTo(page),back=topic?here+'?subject='+topic.subject:subject?here:'index.html';
 let content='',pending=data.rounds[mode()];
 if(pending)content+=link('Resume '+esc(pending.title)+' · '+(pending.pos+1)+' / '+pending.items.length,'play/index.html?mode='+mode(),'gold');
 if(topic){
  content+='<h1>'+topic.title+'</h1><p>'+topic.subject+' · Term 1</p>';
  if(topic.fast)content+='<label class="toggle"><input type="checkbox" id="timer"> Show time after the round</label>';
  if(id==='multiplication')content+='<label>Times table <select id="table"><option value="">All</option>'+Array.from({length:10},(_,i)=>'<option>'+(i+1)+'</option>').join('')+'</select></label>';
  content+='<p>'+(quiz?'You can go back. See answers after you submit.':'Check each answer as you go.')+'</p><div class="actions">'+[5,10].filter(n=>topic.items.length>=n).map(n=>act(n+' questions','begin',n===5?'primary':'plain','data-size="'+n+'"')).join('')+'</div>';
  if(!quiz)content+='<h2>Pick one question</h2>'+topic.items.map((q,i)=>`<button class="single" data-act="begin" data-item="${q.id}"><b>${i+1}</b><span>${esc(q.prompt)}</span>${icon('next',18)}</button>`).join('');
 }else if(['Maths','English','Writing','New Science','Humanities'].includes(subject)){
  content+='<h1>'+subject+'</h1>'+topics.filter(t=>t.subject===subject).map(t=>row(t.title,t.items.length+' questions',t.art==='map'?icon('map',38):badge(t.art),here+'?topic='+t.id)).join('');
  content+=act('Mix '+subject+' topics','begin','plain','data-mix="'+subject+'"')
 }else{
  content+='<h1>'+title+'</h1><p>Term 1 · '+(quiz?'See your results at the end.':'Get help as you go.')+'</p>';
  content+=['Maths','English','Writing','New Science','Humanities'].map((s,i)=>row(s,['Time, numbers and more','Grammar, reading and words','Short writing warm-ups','Living things and their needs','Textbook and news'][i],badge(i?'book':'maths'),here+'?subject='+s)).join('');
  content+=act('Mix Maths and English','begin','plain','data-mix="mixed"');
  if(missed().length)content+=act('Try missed questions','begin','plain','data-mix="missed"')
 }
 app.innerHTML=nav(title,back)+'<section class="sheet library">'+content+'</section>';
}
// Objective: Build a round within the chosen topic or mix.
// Expected output: A saved question selection with the maths and English mix kept separate.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
function begin(setup){
 const {size,item,mix,table,timed}=setup;
 const topic=topics.find(t=>t.id===params.get('topic'));
 let pool=item?[cards.get(item)]:mix==='missed'?missed():mix?deck.cards.filter(c=>c.deck==='mission'&&(mix==='mixed'?['Maths','English'].includes(c.subject):c.subject===mix)):topic.items;
 if(table)pool=pool.filter(c=>c.prompt.startsWith(table+' ×'));
 const seen=new Map();
 for(const r of data.reports)for(const x of r.items)seen.set(x.id,(seen.get(x.id)||0)+1);
 const pick=a=>shuffle(a).sort((x,y)=>(seen.get(x.id)||0)-(seen.get(y.id)||0));
 if(mix==='mixed'){
  const m=pick(pool.filter(c=>c.subject==='Maths')),e=pick(pool.filter(c=>c.subject==='English'));
  pool=[m[0],e[0],m[1],e[1],m[2]]
 }else pool=pick(pool);
 const items=pool.slice(0,Number(size)||5).map(c=>({id:c.id,options:shuffle(c.options)}));
 if(!items.length)return;
 const r={id:Date.now(),quiz:mode()==='quiz',topic:topic?.id||mix,title:topic?.title||(mix==='missed'?'Missed questions':mix==='mixed'?'Mixed round':mix+' mix'),items,pos:0,timed,ms:0};
 data.rounds[mode()]=r;save();
 if(!durable){round=r;return playRound()}
 go('play/index.html?mode='+mode())
}
function stopTimer(){if(started){round.ms+=performance.now()-started;started=0;save()}}
function resumeTimer(){if(round?.timed&&playing&&!popup.open&&!document.hidden&&!round.items[round.pos].checked&&!round.review&&!started)started=performance.now()}
document.addEventListener('visibilitychange',()=>document.hidden?stopTimer():resumeTimer());
window.addEventListener('pagehide',stopTimer);
popup.addEventListener('close',resumeTimer);
// Objective: Present the current practice or quiz item.
// Expected output: Answer controls and a source label when available.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
function playRound(){
 round??=data.rounds[params.get('mode')];
 if(!round)return go('questions/index.html');
 playing=active=true;
 const r=round,x=r.items[r.pos],prev=r.quiz?'quizzes':'questions';
 question=cards.get(x.id);
 const title=(r.quiz?'Quiz':'Practice')+' · '+(r.pos+1)+' / '+r.items.length;
 const pointer=nav(r.review?'Check your answers':title,prev+'/index.html',true);
 if(r.review){
  stopTimer();
  let left=r.items.filter(t=>t.answer==null).length;
  app.innerHTML=pointer+'<section class="sheet"><h1>Ready to finish?</h1><p>'+(left?left+' unanswered. Tap a question to go back.':'All answered. Tap one to change it.')+'</p>'+r.items.map((t,i)=>`<button class="single" data-act="jump" data-i="${i}"><b>${i+1}</b>${esc(t.answer??'No answer')}${icon('next',18)}</button>`).join('')+act('Submit quiz','submit')+'</section>';
  save();return
 }
 let figure=question.figure?`<button class="figure" data-act="zoom" aria-label="Enlarge picture">${deck.figures[question.figure]}<small>Tap to enlarge</small></button>`:'';
 const opts=x.options.map((o,i)=>act('<b>'+String.fromCharCode(65+i)+'</b><span>'+esc(o)+'</span>','answer','option answer '+(x.checked&&o===question.key?'right':''),`data-i="${i}" aria-pressed="${o===x.answer}" ${x.checked?'disabled':''}`)).join('');
 const correct=x.answer===question.key;
 const fb=x.checked?`<p role="status" class="feedback ${correct?'yes':'no'}"><strong>${correct?'Correct!':'The answer is '+esc(question.key)+'.'}</strong> ${esc(question.explanation)}</p>`:'';
 const end=r.pos===r.items.length-1;
 let actions=r.quiz?(r.pos?act('Back','prev','plain'):'')+act(end?'Review':'Next','forward'):x.checked?act(end?'See results':'Next','forward'):act('Check','mark','primary',x.answer==null?'disabled':'');
 app.innerHTML=pointer+`<section class="sheet quiz"><div class="steps">${r.items.map((t,i)=>'<i class="'+(i<=r.pos?'lit':'')+'"></i>').join('')}</div>
 <div class="instruction">${esc(question.source||r.title)}</div><h1 class="prompt">${esc(question.prompt)}</h1>${figure}
 <div class="answers">${opts}</div>${fb}<div class="actions">${actions}</div>
 ${question.subject==='Maths'?act(icon('pen',20)+' Scribble pad','pad','text'):''}</section>`;
 save();resumeTimer()
}
function submit(){
 stopTimer();active=playing=false;
 for(const x of round.items)delete x.ink;
 round.score=round.items.filter(t=>t.answer===cards.get(t.id).key).length;
 data.reports.push(round);
 delete data.rounds[round.quiz?'quiz':'practice'];
 if(round.quiz)stamp('quiz-'+round.topic);
 save();chime();
 if(!durable)return results(round);
 go('results/index.html?id='+round.id)
}
function results(current){
 let r=current||data.reports.find(t=>String(t.id)===params.get('id'));
 if(!r)return go('progress/index.html');
 let rows=r.items.map((x,i)=>{
  const q=cards.get(x.id),ok=x.answer===q.key;
  return `<article class="review ${ok?'correct':'wrong'}"><strong>${i+1}. ${esc(q.prompt)}</strong>${q.figure?deck.figures[q.figure]:''}<p>${ok?'Correct':x.answer==null?'Unanswered':'Your answer · '+esc(x.answer)}</p><b>${esc(q.key)}</b> · ${esc(q.explanation)}</article>`
 }).join('');
 const topic=topics.find(t=>t.id===r.topic),c=chapters.find(c=>c.topic===r.topic);
 const destination=(r.quiz?'quizzes':'questions')+'/index.html'+(topic?'?topic='+r.topic:'');
 app.innerHTML=nav('Results',destination)+`<section class="sheet"><h1>${esc(r.title)}</h1><div class="score">${icon('star',42)} ${r.score} / ${r.items.length}</div>
 <p>${r.timed?Math.round(r.ms/1000)+' seconds · ':''}${r.score===r.items.length?'All correct!':'Take a look at your answers.'}</p>
 ${link('Play again',destination)}${c?link('Visit the lessons','stages/index.html?subject='+c.subject+'&stage='+c.id,'plain'):''}${rows}</section>`
}
function pad(){
 dialog('<h2>Scribble pad</h2><p>'+esc(question.prompt)+'</p><canvas width="800" height="560" id="pad"></canvas>'+act('Clear','clearPad','plain')+act('Done','dismiss'));
 const canvas=$('#pad'),ctx=canvas.getContext('2d'),item=round.items[round.pos];
 item.ink??=[];
 const point=e=>{const r=canvas.getBoundingClientRect();return [Math.round((e.clientX-r.left)*800/r.width),Math.round((e.clientY-r.top)*560/r.height)]};
 ctx.lineWidth=6;ctx.lineCap='round';ctx.strokeStyle='#2b486b';
 function draw(path){ctx.beginPath();for(let p of path)ctx.lineTo(...p);ctx.stroke()}
 item.ink.forEach(draw);
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);item.ink.push([point(e)])};
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){const seq=item.ink.at(-1);seq.push(point(e));draw(seq.slice(-2))}};
 canvas.onpointerup=save
}
let pendingRound;
function roundAction(a,b){
 if(a==='begin'){
  pendingRound={...b.dataset,table:$('#table')?.value,timed:!!$('#timer')?.checked};
  if(data.rounds[mode()])dialog('<h2>Start a new round?</h2><p>This replaces the unfinished round.</p>'+act('Keep my place','dismiss')+act('Start new','replace','plain'));
  else begin(pendingRound);
  return true
 }
 if(a==='replace'){popup.close();begin(pendingRound);return true}
 if(!playing)return false;
 let r=round,x=r.items[r.pos];
 if(['pad','zoom','leave','pause'].includes(a))stopTimer();
 switch(a){
 case 'answer':
  if(x.checked)return true;
  x.answer=x.options[b.dataset.i];x.first??=x.answer;break;
 case 'mark':if(x.answer==null||x.checked)return true;stopTimer();x.checked=true;chime(x.answer===question.key);break;
 case 'jump':r.pos=+b.dataset.i;r.review=false;break;
 case 'prev':r.pos=Math.max(0,r.pos-1);break;
 case 'forward':if(r.pos+1<r.items.length)r.pos++;else if(r.quiz)r.review=true;else{submit();return true}break;
 case 'submit':submit();return true;
 case 'zoom':dialog('<div class="large-figure">'+deck.figures[question.figure]+'</div>');return true;
 case 'pad':pad();return true;
 case 'clearPad':x.ink=[];$('#pad').getContext('2d').clearRect(0,0,800,560);save();return true;
 default:return false;
 }
 playRound();if(a!=='answer')scrollTo(0,0);return true
}
