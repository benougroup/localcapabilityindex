'use strict';
function home(){
 const resume=data.story;
 const spark=(c,pos)=>`<svg class="spark sp${pos}" viewBox="0 0 40 42" aria-hidden="true"><path fill="${c}" d="M20 0Q23 18 40 21Q24 22 20 42Q16 24 0 21Q16 17 20 0Z"/></svg>`;
 app.innerHTML=`<header class="top mainnav"><a class="stars" href="progress/index.html" aria-label="My stars, ${data.stars.length} earned">${icon('star',29)} ${data.stars.length}</a><span class="fill"></span>
 <button class="round" data-act="audio" aria-label="Turn sound ${data.sound?'off':'on'}">${icon(data.sound?'sound':'mute')}</button>
 <a class="round" href="grown-ups/index.html" aria-label="Grown-ups">${icon('grown')}</a></header>
 <section class="landing">
 <div class="logotype">${spark('#ffb233',1)+spark('#f97c58',2)+spark('#ffbc36',3)+spark('#62c7b6',4)}
 <h1>Ninja <em>Kitties</em></h1><div class="ribbon"><span>${icon('paw',18)} Learning Quest ${icon('paw',18)}</span></div></div>
 <div class="lineup" aria-label="Fuzzy, Furry, Fluffy and their friend Frizzy">
 <img alt="" class="lawn" src="assets/meadow.webp">
 ${['fuzzy','furry','fluffy','frizzy'].map((k,i)=>`<button data-act="meet" data-n="${i}" aria-label="Meet ${cap(k)}" class="kitty cat${i}">${picture(k)}</button>`).join('')}</div>
 <div class="main-actions">
 ${link(icon('play',28)+(resume?'Continue Story':'Start Story'),storyPath(resume||'day'),'primary hero')}
 ${link(icon('map',29)+'Choose Stage','stages/index.html','gold hero')}</div>
 <nav class="shortcuts">${[['book','Questions','questions/index.html'],['quiz','Quizzes','quizzes/index.html'],['battle','Adventure','games/ninja-kitties/index.html']].map(([k,t,h])=>`<a href="${h}">${badge(k)}${t}</a>`).join('')}</nav>
 </section>`;
}
function meet(n){
 let [k,name,copy]=[['fuzzy','Fuzzy','I bring the lightning! Let’s balance some numbers.'],['furry','Furry','I’m the fire kitty. Help me get Daddy to school on time!'],['fluffy','Fluffy','I use ice magic. Let’s find Daddy’s glasses together.'],['frizzy','Frizzy','I’m the sisters’ new friend. I use earth magic to help things grow!']][n];
 dialog(picture(k,'portrait')+'<h2>'+name+'</h2><p>'+copy+'</p>'+link('Play together',storyPath(['scale','day','words','gap'][n])))
}
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function stages(){
 const subject=params.get('subject'), stage=params.get('stage');
 const shown=chapters.filter(c=>c.subject===subject);
 let body;
 if(!shown.length)body='<h1>Choose a subject</h1>'+['Maths','English'].map((s,i)=>row(s,i?'Sentences and verbs':'Time and equations',picture(i?'fluffy':'furry'),'stages/index.html?subject='+s)).join('');
 else if(!shown.some(c=>c.id===stage))body='<h1>Choose a stage</h1>'+shown.map(c=>row(c.title,c.levels.length+' levels',badge(c.icon),'stages/index.html?subject='+subject+'&stage='+c.id)).join('');
 else{
  const c=shown.find(ch=>ch.id===stage);
  body='<h1>'+c.title+'</h1>'+c.levels.map((l,i)=>row(l.title,'Level '+(i+1),data.stars.includes(l.id)?icon('star',40):`<span class="num">${i+1}</span>`,storyPath(l.id))).join('')
    +`<div class="actions">${link('Questions','questions/index.html?topic='+c.topic,'plain')+link('Take a quiz','quizzes/index.html?topic='+c.topic)}</div>`;
 }
 app.innerHTML=nav(subject?esc(subject):'Choose Stage',!subject?'index.html':'stages/index.html'+(stage?'?subject='+encodeURIComponent(subject):''))+'<section class="sheet library">'+body+'</section>'
}
function row(title,sub,mark,url){
 return `<a class="menurow" href="${url}">${mark}<span><strong>${title}</strong><small>${sub}</small></span>${icon('next',20)}</a>`
}
function progress(parent=false){
 let html='<h1>'+(parent?'Grown-ups':'My stars')+'</h1>';
 const fresh=data.attempts.filter(a=>a.type==='check');
 if(!parent)html+=picture('frizzy','portrait')+'<h2>'+data.stars.length+' stars collected</h2><p>Earn one star for each lesson and each quiz topic you finish.</p>';
 html+=chapters.map(c=>row(c.title,c.levels.filter(l=>data.stars.includes(l.id)).length+' of '+c.levels.length+' lessons finished',badge(c.icon),'stages/index.html?subject='+c.subject+'&stage='+c.id)).join('');
 if(parent){
  html+='<h2>Independent checks</h2><p>Stars show completion. A first answer, a retry and an answer after help are recorded separately.</p>';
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
 if(a==='reset')return dialog('<h2>Clear all lessons, stars and quiz results?</h2>'+act('Keep progress','dismiss')+act('Clear learning progress','clearAll','plain'));
 if(a==='clearAll'){data=empty();save();popup.close();return progress(true)}
 if(a==='grade'){data.attempts[+b.dataset.i].grade=b.dataset.grade;save();return progress(true)}
 if(page.startsWith('learn/')&&lessonAction(a,b))return;
 if(roundAction(a,b))return;
 navAction(a,b)
});
function boot(){
 switch(page){
 case '':return home();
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
