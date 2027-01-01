'use strict';
// Objective: Introduce a guide.
// Expected output: A short scene and a link to that guide’s lesson.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
function meet(n){
 let [k,name,copy]=[['fuzzy','Fuzzy','I bring the lightning! Let’s balance some numbers.'],['furry','Furry','I’m the fire kitty. Help me fix the clock and bring back the sun!'],['fluffy','Fluffy','I use ice magic. Let’s find Daddy’s glasses together.'],['frizzy','Frizzy','I’m the sisters’ new friend. I use earth magic to help things grow!']][n];
 dialog(picture(k,'portrait')+'<h2>'+name+'</h2><p>'+copy+'</p>'+link('Play together',storyPath(['scale','day','words','plants'][n])))
}
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
// Objective: Let children revisit a subject, game or level.
// Expected output: Open stage choices with progress markers and teaching links.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
// Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270101-REVIEW
function stages(){
 const subject=params.get('subject'), stage=params.get('stage');
 const shown=chapters.filter(c=>c.subject===subject);
 let body;
 if(!shown.length)body='<h1>Choose a subject</h1>'+row('Term 1 lessons','Review all five subjects',badge('book'),'teach/review/index.html')+['Maths','English','New Science','Humanities'].map((s,i)=>row(s,['Time and equations','Sentences and verbs','Living things, animals and plants','Caring, inventions and news'][i],picture(['furry','fluffy','frizzy','fuzzy'][i]),'stages/index.html?subject='+s)).join('')+gameMenu()+teachingMenu();
 else if(!shown.some(c=>c.id===stage))body='<h1>Choose a stage</h1>'+shown.map(c=>row(c.title,c.levels.length+' levels',badge(c.icon),'stages/index.html?subject='+subject+'&stage='+c.id)).join('');
 else{
  const c=shown.find(ch=>ch.id===stage);
  body='<h1>'+c.title+'</h1>'+c.levels.map((l,i)=>row(l.title,'Level '+(i+1),data.stars.includes(l.id)?icon('star',40):`<span class="num">${i+1}</span>`,storyPath(l.id))).join('')
    +`<div class="actions">${link('Questions','questions/index.html?topic='+c.topic,'plain')+link('Take a quiz','quizzes/index.html?topic='+c.topic)}</div>`;
 }
 app.innerHTML=nav(subject?esc(subject):'Choose Stage',!subject?'index.html':'stages/index.html'+(stage?'?subject='+encodeURIComponent(subject):''))+'<section class="sheet library">'+body+'</section>'
 if(location.hash==='#games')document.getElementById('games')?.scrollIntoView()
}
function row(title,sub,mark,url){
 return `<a class="menurow" href="${url}">${mark}<span><strong>${title}</strong><small>${sub}</small></span>${icon('next',20)}</a>`
}
// Objective: Separate lesson completion from independent practice.
// Expected output: Stars, recent attempts and optional parent controls.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
// Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270101-REVIEW
function progress(parent=false){
 let html='<h1>'+(parent?'Grown-ups':'My stars')+'</h1>';
 const fresh=data.attempts.filter(a=>a.type==='check');
 if(!parent)html+=picture('frizzy','portrait')+'<h2>'+data.stars.length+' stars collected</h2><p>Earn one star for each lesson and each quiz topic you finish.</p>';
 html+=chapters.map(c=>row(c.title,c.levels.filter(l=>data.stars.includes(l.id)).length+' of '+c.levels.length+' lessons finished',badge(c.icon),'stages/index.html?subject='+c.subject+'&stage='+c.id)).join('');
 if(parent){
  html+=row('Term 1 lessons','See the topic checklist',badge('book'),'teach/review/index.html')+teachingMenu()+'<h2>Independent checks</h2><p>Stars show completion. A first answer, a retry and an answer after help are recorded separately.</p>';
  const written=data.attempts.filter(a=>a.type==='writing');
  html+=written.map(a=>`<article class="review"><strong>${esc(a.prompt)}</strong><p>${esc(a.answer)}</p><p>${esc(a.guide)}</p>${a.grade?'Reviewed · '+esc(a.grade):['Clear','Try again'].map(g=>act(g,'grade','plain',`data-i="${data.attempts.indexOf(a)}" data-grade="${g}"`)).join('')}</article>`).join('');
  html+=fresh.length?fresh.slice(-20).reverse().map(a=>`<article class="review"><strong>${esc(a.level)}</strong><p>${esc(a.prompt)}<br>Answered “${esc(a.answer)}” · ${a.ok?'Correct':'Try again'} · ${a.help?'With help':a.repeat?'Repeat':'First try'}</p></article>`).join(''):'<p>No checks yet.</p>';
  html+='<h2>Practice and quiz history</h2>';
 }
 html+=data.reports.slice(-12).reverse().map(r=>row(esc(r.title),r.score+' / '+r.items.length+' · '+(r.quiz?'Quiz':'Practice')+(r.help?' · Help used':''),badge(r.quiz?'quiz':'book'),'results/index.html?id='+r.id)).join('');
 if(parent)html+='<p>Progress is saved in this browser when available. Adventure saves are separate.</p>'+act('Reset learning progress','reset','plain');
 app.innerHTML=nav(parent?'Grown-ups':'My learning')+'<section class="sheet">'+html+link('Choose Stage','stages/index.html')+'</section>'
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
 const a=b.dataset.act;
 if(a==='meet')return meet(+b.dataset.n);
 if(a==='reset')return dialog('<h2>Clear all lessons, review ticks, stars and quiz results?</h2>'+act('Keep progress','dismiss')+act('Clear learning progress','clearAll','plain'));
 if(a==='clearAll'){data=empty();save();popup.close();return progress(true)}
 if(a==='grade'){data.attempts[+b.dataset.i].grade=b.dataset.grade;save();return progress(true)}
 if(page.startsWith('learn/')&&lessonAction(a,b))return;
 if(roundAction(a,b))return;
 navAction(a,b)
});
// Objective: Select the activity from the generated page identifier.
// Expected output: One active page, including standalone games and teaching tools.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-PAST
// Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270101-REVIEW
function boot(){
 switch(page){
 case '':return home();
 case 'teach/review':return reviewRoom();
 case 'teach/clock':return teachingClock();
 case 'teach/duration':return durationPage();
 case 'teach/words':return wordClock();
 case 'games/trail':return startArcade();
 case 'stages':return stages();
 case 'progress':return progress();
 case 'grown-ups':return progress(true);
 case 'questions':case 'quizzes':return library();
 case 'play':return playRound();
 case 'results':return results();
 default:return openLesson();
 }
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
boot();
