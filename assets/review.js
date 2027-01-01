'use strict';
const reviewPath='teach/review/index.html';
// Objective: Produce a shareable link without carrying any answers.
// Expected output: A local home, subject or lesson URL.
// Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
function reviewUrl(book,unit){
 return reviewPath+(book?'?subject='+book.id:'')+(unit?'&lesson='+unit.id:'')
}
// Objective: Flatten the ordered groups for navigation and counts.
// Expected output: An ordered list of the subject's activities.
// Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
function unitsOf(book){return book.groups.flatMap(g=>g.slice(1))}
// Objective: Read only explicit review ticks in this browser.
// Expected output: Unseen lessons and old saves count as unticked.
// Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
function reviewed(unit){return data.review?.[unit.id]===true}
// Objective: Keep optional work out of the required topic count.
// Expected output: An accessible progress strip shared by both lists.
// Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
function reviewMeter(book){
 const list=unitsOf(book).filter(u=>u.id!=='solids'),n=list.filter(reviewed).length;
 return `<div class="study-meter"><progress max="${list.length}" value="${n}" aria-label="Topics reviewed"></progress><span>${n} / ${list.length}</span></div>`
}
// Objective: Open a book or its lesson and recover from a stale link.
// Expected output: A selected view with explicit links back to its parent.
// Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
function reviewRoom(){
 const book=termBooks.find(b=>b.id===params.get('subject'));
 const unit=book&&unitsOf(book).find(l=>l.id===params.get('lesson'));
 app.dataset.book=book?.id||'';
 if(unit)return reviewLesson(book,unit);
 if(book)return reviewIndex(book);
 app.innerHTML=nav('Term 1 lessons')+`<section class="study desk">
  <div class="desk-head">${badge('book')}<div><h1>What shall we learn?</h1><p>Pick a subject. Try a lesson together.</p></div></div>
  <div class="books">${termBooks.map(b=>`<a class="book" data-book="${b.id}" href="${reviewUrl(b)}">
   ${picture(b.guide)}<div class="book-copy"><div class="book-top"><h2>${b.name}${b.label?' · '+b.label:''}</h2><small>${b.date}</small></div>
    <p>${b.summary}</p>${reviewMeter(b)}</div>${icon('next',19)}</a>`).join('')}</div>
  <details class="scope"><summary>Grown-ups · Check coverage</summary>
   <p>January 2027 · Ticks count topics you marked as reviewed on this browser. They are separate from stars and quiz scores. Extra work and missing materials are outside the totals.</p>
   ${termBooks.map(b=>`<h3>${b.label||b.name}</h3><p lang="${b.label?'zh-HK':'en'}">${b.scope}</p>${b.gap?`<p class="needed">${b.gap}</p>`:''}`).join('')}
  </details>
 </section>`
}
// Objective: Show a subject checklist in book order.
// Expected output: Open lessons and optional material, a filter and source gaps which remain visible.
// Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-PATTERNS
function reviewIndex(book){
 const zh=book.id==='chinese';
 app.innerHTML=nav('Term 1 lessons',reviewPath)+`<section class="study index">
 <div class="index-title">${picture(book.guide)}<div><small>${book.date} · Term 1</small><h1>${book.name}</h1>${reviewMeter(book)}</div>
 <label><input type="checkbox" id="todo"> To review</label></div>
 ${book.id==='maths'?`<a class="open-time" href="multiplication.html">${badge('maths')} Multiplication patterns ${icon('next',16)}</a>`:''}
 <details class="scope"><summary>What to revise</summary><p lang="${zh?'zh-HK':'en'}">${book.scope}</p></details>
 ${book.gap?`<aside class="needed">${book.gap}</aside>`:''}
 <div class="topics" lang="${zh?'zh-HK':'en'}">${book.groups.map(g=>`<section><h2>${g[0]}</h2>
  ${g.slice(1).map(u=>`<a class="topic${reviewed(u)?' ticked':''}" href="${reviewUrl(book,u)}"><span class="tick">${reviewed(u)?icon('check',18)+'<span class="visually">Reviewed</span>':''}</span>
   <span><small>${u.ref}</small>${u.title}</span>${icon('next',18)}</a>`).join('')}</section>`).join('')}</div>
 <p id="nothing" hidden>Every available topic here is ticked. Untick “To review” to play again.</p>
 <a class="btn plain" href="${reviewPath}">All subjects</a></section>`;
 const toggle=$('#todo');
 toggle.onchange=()=>{
  for(const group of app.querySelectorAll('.topics section')){
   for(const a of group.querySelectorAll('.topic'))a.hidden=toggle.checked&&a.classList.contains('ticked');
   group.hidden=!group.querySelector('.topic:not([hidden])')
  }
  $('#nothing').hidden=!!app.querySelector('.topic:not([hidden])')
 }
}
// Objective: Pair a worked example with a reasoning prompt and independent practice.
// Expected output: Editable examples, optional review status and direct next lesson navigation.
// Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-THINK
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-DRAG
function reviewLesson(book,unit){
 const list=unitsOf(book),pos=list.indexOf(unit),next=list[pos+1],zh=book.id==='chinese';
 const root=reviewUrl(book);
 const number=unit.id==='solids'?'Extra':(pos+1)+' / '+list.filter(u=>u.id!=='solids').length;
 const task={match:['Make the pairs','配一配'],order:['Put in order','排一排'],plan:['Write together','一起寫'],pick:['Your turn','試一試']}[unit.activity.kind];
 app.innerHTML=nav(book.name+' · '+number,root)+`<article class="study live" data-topic="${unit.id}" data-model="${unit.model}" lang="${zh?'zh-HK':'en'}">
 <div class="lesson-head">${picture(book.guide)}<div><small>${unit.ref}</small><h1>${unit.title}</h1></div></div>
 <div class="lesson-panels">
 <section class="show-me"><p class="teach-copy">${unit.teach}</p>
 <div class="example-pager">
  <button aria-label="${zh?'上一個例子':'Previous example'}">${icon('back',22)}</button>
  <select aria-label="${zh?'選擇例子':'Choose an example'}">${unit.examples.map(([label],i)=>`<option data-example="${i}" value="${i}">${i+1} / ${unit.examples.length} · ${label}</option>`).join('')}<option value="custom" disabled hidden>${zh?'自選':'Your example'}</option></select>
  <button aria-label="${zh?'下一個例子':'Next example'}">${icon('next',22)}</button>
 </div>
 <div class="study-example" aria-live="polite"></div>
 <div id="model"></div><div id="extras"></div>
 </section>
 <div class="study-practice">
 <section class="try-it"><h2>${task[zh?1:0]}</h2><div id="exercise"></div>
 <div class="study-result" role="status"></div>
 <button id="again" hidden>${icon('redo',18)} ${zh?'再試一次':'Try again'}</button></section><section class="thinking"></section></div></div>
 <footer class="study-bottom"><button id="reviewed"></button>
 <a class="btn primary" href="${next?reviewUrl(book,next):root}">${next?(zh?'下一課':next.id==='solids'?'Optional extra':'Next lesson'):(zh?'回目錄':'Topic list')} ${icon('next',19)}</a></footer>
 <a class="list-link" href="${root}">${zh?'查看全部課題':'See all topics'}</a>
 </article>`;
 const mark=$('#reviewed');
 // Objective: Keep the label consistent with a tick in either language.
 // Expected output: Updated mark text and pressed state.
 // Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
 const label=()=>{
  const done=reviewed(unit);
  mark.setAttribute('aria-pressed',done);
  mark.innerHTML=(done?icon('check',20):'<span class="tick"></span>')+(done?(zh?'已溫習':'Reviewed'):(zh?'標記已溫習':'Mark reviewed'))
 };
 label();
 mark.onclick=()=>{
  data.review??={};
  if(reviewed(unit))delete data.review[unit.id];else data.review[unit.id]=true;
  save();label()
 };
 const picker=$('.example-pager select');
 // Objective: Couple one worked example to its visual.
 // Expected output: The selected explanation and a matching drawing, with the activity state preserved.
 // Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-DRAG
 const show=i=>{
  picker.selectedIndex=i;
  $('.study-example').textContent=unit.examples[i][1];
  reviewVisual(unit,i)
 };
 thinkingActivity(book,unit);
 // Objective: Let readers swipe or use one compact example selector.
 // Expected output: The next worked example without disturbing answers.
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
 const turnExample=delta=>show(((picker.value==='custom'?(delta===1?-1:0):picker.selectedIndex)+delta+unit.examples.length)%unit.examples.length);
 picker.onchange=()=>show(picker.selectedIndex);
 app.querySelectorAll('.example-pager button').forEach((b,n)=>b.onclick=()=>turnExample(n?1:-1));
 let startX;
 const example=$('.study-example');
 example.onpointerdown=e=>{startX=e.clientX};
 lessonDrag(example,'.study-example',{ghost:false,target:()=>example,drop:(_,zone,x)=>{
  if(Math.abs(x-startX)>35)turnExample(x<startX?1:-1)
 }});
 show(0);
 reviewExtras(unit,zh);
 reviewExercise(unit,zh)
}
// Objective: Supply an untimed activity with hints, retry and read-aloud writing support.
// Expected output: Only local feedback, without grading open prose or changing stars.
// Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-THINK
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-DRAG
function reviewExercise(unit,zh){
 const a=unit.activity,area=$('#exercise'),status=$('.study-result'),again=$('#again');
 // Objective: Announce feedback in place.
 // Expected output: A hint on a miss or a teaching point on completion.
 // Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-DRAG
 const message=(msg,ok=false)=>{
  status.className='study-result '+(ok?'good':'help');
  status.textContent=msg;
  again.hidden=!ok;
  if(msg)status.scrollIntoView({block:'nearest'})
 };
 // Objective: Display the closing explanation.
 // Expected output: A retry button and an optional success chime.
 // Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
 const finish=()=>{chime(true);message(unit.why,true)};
 again.hidden=true;status.className='study-result';status.textContent='';
 again.onclick=()=>{reviewExercise(unit,zh);area.querySelector('button,textarea')?.focus()};
 if(a.kind==='plan'){
  area.innerHTML=`<p>${zh?'逐句說或寫。答案可以不同。離開後不會保留。':'Say or type one part at a time. Your words can be different. Writing clears when you leave.'}</p>
   ${a.parts.map(([question,model],i)=>`<div class="writing-step" ${i?'hidden':''}><label>${question}<textarea rows="2" maxlength="350" autocomplete="off"></textarea></label>
    <details><summary>${zh?'看例子':'See one example'}</summary>${model}</details>
    <button class="continue-part">${i===a.parts.length-1?(zh?'讀一讀':'Read it together'):(zh?'下一部分':'Next part')}</button></div>`).join('')}
    <div id="draft" hidden></div>`;
  const parts=area.querySelectorAll('.writing-step'),draft=$('#draft');
  // Objective: Join a live draft without storing or interpreting the wording.
  // Expected output: One safely rendered paragraph in the child's language.
  // Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
  const compose=()=>draft.textContent=Array.from(area.querySelectorAll('textarea'),t=>t.value.trim()).filter(Boolean).join(zh?'':' ');
  area.oninput=compose;
  parts.forEach((part,i)=>{
   const btn=part.querySelector('button');
   btn.onclick=()=>{
    btn.hidden=true;
    if(parts[i+1]){parts[i+1].hidden=false;parts[i+1].scrollIntoView({block:'nearest'})}
    else{draft.hidden=false;compose();finish()}
   }
  });
  return
 }
 lessonBoard(area,unit,zh,message,finish)
}
// Objective: Give each subject a working teaching surface where the example benefits from a visual.
// Expected output: An updated model with labelled controls, or just the worked text.
// Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-THINK
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-DRAG
function reviewVisual(unit,i){
 const model=$('#model'),kind=unit.model;
 model.replaceChildren();model.oninput=null;
 if(unit.id==='dates')return calendarLesson(model,i);
 if(unit.id==='coins')return coinLesson(model,i);
 // Objective: Keep diagrams legible on phone and tablet.
 // Expected output: A single labelled illustration with its own coordinate system.
 // Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
 const svg=(name,body)=>`<svg role="img" aria-label="${esc(name)}" viewBox="0 0 300 136" class="diagram">${body}</svg>`;
 // Objective: Add a labelled control and refresh only the output as the child changes it.
 // Expected output: A keyboard and touch operable model.
 // Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-DRAG
 const sliders=(settings,draw)=>{
  model.innerHTML='<div class="surface"></div>'+settings.map(([name,min,max,val])=>`<label>${name}<input type="range" min="${min}" max="${max}" value="${val}"><output>${val}</output></label>`).join('');
  // Objective: Retain slider focus when redrawing.
  // Expected output: Consistent numbers and diagram for the same input.
  // Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
  const refresh=()=>{
   const values=Array.from(model.querySelectorAll('input'),input=>{
    input.nextElementSibling.value=kind==='angle'&&input.min==='1'?input.value*10+'°':input.value;return +input.value
   });
   model.querySelector('.surface').innerHTML=draw(...values)
  };
  model.oninput=refresh;refresh();dragDiagram(model,kind)
 };
 if(['words','clock','duration'].includes(kind)){
  const start={minutes:[72,108,90],interval:[645,660,735,735],day:[0,720,665]}[unit.id][i];
  model.innerHTML=dial(start,true)+`<a href="teach/${kind}/index.html" class="open-time">${badge('clock')} Open ${({words:'Past &amp; to',clock:'My day',duration:'Time jumps'})[kind]} ${icon('next',16)}</a>`;
  return
 }
 if(kind==='abacus'){
  const digits=['927','702','279'][i];
  sliders(['Hundreds','Tens','Units'].map((n,j)=>[n,j?0:1,9,+digits[j]]),(...v)=>svg(v.join('')+' on the abacus',v.map((n,j)=>`<g transform="translate(${64+j*86} 0)"><path d="M0 10v94" stroke="#9daabd" stroke-width="5" stroke-linecap="round"/>
   ${Array.from({length:n},(_,k)=>`<rect x="-20" y="${94-k*10}" width="40" height="9" rx="4" fill="${['#644aae','#14776c','#cb5725'][j]}"/>`).join('')}
   <text y="127">${n*10**(2-j)}</text></g>`).join(''))+`<strong>${v.join('')} = ${v[0]*100} + ${v[1]*10} + ${v[2]}</strong>`);
 }else if(kind==='groups'){
  const examples={groups:[[3,1],[3,4],[3,4]],smalltables:[[2,6],[3,6],[5,6],[7,1]],bigtables:[[6,7],[7,6],[8,6],[9,6]],more:[[6,3],[6,3],[6,3]]};
  const [size,num]=examples[unit.id][i];
  sliders([['In each',1,10,size],['Groups',0,10,num]],(a,b)=>{
   const extra=unit.id==='more'&&i===2;
   const step=Math.min(24,(extra?225:265)/a,122/Math.max(b,1));
   return svg(b+' rows of '+a+(extra?' plus 2':''),Array.from({length:b},(_,r)=>Array.from({length:a},(_,c)=>`<circle cx="${(extra?125:150)+(c-(a-1)/2)*step}" cy="${68+(r-(b-1)/2)*step}" r="${step*.405}" fill="${r%2?'#147c70':'#7455b1'}"/>`).join('')).join('')+(extra?'<circle cx="271" cy="54" r="10" fill="#cf562d"/><circle cx="271" cy="82" r="10" fill="#cf562d"/>':''))+
   `<strong>${a} × ${b}${extra?' + 2':''} = ${a*b+(extra?2:0)}</strong><small>${b?Array(b).fill(a).join(' + '):'0'}${extra?' + 2':''}</small>`
  });
  const tools=document.createElement('div');
  tools.className='row-compare';
  tools.innerHTML='<button>− Row</button><button>+ Row</button><button>Turn array</button><p role="status"></p>';
  model.append(tools);
  const [sizeInput,rowInput]=model.querySelectorAll('input'),[less,more,swap]=tools.querySelectorAll('button');
  // Objective: Keep row controls within the same limits as the sliders.
  // Expected output: A disabled control at each boundary and a cleared comparison when manually changed.
  // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-THINK
  const updateRows=()=>{
   less.disabled=swap.disabled=+rowInput.value===0;
   more.disabled=+rowInput.value===10;
   tools.querySelector('p').textContent=''
  };
  const repaint=model.oninput;
  model.oninput=()=>{repaint();updateRows()};
  tools.querySelectorAll('button').forEach((btn,k)=>btn.onclick=()=>{
   const a=+sizeInput.value,b=+rowInput.value;
   if(k===2){sizeInput.value=b;rowInput.value=a}
   else rowInput.value=b+(k===0?-1:1);
   model.dispatchEvent(new Event('input'));
   tools.querySelector('p').textContent=k===2?`${a} × ${b} = ${b} × ${a}. The total stays the same.`:
    `One row ${k?'more':'less'} means ${a} ${k?'more':'fewer'}.`
  });
  updateRows()
 }else if(kind==='ruler'){
  sliders([['Start',0,10,[0,2,2][i]],['End',0,10,[6,8,9][i]]],(a,b)=>{
   const length=Math.abs(b-a);
   return svg(length+' cm',`<rect x="8" y="61" width="284" height="64" rx="7" fill="#ffdf90"/>
    ${Array.from({length:11},(_,k)=>`<path d="M${20+26*k} 61v26" stroke="#3c4854" stroke-width="2"/><text x="${20+26*k}" y="112">${k}</text>`).join('')}
    <path d="M${20+a*26} 61V32H${20+b*26}V61" fill="none" stroke="#2766a2" stroke-width="5"/>
    <circle cx="${20+a*26}" cy="32" r="6" fill="#13765d"/><circle cx="${20+b*26}" cy="32" r="6" fill="#bb4d1b"/>`)+`<strong>${Math.max(a,b)} − ${Math.min(a,b)} = ${length} cm</strong>`
  })
 }else if(kind==='angle'||kind==='paths'){
  if(kind==='paths'){
   model.innerHTML=svg('A point connected to three positions on the same line',`<path d="M15 100H285" stroke="#274368" stroke-width="4"/><path d="M40 100L150 18L255 100M150 18V100" stroke="#17786b" stroke-width="4" fill="none"/><path d="M150 84h16v16" stroke="#dd6b37" stroke-width="3" fill="none"/><circle cx="150" cy="18" r="6" fill="#274368"/><text x="40" y="126">A</text><text x="150" y="126">B</text><text x="255" y="126">C</text>`);return
  }
  sliders([['Open',1,17,[5,9,13][i]],['Length',4,10,9]],(a,l)=>{
   const t=a*Math.PI/18,x=Math.cos(t),y=Math.sin(t),name=a===9?'Right angle':a<9?'Acute angle':'Obtuse angle';
   return svg(name,`<g transform="translate(139 116)">
   <path d="M0 0L40 0A40 40 0 0 0 ${40*x} ${-40*y}Z" fill="#f5bf46"/>
   <path d="M0 -105V0H110M0 -23H23V0" fill="none" stroke="#8398ae" stroke-width="2" stroke-dasharray="5 3"/>
   <path d="M${l*10} 0H0L${l*10*x} ${-l*10*y}" fill="none" stroke="#135f79" stroke-width="6" stroke-linecap="round"/><circle cx="${l*10*x}" cy="${-l*10*y}" r="6" fill="#bd4d1c"/></g>`)+`<strong>${name}</strong>`
  })
 }else if(kind==='compass'){
  const names=['North','East','South','West'];
  let n=i===1?1:0;
  model.innerHTML='<div class="surface"></div><div class="turns"><button>↶ Left</button><button>Right ↷</button></div>';
  // Objective: Rotate the traveller without moving the compass points.
  // Expected output: Facing direction and the next direction to the right.
  // Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
  // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-DRAG

  const turn=d=>{
   n=(n+d+4)%4;
   model.querySelector('.surface').innerHTML=svg('Facing '+names[n],`<circle cx="150" cy="68" r="44" fill="#e3f2ff"/><text x="150" y="18">N</text><text x="150" y="133">S</text><text x="90" y="75">W</text><text x="210" y="75">E</text><path d="M150 30L170 99L150 86L130 99Z" fill="#cb4c2b" transform="rotate(${n*90} 150 68)"/>`)+`<strong>Face ${names[n]} · Right is ${names[(n+1)%4]}</strong>`
  };
  model.querySelectorAll('button').forEach((b,j)=>b.onclick=()=>turn(j?1:-1));turn(0);
  dragDiagram(model,kind,{read:()=>n,turn})
 }else if(kind==='calendar'){
  sliders([['Month',1,12,[4,7,2][i]],['Year',2024,2030,2024]],(m,y)=>{
   const first=new Date(y,m-1,1).getDay(),length=new Date(y,m,0).getDate();
   return `<strong>${reviewMonths[m-1]} ${y}</strong><div class="month">${[...'SMTWTFS'].map(w=>'<b>'+w+'</b>').join('')}${'<i></i>'.repeat(first)}${Array.from({length},(_,k)=>`<span class="${k+1===length?'paint':''}">${k+1}</span>`).join('')}</div>
    <strong>${length} days</strong>`
  })
 }else if(kind==='sum'){
  model.innerHTML=`<div class="sum-grid">${['','+',''].map((sign,r)=>`<div>${sign}${[...' '+['268','588','856'][r]].slice(1).map((digit,j)=>`<span class="${j===2-i?'paint':''}">${r===0&&j<2&&i>=1-j?'<sup>1</sup>':''}${r===2&&j<2-i?'·':digit}</span>`).join('')}</div>`).join('')}</div>`
 }else if(kind==='trade'){
  const tens=i?2:3,ones=i===0?0:i===1?10:i===2?4:0;
  model.innerHTML=svg(tens+' tens '+ones+' units',Array.from({length:tens},(_,j)=>`<g transform="translate(${52+j*36},10)">${Array.from({length:10},(_,k)=>`<rect x="0" y="${k*11}" width="25" height="10" rx="3" fill="#247883"/>`).join('')}</g>`).join('')+Array.from({length:ones},(_,k)=>`<circle cx="${174+(k%5)*23}" cy="${50+Math.floor(k/5)*28}" r="10" fill="#c65a2b"/>`).join(''))+`<strong>${tens} tens + ${ones} units = ${tens*10+ones}</strong>`
 }else if(kind==='bar'){
  const [a,b]=[[12,29],[12,5],[12,17],[24,19]][i];
  model.innerHTML=`<strong>${a+b}</strong><div class="part-bar"><span style="flex:${a}">${a}</span><span style="flex:${b}">${b}</span></div>`
 }else if(kind==='solids'){
  const shape=['M90 96L120 23L147 96ZM120 23L207 38L234 111L147 96L120 23M90 96L177 111L234 111M177 111L207 38','M77 84L150 17L220 84L154 121ZM150 17L154 121M77 84L148 65L220 84','M99 30V107C99 128 201 128 201 107V30Z'][i];
  model.innerHTML=svg(unit.examples[i][0],`<path d="${shape}" stroke="#235883" stroke-width="3" fill="#b7dcf9" fill-opacity=".6"/>${i===2?'<ellipse cx="150" cy="30" rx="51" ry="16" fill="#8bd1c6" stroke="#235883" stroke-width="3"/>':''}`)
 }else if(kind==='rain'){
  sliders([['Cup A',0,10,7],['Cup B',0,10,3]],(a,b)=>svg('A '+a+' marks, B '+b+' marks',[a,b].map((h,k)=>`<g transform="translate(${55+120*k} 5)"><rect y="${100-9*h}" width="70" height="${9*h}" fill="#86d4fa"/><path d="M0 0V100H70V0" fill="none" stroke="#194469" stroke-width="4"/>${Array.from({length:10},(_,n)=>`<path d="M0 ${91-n*9}h12" stroke="#194469" stroke-width="2"/>`).join('')}<text x="35" y="125">${k?'B':'A'}</text></g>`).join(''))+`<strong>${a===b?'The same amount':(a>b?'A':'B')+' collected more'}</strong>`)
 }else if(kind==='weather'){
  const storm=i>0;
  model.innerHTML=svg(storm?'Rainy, 24 to 29 degrees':'Sun and showers, 28 to 33 degrees',`<rect width="300" height="136" rx="16" fill="${storm?'#d3dce9':'#c7ecfb'}"/>
   <circle cx="62" cy="44" r="26" fill="${storm?'#b2bdd3':'#ffbb3e'}"/><path d="M38 84a20 20 0 0 1 0-40a34 34 0 0 1 66-1a21 21 0 0 1 3 41Z" fill="${storm?'#5a7095':'white'}"/>
   ${Array.from({length:storm?8:3},(_,n)=>`<path d="M${42+n*11} 93l-8 17" stroke="#2877a8" stroke-width="4" stroke-linecap="round"/>`).join('')}
   <text x="213" y="58">${storm?'Tomorrow':'Today'}</text><text x="213" y="88">${storm?'24–29':'28–33'}°C</text>`)
 }else if(kind==='tree'){
  model.innerHTML=svg(unit.examples[i][0]+' sweet gum',`<path d="M40 124H260" stroke="#80b676" stroke-width="5"/><path d="M150 122V44M150 85L104 48M150 95L204 47M150 67L181 32M150 60L125 27" stroke="#885a3d" stroke-width="8" fill="none" stroke-linecap="round"/>
  ${(i===3?[]:[[104,48],[125,27],[150,44],[181,32],[204,47],[139,65],[177,68]]).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${[12,26,20][i]}" fill="${['#71b947','#15805c','#e67c27'][i]}" opacity=".92"/>`).join('')}`)
 }
}
// Objective: Let families say a word aloud, hide it and check the spelling or try the book's budget.
// Expected output: Session-only word cards or an item comparison.
// Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
function reviewExtras(unit,zh){
 const extra=$('#extras');
 const bank=reviewVocabulary[unit.id];
 if(bank){
  const words=bank.split('|');
  let pos=0,hidden=false;
  extra.innerHTML=`<details class="wordcase"><summary>${zh?'生詞溫習':'Word bank'} · ${words.length}</summary>
   <p>${zh?'先讀一讀，再遮起來默寫。':'Say it, hide it, then spell it on paper.'}</p>
   <div class="wordcard"><button aria-label="${zh?'上一個':'Previous word'}">${icon('back',20)}</button>
    <strong aria-live="polite" id="vword"></strong>
    <button aria-label="${zh?'下一個':'Next word'}">${icon('next',20)}</button></div>
    <div class="word-tools"><span id="vpos"></span><button id="vhide"></button></div>
    <small>${zh?'試用這個詞說一句話。':'★ marks a starred extra in the word bank.'}</small>
   </details>`;
  // Objective: Move to another word, retaining its star in the revealed state.
  // Expected output: Current word or a concealed prompt, and its place in the deck.
  // Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20270101-REVIEW
  const draw=step=>{
   pos=(pos+step+words.length)%words.length;
   hidden=step===0?!hidden:false;
   $('#vword').textContent=hidden?'• • •':words[pos];
   $('#vpos').textContent=(pos+1)+' / '+words.length;
   $('#vhide').textContent=hidden?(zh?'看答案':'Show word'):(zh?'遮起來':'Hide word')
  };
  extra.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>draw([-1,1,0][i]));
  draw(words.length)
 }
 if(unit.id==='gift'){
  const goods=[['Toy car',45],['Figure',40],['Robot',250]];
  extra.innerHTML=`<div class="shop"><strong>Henry has $50</strong>
   <div>${goods.map(([name,price],k)=>`<button><svg aria-hidden="true" viewBox="0 0 64 42">
    ${['<path d="M6 33V20L16 18L25 6H42L49 18L59 20V33Z" fill="#fa774b"/><path d="M20 18L27 9H39L45 18Z" fill="#fff"/><circle cx="18" cy="34" r="6"/><circle cx="49" cy="34" r="6"/>',
    '<path d="M3 30Q15 29 22 17Q27 11 35 13L40 3H58L61 14H49L46 23H53V27H43L40 38H33L31 29H24L21 38H14L15 30Z" fill="#79cc78"/><circle cx="48" cy="8" r="1.5"/>',
    '<path d="M32 10V2M13 23H6V13H14M50 23H58V13H50" fill="none"/><rect x="14" y="7" width="36" height="24" rx="5" fill="#9ebfff"/><circle cx="24" cy="18" r="3"/><circle cx="40" cy="18" r="3"/><path d="M23 31V40M41 31V40M27 26H37"/>'][k]}
    </svg>${name}<br>$${price}</button>`).join('')}</div><output>Pick a toy to check the price.</output></div>`;
  extra.querySelectorAll('button').forEach((b,k)=>b.onclick=()=>{
   const [name,price]=goods[k],diff=50-price;
   extra.querySelector('output').textContent=name+' · '+(diff<0?'$'+(-diff)+' over budget':'$50 − $'+price+' = $'+diff+' left')
  })
 }
}

// Objective: Make the same amount with different sets of Hong Kong coins.
// Expected output: A changeable purse with a total in cents, a value comparison and a one-step undo.
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-THINK
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-DRAG
function coinLesson(model,i){
 const target=[1000,100,940][i];
 const purse=[[500,500],[20,20,20,20,20],[500,200,200,20,20]][i].slice();
 const values=[500,200,100,50,20,10];
 // Objective: Format mixed coin amounts for a child reading dollars and cents.
 // Expected output: A dollar value, with cents shown in pairs when needed.
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-THINK
 const price=c=>'$'+(c/100).toFixed(c%100?2:0);
 // Objective: Draw a coin by its whole-cent value.
 // Expected output: A labelled coin whose colour distinguishes dollars and cents.
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-THINK
 const coin=c=>`<span class="loose-coin ${c<100?'bronze':''}">${c<100?c+'¢':price(c)}</span>`;
 model.innerHTML=`<div class="coin-shop"><strong>Can you make ${price(target)}?</strong>
  <div class="purse"></div><div class="purse-total" role="status"></div>
  <div class="coin-tools"><button>Undo</button><button>Clear</button><button>Swap a coin</button></div>
  <small>Drag coins into the purse or back to the tray.</small>
  <div class="coin-tray">${values.map(v=>`<button aria-label="Add ${v<100?v+' cents':price(v)}">${coin(v)}</button>`).join('')}</div></div>`;
 const [undo,clear,swap]=model.querySelectorAll('.coin-tools button');
 const tray=model.querySelectorAll('.coin-tray button'),history=[];
 const trades={500:[200,200,100],200:[100,100],100:[50,50],50:[20,20,10],20:[10,10]};
 // Objective: Keep the comparison and available exchanges tied to the current purse.
 // Expected output: Amount still needed, amount over or confirmation of equal value.
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-THINK
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-DRAG
 const show=action=>{
  const total=purse.reduce((sum,v)=>sum+v,0),difference=target-total;
  const note=difference===0?'Exact amount!':price(Math.abs(difference))+(difference>0?' more needed':' too much');
  model.querySelector('.purse').innerHTML=purse.map((v,k)=>`<button aria-label="Remove ${price(v)}" data-remove="${k}">${coin(v)}</button>`).join('')||'<small>Drop coins here</small>';
  model.querySelector('.purse-total').textContent=`${purse.length} ${purse.length===1?'coin':'coins'} · ${price(total)} · ${note} ${action}`;
  undo.disabled=!history.length;clear.disabled=!purse.length;
  swap.disabled=!purse.some(v=>trades[v]&&purse.length+trades[v].length-1<=20);
  tray.forEach(btn=>btn.disabled=purse.length>=20)
 };
 undo.onclick=()=>{purse.splice(0,purse.length,...history.pop());show('')};
 clear.onclick=()=>{history.push(purse.splice(0));show('')};
 swap.onclick=()=>{
  const at=purse.findIndex(v=>trades[v]&&purse.length+trades[v].length-1<=20),v=purse[at];
  history.push(purse.slice());purse.splice(at,1,...trades[v]);
  show(price(v)+' = '+trades[v].map(price).join(' + ')+'. Same value!')
 };
 tray.forEach((btn,n)=>btn.onclick=()=>{
  history.push(purse.slice());purse.push(values[n]);show(purse.length===20?'Purse full. Undo or clear to try again.':'')
 });
 const shop=model.querySelector('.coin-shop');
 shop.querySelector('.purse').onclick=e=>{
  const tile=e.target.closest('[data-remove]');
  if(!tile)return;
  history.push(purse.slice());purse.splice(+tile.dataset.remove,1);show('')
 };
 lessonDrag(shop,'.coin-tray button,.purse button',{
  target:(hit,tile)=>hit.closest(tile.hasAttribute('data-remove')?'.coin-tray':'.purse'),
  drop:tile=>tile.click()
 });
 show('')
}
