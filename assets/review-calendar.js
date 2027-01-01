'use strict';
// Date arithmetic uses whole UTC days so changing time zones cannot add a jump.
const reviewMonths=['January','February','March','April','May','June','July','August','September','October','November','December'];
const reviewDayMs=86400000;

// Objective: Convert calendar components to an integer day.
// Expected output: A day number that also accepts overflow at month boundaries.
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-THINK
function schoolDay(year,month,date){return Date.UTC(year,month-1,date)/reviewDayMs}

// Objective: Read a calendar square without using the browser time zone.
// Expected output: A numbered date with a short label.
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-THINK
function dayParts(day){
 const d=new Date(day*reviewDayMs),month=d.getUTCMonth()+1,date=d.getUTCDate(),year=d.getUTCFullYear();
 return {month,date,year,short:date+' '+reviewMonths[month-1].slice(0,3)}
}

// Objective: Distinguish counting dates from measuring the space between them.
// Expected output: Sorted endpoints, exact counts and child-readable arithmetic.
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-THINK
function countDates(start,end){
 const first=Math.min(start,end),last=Math.max(start,end),jumps=last-first,days=jumps+1;
 const a=dayParts(first),b=dayParts(last);
 const same=a.month===b.month&&a.year===b.year;
 const gap=same?`${b.date} − ${a.date} = ${jumps}`:`${a.short} → ${b.short} · ${jumps}`;
 return {first,last,a,b,jumps,days,gap}
}

// Objective: Show how a walk between two dates differs from a head count of dates.
// Expected output: A labelled strip of numbered stops and arrows with long middles compressed.
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-THINK
function dateTrail(first,last,reverse,nights,step){
 const gap=last-first;
 const from=gap>6&&step!==null?Math.max(0,Math.min(step-3,gap-6)):0;
 const indices=gap>6&&step===null?[0,1,null,gap-1,gap]:
  Array.from({length:Math.min(7,gap+1)},(_,k)=>from+k);
 return indices.map(k=>{
  if(k===null)return `<span class="trail-skip">+${gap-2}<small>jumps</small></span>`;
  const pos=reverse?last-k:first+k,at=k===step;
  const done=step===null||k<=step;
  const jump=k>from&&(gap<=6||step!==null||k!==gap-1);
  return `${jump?'<span class="day-gap'+(done?' hit':'')+'">'+(nights?'☾':'→')+'</span>':''}
   <span class="day-stop ${k===0?'origin':''} ${done?'hit':''} ${at?'here-day':''}">
    <b>${dayParts(pos).date}</b><small>${nights?(k===0?'In':k===gap?'Out':''):done?k+1:'·'}</small>
   </span>`
 }).join('')
}

// Objective: Use the current date selection to ask about the reason for counting or skipping the first square.
// Expected output: Two explanations for one pair of dates, including short and reverse walks.
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-THINK
function calendarDiscussion(first,last,nights,back){
 const {a,b,jumps,days}=countDates(first,last);
 if(!jumps)return nights?
  ['Why are there no nights away?','We leave the day we arrive','Coming home the same day means we never sleep at camp.','We never went to camp','We did go to camp. We just came home before bedtime.']:
  ['We made no jumps. Why is this still one camp day?','We went on the starting date','The first square counts even if we go home that evening.','We slept there','We can spend a day at camp and still sleep at home.'];
 if(nights)return [`Why are there fewer nights than dates from ${a.short} to ${b.short}?`,'We go home on the last date',`You sleep once per jump. After ${jumps} ${jumps===1?'sleep':'sleeps'} you go home.`,'We miss the first night','You sleep at camp on the first night. Where do you sleep after going home?'];
 if(back)return [`Why do we move back only ${jumps} ${jumps===1?'square':'squares'} for ${days} camp days?`,'We start on the last day',`Count ${b.short} before moving back to the other dates.`,'We skip the first day',`We do visit on ${a.short}. Point to it at the end of the walk back.`];
 return [`Camp runs from ${a.short} to ${b.short}. Why add one when we count camp days?`,'We are there on day 1',`${a.short} counts before the first jump. ${jumps} ${jumps===1?'jump':'jumps'} and that first date give ${days} camp days.`,'We stay one more night',`We leave on ${b.short}. Staying that night would take us to ${dayParts(last+1).short}. Count the dates we visit instead.`]
}

// Objective: Explore an event, a stay or an unknown endpoint on a real calendar.
// Expected output: Editable dates, day-by-day stepping, and an explanation tied to the visible example.
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-THINK
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-DRAG
function calendarLesson(model,example,range){
 const [year,m,d,diff]=range||[[2027,6,5,5],[2027,6,5,5],[2027,6,5,5],[2027,3,31,2],[2027,6,5,0],[2028,2,28,2]][example];
 let first=schoolDay(year,m,d),last=first+diff,view=first,edit='first',step=null;
 const reverse=example===2;
 let nights=range?.[4]||false;
 model.innerHTML=`<div class="count-panel"><div class="what-count"><button>Camp days</button><button>Nights away</button></div>
  <div class="day-trail" aria-hidden="true"></div>
  <div class="date-maths" role="status"></div>
  <div class="walk-tools"><button></button><button>Show all</button></div></div>
  <div class="calendar-panel"><div class="date-editor">
   <button data-edge="first">First date<b></b></button><span>→</span>
   <button data-edge="last">Last date<b></b></button></div>
  <p class="date-guide"></p>
  <div class="date-page">
   <div class="month-nav"><button aria-label="Previous month">${icon('back',19)}</button><b></b><button aria-label="Next month">${icon('next',19)}</button></div>
   <div class="day-grid"></div></div></div>`;
 const grid=model.querySelector('.day-grid'),nav=model.querySelector('.month-nav'),result=model.querySelector('.date-maths');
 const edges=model.querySelectorAll('[data-edge]'),modes=model.querySelectorAll('.what-count button');
 const [walk,all]=model.querySelectorAll('.walk-tools button');

 // Objective: Compare what the two questions count on identical dates.
 // Expected output: A formula, verbal explanation and optional single-step reading.
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-THINK
 const explain=()=>{
  const {a,b,jumps,days,gap}=countDates(first,last);
  const jumpText=jumps===1?'jump':'jumps',unit=days===1?'day':'days',nightText=jumps===1?'night':'nights';
  const back=reverse&&!nights;
  const showYear=a.year!==b.year||a.month===2||b.month===2;
  const start=a.short+(showYear?' '+a.year:''),end=b.short+(showYear?' '+b.year:'');
  const question=nights?`Arrive on ${start}, leave on ${end}. How many nights?`:
   reverse?`Camp lasts ${days} ${unit} and ends on ${end}. When does it start?`:
   example===1?`Camp starts on ${start} and lasts ${days} ${unit}. When does it end?`:
   jumps?`Camp runs from ${start} to ${end}. How many days do we go?`:`We go to camp on ${start} only. How many days is that?`;
  model.parentElement.querySelector('.study-example').textContent=question;
  let title=`${gap} ${jumpText}`,sum=`${jumps} + 1 = ${days} ${unit}`;
  let why=`${a.short} is day 1. Each jump adds another date.`;
  if(nights){
   sum=`${jumps} ${nightText} away`;
   why=jumps?`Leave on ${b.short}. You sleep once between each pair of dates.`:'Go home the day you arrive. There is no sleep in between.';
  }else if(!jumps){
   why='No jumps. You still go to camp on that one day!';
  }else if(example===1||reverse){
   title=`${days} − 1 = ${jumps} ${jumpText}`;
   sum=`${back?a.short:b.short} is the ${back?'first':'last'} day`;
   why=`Count ${back?b.short:a.short} as one. Move ${back?'back':'forward'} ${jumps} ${jumpText}.`;
  }else if(a.month!==b.month||a.year!==b.year){
   why=a.month===2&&b.month===3&&a.year===b.year&&dayParts(schoolDay(a.year,2,29)).date===29?
    'This year has 29 February. Count it before you move to 1 March.':'Go on to 1 after the last date of the month. Count your starting date once.';
  }
  if(step!==null){
   const now=dayParts(back?last-step:first+step);
   title=`${now.short} · ${step} ${step===1?'jump':'jumps'}`;
   sum=nights?`${step} ${step===1?'night':'nights'} so far`:`${step+1} ${step?'days':'day'} counted`;
   why=step===0?(nights?'We just arrived. No nights have passed.':'We count this date before making a jump.'):(step===jumps?'We reached the other end. Can you explain the count?':`Move one square ${back?'back':'ahead'} for each jump.`);
  }
  model.querySelector('.day-trail').innerHTML=dateTrail(first,last,back,nights,step);
  result.innerHTML=`<b>${title}</b><strong>${sum}</strong><p>${why}</p>`;
  walk.textContent=step===null?'Count with me':step===jumps?'Start again':back?'Go back a day':'Next date';
  all.hidden=step===null;
  modes.forEach((m,i)=>m.setAttribute('aria-pressed',nights===(i===1)));
 };

 // Objective: Keep the grid and arithmetic in sync while preserving focus during date selection.
 // Expected output: Only real days are selectable and the current count has a visible marker.
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-THINK
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-DRAG
 const draw=()=>{
  const {month,year}=dayParts(view),base=schoolDay(year,month,1);
  const length=schoolDay(year,month+1,1)-base;
  nav.querySelector('b').textContent=reviewMonths[month-1]+' '+year;
  const current=step===null?null:reverse&&!nights?last-step:first+step;
  const focused=grid.contains(document.activeElement)?document.activeElement.dataset.day:null;
  grid.innerHTML=[...'SMTWTFS'].map(w=>`<b>${w}</b>`).join('')+'<i></i>'.repeat(new Date(base*reviewDayMs).getUTCDay())+
   Array.from({length},(_,k)=>{
    const day=base+k,chosen=day>=first&&day<=last;
    const tag=day===first&&day===last?'only day':day===first?'first day':day===last?'last day':'';
    const at=day===current;
    const pending=chosen&&current!==null&&(reverse&&!nights?day<current:day>current);
    return `<button data-day="${day}" class="${tag?'bound':''} ${at?'walking':''} ${pending?'pending':''}" aria-pressed="${chosen}" aria-label="${k+1} ${reviewMonths[month-1]} ${year}${tag?', '+tag:''}${at?', counting here':''}">${k+1}</button>`
   }).join('');
  if(focused)grid.querySelector(`[data-day="${focused}"]`)?.focus({preventScroll:true});
  edges.forEach((btn,i)=>{
   const x=dayParts(i?last:first);
   btn.querySelector('b').textContent=x.short+' '+x.year;
   btn.setAttribute('aria-pressed',edit===btn.dataset.edge)
  });
  model.querySelector('.date-guide').textContent=edit==='first'?'Drag from the first day to the last.':'Tap the last date or drag a new range.';
  explain()
 };
 // Objective: Synchronise the reasoning card only when the teacher changes the example.
 // Expected output: A fresh reasoning prompt without resetting it on every counting step.
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-THINK
 const discuss=()=>model.dispatchEvent(new CustomEvent('calendarquestion',{detail:calendarDiscussion(first,last,nights,reverse)}));
 let changeFirst=false;
 edges.forEach((btn,i)=>btn.onclick=()=>{
  step=null;edit=btn.dataset.edge;changeFirst=i===0;view=i?last:first;draw()
 });
 nav.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
  const {year,month}=dayParts(view);
  view=schoolDay(year,month+(i?1:-1),1);draw()
 });
 grid.onclick=e=>{
  const target=e.target.closest('button[data-day]');
  if(!target)return;
  const day=+target.dataset.day;
  if(edit==='first'){
   first=day;last=changeFirst?Math.max(day,last):day;edit='last';changeFirst=false
  }else{
   const range=countDates(first,day);
   first=range.first;last=range.last;edit='first'
  }
  step=null;draw();discuss()
 };
 let before;
 lessonDrag(grid,'button[data-day]',{
  ghost:false,
  target:el=>el.closest('[data-day]'),
  preview:(tile,hit)=>{
   if(!hit)return;
   before??={first,last,step};
   const range=countDates(+tile.dataset.day,+hit.dataset.day);
   first=range.first;last=range.last;step=null;
   for(const cell of grid.querySelectorAll('[data-day]')){
    const day=+cell.dataset.day;
    cell.classList.remove('walking','pending');
    cell.classList.toggle('bound',day===first||day===last);
    cell.setAttribute('aria-pressed',day>=first&&day<=last)
   }
   edges.forEach((btn,i)=>{
    const x=dayParts(i?last:first);
    btn.querySelector('b').textContent=x.short+' '+x.year
   });
   explain()
  },
  reset:()=>{if(before){({first,last,step}=before);before=null;draw()}},
  drop:()=>{
   before=null;step=null;edit='first';changeFirst=false;
   draw();discuss()
  }
 });
 modes.forEach((btn,i)=>btn.onclick=()=>{nights=i===1;step=null;draw();discuss()});
 walk.onclick=()=>{
  step=step===null||step===last-first?0:step+1;
  view=reverse&&!nights?last-step:first+step;
  draw()
 };
 all.onclick=()=>{step=null;draw()};
 draw();if(!range)discuss()
}
