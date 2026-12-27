'use strict';
// Keep signed minutes until display so the two sides of midnight stay distinct.
// Objective: Wrap signed minutes at midnight.
// Expected output: Minutes in the range 0 to 1439.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
const inDay = m=>((m%1440)+1440)%1440;
// Objective: Format either side of a day boundary.
// Expected output: A local 12-hour clock reading.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
const readTime = m=>time(inDay(m));
// School-day times in minutes from midnight. Only the supplied intervals span other times.
const eventTimes=[
 [0,'Midnight'],[455,'Wake up'],[510,'Go to school'],[720,'Noon'],
 [900,'Leave school'],[960,'Tutorial'],[1020,'Tutorial ends'],[1080,'Shower'],
 [1140,'Dinner'],[1200,'Homework'],[1260,'Homework ends'],[1320,'Bedtime']
];
// Objective: Describe the school day without inventing lengths for single events.
// Expected output: An exact event, the current activity, or a general time of day.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ROUTINE
function schoolActivity(minute){
 const m=inDay(minute);
 const event=eventTimes.find(([start])=>start===m);
 if(event)return event;
 if(m<455||m>=1320)return [1320,'Sleeping'];
 if(m>=510&&m<900)return [510,'At school'];
 if(m>=960&&m<1020)return [960,'Tutorial'];
 if(m>=1200&&m<1260)return [1200,'Homework'];
 return [null,m<720?'Morning':m<1080?'Afternoon':'Evening']
}
// The long ruler spans 36 hours. Position everything by signed minutes from today's midnight.
const schoolStart=-4*60,schoolEnd=1440+8*60;
// Objective: Locate a minute on the fixed school-day ruler.
// Expected output: Percentage from the left edge, or null outside the visible interval.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-DAYLINE
function schoolPosition(minute){
 if(minute<schoolStart||minute>schoolEnd)return null;
 return (minute-schoolStart)*100/(schoolEnd-schoolStart)
}
// Objective: Relate activities to the same positions as the hour labels.
// Expected output: Duration bands for known intervals and single points for other events.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-DAYLINE
function activityBands(){
 const [,wake,school,,leave,tutorial,finish,shower,dinner,work,done,bed]=eventTimes.map(e=>e[0]);
 const periods=[
  [work-1440,done-1440,'study','Homework'],[bed-1440,wake,'sleep','Sleep'],
  [school,leave,'class','School'],[tutorial,finish,'lesson','Tutorial'],
  [shower,shower,'bath','Shower'],[dinner,dinner,'meal','Dinner'],
  [work,done,'study','Homework'],[bed,1440+wake,'sleep','Sleep']
 ];
 return periods.map(([start,end,kind,name])=>{
  const label=`${name} · ${readTime(start)}${start===end?'':' – '+readTime(end)}`;
  const width=schoolPosition(end)-schoolPosition(start);
  return `<i class="day-${kind}${width?'':' point'}" style="left:${schoolPosition(start)}%;width:${width}%" title="${label}">${width>10?name:''}</i>`
 }).join('')
}
// Objective: Pair the two hour formats above the child's routine.
// Expected output: A full-width selectable ruler with grey shoulders and a minute-accurate thumb.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-DAYLINE
function schoolTimeline(){
 const labels=Array.from({length:37},(_,i)=>{
  const minute=schoolStart+i*60,h=inDay(minute)/60;
  const name=clockDay(Math.floor(minute/1440))+' '+clock24(minute)+', '+readTime(minute);
  return `<button type="button" data-hour-at="${minute}" aria-label="${name}"
   class="hour-mark ${i%2?'odd':i%4?'even':'main-tick'}${minute<0||minute>=1440?' muted':''}" style="left:${schoolPosition(minute)}%">
   <b>${clock24(minute).slice(0,2)}</b><span>${h%12||12}</span></button>`
 }).join('');
 return `<div class="school-line">
  <div class="line-now"><strong id="lineActivity"></strong><span id="lineReading"></span></div>
  <div class="line-axis">
   <div class="line-days"><span>Yesterday</span><strong>Today</strong><span>Tomorrow</span></div>
   <div class="line-key"><b>24-hour</b><span>12-hour</span></div>
   <div class="line-marks">${labels}</div>
   <div class="line-halves"><span>p.m.</span><b>a.m.</b><b>p.m.</b><span>a.m.</span></div>
   <div class="line-track"><div class="line-sky"></div>
    <input id="schoolLine" type="range" min="${schoolStart}" max="${schoolEnd}" step="1" aria-label="School day from yesterday at 8 p.m. to tomorrow at 8 a.m.">
   </div>
   <div class="line-life" aria-hidden="true"><b>My day</b>${activityBands()}</div>
   <i class="line-pointer"></i>
  </div>
 </div>`
}
// Objective: Reflect the shared time without wrapping distant days back onto today.
// Expected output: Updated local reading, selection and marker, hidden when outside the scale.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-DAYLINE
function updateTimeline(minute,dayName,activity){
 const line=$('#schoolLine'),pos=schoolPosition(minute);
 const label=clock24(minute)+' = '+readTime(minute);
 $('#lineActivity').textContent=dayName+' · '+activity;
 $('#lineReading').textContent=label;
 line.value=minute;
 line.setAttribute('aria-valuetext',pos===null?'Outside the timeline, '+dayName+' '+label:dayName+' '+label);
 const axis=line.closest('.line-axis');
 axis.classList.toggle('off-scale',pos===null);
 axis.style.setProperty('--at',(pos??0)+'%');
 const hour=minute-inDay(minute)%60;
 axis.querySelector('[aria-pressed=true]')?.removeAttribute('aria-pressed');
 if(pos!==null)axis.querySelector('[data-hour-at="'+hour+'"]')?.setAttribute('aria-pressed','true')
}
// Objective: Compare 24-hour and 12-hour times at each step of the daily routine.
// Expected output: One button per event, including the ends of tutorial and homework.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ROUTINE
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-DAYLINE
function routinePanel(){
 return `<section class="routine" id="routine" aria-labelledby="routineTitle">
 <div class="routineTop"><h2 id="routineTitle" tabindex="-1">My school day</h2>
 ${link('How long did I sleep?','teach/duration/index.html?sleep=1','text')}</div>
 ${schoolTimeline()}
 <div class="dayevents">${eventTimes.map(([m,t])=>act(
  `<b>${t}</b><span>${clock24(m)}</span><small>${time(m)}</small>`,
  'jumpTime','routineEvent','data-event="'+m+'"')).join('')}</div></section>`
}
// Objective: Switch between the three teaching clocks.
// Expected output: Links with the current page marked.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-PAST
function teachingTabs(which){
 return `<nav class="tooltabs">${[['clock','My day'],['duration','Time jumps'],['words','Past &amp; to']].map(([id,t])=>`<a href="teach/${id}/index.html" ${which===id?'aria-current="page"':''}>${t}</a>`).join('')}</nav>`
}
// Objective: Draw a clock with the movable hand in front and a colour-matched scale.
// Expected output: Linked teaching faces or the small, unlabelled outer rim for Time jumps.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-LINKED
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ROUTINE
function dial(minutes,small=false,hand='minute'){
 const hours=hand==='hour',blue='#2366ac',orange='#cf4d25';
 let ticks='',numbers='';
 for(let i=0;i<60;i++){
  const a=i*Math.PI/30;
  ticks+=`<path transform="rotate(${i*6})" d="M0 -90v${i%5?4:7}" stroke="${i%5?'#a7bdc6':'#153950'}" stroke-width="${i%5?1.1:2}"/>`;
  if(i%5)continue;
  const hour=i/5||12;
  numbers+=`<text ${hours?'data-number="'+hour+'"':''} x="${69*Math.sin(a)}" y="${-69*Math.cos(a)+5}">${hour}</text>`;
  if(!small){
   const label=hours?(i?hour+12:'00 / 24'):(i?String(i).padStart(2,'0'):'00 / 60');
   numbers+=`<text class="outer" data-number="${hours&&i?hour+12:i}" x="${109*Math.sin(a)}" y="${-109*Math.cos(a)+5}">${label}</text>`
  }
 }
 const hourArm=`<g transform="rotate(${minutes/2})" data-arm="hour"><path d="M0 6V-47" stroke="${small?'#283e5c':blue}" stroke-width="9" stroke-linecap="round"/></g>`;
 const minuteArm=`<g transform="rotate(${minutes*6})" data-arm="minute"><path d="M0 11V-77" stroke="${small?'#e85e3d':orange}" stroke-width="6" stroke-linecap="round"/></g>`;
 return `<svg viewBox="${small?'-100 -100 200 200':'-124 -124 248 248'}" class="dial" role="img" aria-label="${readTime(minutes)}">
 ${small?'':'<circle r="122" fill="var(--tint)"/>'}
 <circle r="94" fill="#fffefa" stroke="${small?'#197971':'var(--hand)'}" stroke-width="4"/>${ticks+numbers}
 ${hours?minuteArm+hourArm:hourArm+minuteArm}
 <circle r="6" fill="#254054"/><circle r="2.5" fill="white"/></svg>`
}
// Objective: Show the same instant in the 24-hour system, including before the starting day.
// Expected output: A zero-padded time from 00:00 through 23:59.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CLOCK
function clock24(minute){
 const m=inDay(minute);
 return [Math.floor(m/60),m%60].map(n=>String(n).padStart(2,'0')).join(':')
}
// Objective: Distinguish the days either side of midnight without tying the lesson to a date.
// Expected output: A child-readable name for any signed day index.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CLOCK
function clockDay(index){
 return ['Yesterday','Today','Tomorrow'][index+1]||Math.abs(index)+' days '+(index>0?'later':'earlier')
}
// Objective: Keep each endpoint on its original scale during a drag.
// Expected output: The signed start of that interval, also valid before today.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CLOCK
function clockOrigin(minute,span,keepEnd){
 return Math.floor((minute-(keepEnd?1:0))/span)*span
}
// Objective: Keep the hour and minute controls independent while sharing one instant.
// Expected output: The new signed minute after an hour or minute selection on the given scale.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-LINKED
function clockSelection(hand,value,start,minute){
 return hand==='hour'?start+value*60+inDay(minute)%60:start+value
}
// Objective: Show today between its neighbours and allow travel beyond the three visible days.
// Expected output: First day in the strip, keeping yesterday, today and tomorrow until we leave them.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-LINKED
function firstClockDay(day){
 return day< -1?day:day>1?day-2:-1
}
// Objective: Make adjacent days, both halves of each day and the full hour visible together.
// Expected output: Two labelled, keyboard-accessible time bars and separate step controls.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CLOCK
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Rewritten | NK-20261226-LINKED
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ROUTINE
function clockRulers(){
 return ['hour','minute'].map(hand=>{
  const hours=hand==='hour',length=hours?72:60;
  const ticks=Array.from({length:length+1},(_,n)=>{
   const major=n%(hours?12:5)===0;
   let label=String(n).padStart(2,'0');
   if(hours)label=n===0?'00':n===72?'24':n%24?'12':'24 / 00';
   return `<span style="left:${100*n/length}%" class="tick${major?' major':''}">${major?label:''}</span>`
  }).join('');
  const days=hours?`<div class="daynav">${[0,1,2].map(i=>act('','stepDay','','data-day="'+i+'"')).join('')}</div>`:'';
  const events=hours?[0,1,2].map(day=>eventTimes.filter(([m])=>m>0&&m!==720)
   .map(([m])=>`<i style="left:${100*(day+m/1440)/3}%"></i>`).join('')).join(''):'';
  const jumps=hours?[-60,60]:[-5,-1,1,5];
  return `<section class="timebar ${hand}">
   <div class="barhead"><div><b>${hours?'Hours':'Minutes'}</b>
   <small>${hours?'12 h + 12 h = 24 h':'60 min = 1 hour'}</small></div>
   ${jumps.map(v=>act((v>0?'+':'−')+(hours?'1 h':Math.abs(v)),'shift','plain','data-shift="'+v+'" aria-label="'+(v>0?'Add ':'Subtract ')+Math.abs(hours?1:v)+(hours?' hour':Math.abs(v)===1?' minute':' minutes')+'"')).join('')}</div>
   ${days}
   <div class="scale">
    <div class="stripe" aria-hidden="true">${ticks+events}</div>
    <input id="${hours?'dayline':'minuteline'}" type="range" min="0" max="${length}" step="1" aria-label="${hours?'Hour across three days':'Minutes past the hour'}">
   </div>
  </section>`
 }).join('')
}
// Objective: Let each dial move its own hand, even if the hands overlap at midnight.
// Expected output: Continuous forward or backward turns in one-hour or one-minute steps.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-LINKED
function turnClock(face,hours,move){
 let drag;
 // Objective: Measure rotation around the dial centre.
 // Expected output: A fraction of a turn or null near the pivot.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Moved | NK-20261226-LINKED
 const angle=e=>{
  const r=face.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  return Math.hypot(x,y)<r.width*.055?null:Math.atan2(x,-y)/(2*Math.PI)
 };
 face.onpointerdown=e=>{
  if(drag||!e.isPrimary||e.button!==0)return;
  drag={id:e.pointerId,last:angle(e),sum:0,steps:0};
  face.setPointerCapture(e.pointerId)
 };
 face.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const a=angle(e);
  if(a!==null&&drag.last!==null){
   drag.sum+=((a-drag.last+1.5)%1)-.5;
   const steps=Math.round(drag.sum*(hours?12:60));
   if(steps!==drag.steps)move((steps-drag.steps)*(hours?60:1));
   drag.steps=steps
  }
  drag.last=a
 };
 face.onlostpointercapture=face.onpointercancel=face.onpointerup=e=>{if(drag?.id===e.pointerId)drag=null}
}
// Objective: Demonstrate a shared time on two clocks and across both sides of midnight.
// Expected output: Synchronized hands, hours, minutes, day labels and equivalent midnight readings.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CLOCK
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Rewritten | NK-20261226-LINKED
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ROUTINE
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-DAYLINE
function teachingClock(){
 let minute=455,first,hourStart;
 app.innerHTML=nav('Teach time')+`<section class="sheet teaching clockroom">${teachingTabs('clock')}
 <div class="clockpair">
  <div class="now" role="status" aria-atomic="true">
   <h1><button id="daypart" aria-controls="routine" data-act="routine">
    <span id="whichDay"></span>${icon('next',15)}
    <strong id="activity"></strong>
   </button></h1>
   <div class="readings">
    <div><small>24-hour</small><b id="watch24"></b></div>
    <div><small>12-hour</small><b id="watch"></b></div>
   </div>
  </div>
  ${['hour','minute'].map((hand,i)=>`<div class="face ${hand}" id="${hand}Clock">
   <b>${i?'Minute hand':'Hour hand'}</b>
   ${dial(minute,false,hand)}
   <small>${i?'1 turn = 60 minutes':'1 turn = 12 hours'}</small>
  </div>`).join('')}
 </div>
 <div class="daystrip">
  ${clockRulers()}
  <section id="bridge">
   <div class="crossing">
    ${act('23:59','edge','plain','data-edge="-1"')}
    <b>Midnight</b>
    ${act('00:00','edge','plain','data-edge="0"')}
   </div>
   <div class="equation"><span><small id="beforeDay"></small>24:00</span>
    <b>=</b><span><small id="afterDay"></small>00:00</span><b>=</b><span>12:00 a.m.</span></div>
  </section>
 </div>
 ${routinePanel()}</section>`;
 const room=$('.clockroom'),hourBar=$('#dayline'),minuteBar=$('#minuteline');
 const faces=room.querySelectorAll('.dial');
 let midnight;
 // Objective: Show the selected instant in both formats and keep the midnight example on the crossing.
 // Expected output: Both hands and scales agree, with the active slider anchored until released.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CLOCK
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-LINKED
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ROUTINE
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-DAYLINE
 const show=(activeBar=null)=>{
  const m=inDay(minute),d=Math.floor(minute/1440),dayName=clockDay(d);
  if(activeBar!==hourBar)first=firstClockDay(d);
  hourStart=clockOrigin(minute,60,activeBar===minuteBar&&minute===hourStart+60);
  midnight=(d+(m<60?0:1))*1440;
  $('#watch').textContent=time(m);
  $('#watch24').textContent=clock24(m);
  const [activeTime,activity]=schoolActivity(m);
  updateTimeline(minute,dayName,activity);
  $('#whichDay').textContent=dayName;
  $('#activity').textContent=activity;
  faces.forEach((face,i)=>{
   const number=i?m%60:Math.floor(m/60);
   face.querySelector('.reading')?.classList.remove('reading');
   face.querySelector('[data-number="'+number+'"]')?.classList.add('reading');
   face.setAttribute('aria-label',(i?'Minute':'Hour')+' hand, '+dayName+' '+time(m));
   face.querySelector('[data-arm=hour]').setAttribute('transform','rotate('+m/2+')');
   face.querySelector('[data-arm=minute]').setAttribute('transform','rotate('+m*6+')')
  });
  room.querySelectorAll('[data-day]').forEach((b,i)=>{
   b.textContent=clockDay(first+i);
   b.setAttribute('aria-pressed',d===first+i)
  });
  hourBar.value=Math.floor(minute/60)-first*24;
  minuteBar.value=minute-hourStart;
  for(const bar of [hourBar,minuteBar])bar.setAttribute('aria-valuetext',dayName+' '+clock24(m)+', '+time(m));
  $('#beforeDay').textContent=clockDay(midnight/1440-1);
  $('#afterDay').textContent=clockDay(midnight/1440);
  $('#bridge').classList.toggle('arrived',m===0);
  room.querySelectorAll('[data-edge]').forEach(b=>{
   const t=midnight+Number(b.dataset.edge);
   b.setAttribute('aria-label','Go to '+clockDay(Math.floor(t/1440))+' '+clock24(t));
   b.setAttribute('aria-pressed',minute===t)
  });
  room.querySelectorAll('[data-event]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.event===activeTime))
 };
 // Objective: Move either hand across hours and days without discarding the signed date.
 // Expected output: The new minute reflected on both clocks.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-LINKED
 const move=delta=>{minute+=delta;show()};
 faces.forEach((face,i)=>turnClock(face,i===0,move));
 $('#schoolLine').oninput=e=>{minute=Number(e.target.value);show()};
 hourBar.oninput=()=>{
  minute=clockSelection('hour',+hourBar.value,first*1440,minute);
  show(hourBar)
 };
 minuteBar.oninput=()=>{
  minute=clockSelection('minute',+minuteBar.value,hourStart,minute);
  show(minuteBar)
 };
 // A tap on the track in mobile WebKit can send input without change.
 // Keep 60 under the finger during a drag, then show 00 in the new hour.
 for(const bar of [hourBar,minuteBar]){
  bar.onchange=bar.onlostpointercapture=bar.onpointerup=bar.onpointercancel=()=>show()
 }
 room.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='daypart'){
   $('#routineTitle').focus({preventScroll:true});
   return $('#routine').scrollIntoView({block:'start'})
  }
  if(b.dataset.shift)return move(Number(b.dataset.shift));
  if(b.dataset.hourAt!==undefined)minute=Number(b.dataset.hourAt);
  if(b.dataset.event)minute=minute-inDay(minute)+Number(b.dataset.event);
  if(b.dataset.day)minute=(first+Number(b.dataset.day))*1440+inDay(minute);
  if(b.dataset.edge)minute=midnight+Number(b.dataset.edge);
  show();
  const pair=room.querySelector('.clockpair');
  if(b.dataset.event&&pair.getBoundingClientRect().top<0){
   $('#daypart').focus({preventScroll:true});
   pair.scrollIntoView({block:'start'})
  }
 };
 show()
}
// Objective: Split an interval at the first and last whole hours in its direction.
// Expected output: Up to three non-empty jumps, or one point for zero time.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Rewritten | NK-20261227-JUMPS
function timeJumps(from,to){
 const low=Math.min(from,to),high=Math.max(from,to);
 const points=[...new Set([low,Math.ceil(low/60)*60,Math.floor(high/60)*60,high]
  .filter(m=>m>=low&&m<=high))];
 return from>to?points.reverse():points
}
// Objective: Show the clock's twelve-hour reading as editable controls.
// Expected output: A labelled hour, minute and period selector.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-JUMPS
function clockInputs(id,name,m){
 const h=Math.floor(m/60);
 // Objective: Build the hour and minute choices.
 // Expected output: Select options with one selected value.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 // Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-JUMPS
 const options=(count,start,selected)=>Array.from({length:count},(_,i)=>`<option value="${i+start}" ${i+start===selected?'selected':''}>${start?i+start:String(i).padStart(2,'0')}</option>`).join('');
 return `<div id="${id}" class="jump-pickers">
 <select aria-label="${name} hour">${options(12,1,h%12||12)}</select>:
 <select aria-label="${name} minute">${options(60,0,m%60)}</select>
 <select aria-label="${name} am or pm"><option value="0">a.m.</option><option value="720" ${m>=720?'selected':''}>p.m.</option></select></div>`
}
// Objective: Resolve the two instants and keep midnight crossings in the arithmetic.
// Expected output: Signed start and finish, duration and separate hour and minute terms.
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Created | NK-20261227-JUMPS
function jumpExample(mode,start,end,span){
 if(mode==='end')end=start+span;
 else if(mode==='start')start=end-span;
 else{
  if(end<start||end===start&&span===1440)end+=1440;
  span=end-start
 }
 const plus=mode==='end';
 const a=plus?start:end+(start<0?1440:0),b=mode==='length'?start:span;
 const ah=Math.floor(a/60),bh=Math.floor(b/60),am=a%60,bm=b%60;
 const change=plus?Number(am+bm>=60):Number(am<bm);
 const hours=plus?ah+bh+change:ah-bh-change;
 const mins=plus?am+bm-60*change:am-bm+60*change;
 return {start,end,span,ah,bh,am,bm,change,hours,mins}
}
// Objective: Name a midnight crossing in relation to the known time.
// Expected output: A day label for either clock.
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Created | NK-20261227-JUMPS
function jumpDay(m){
 return m<0?'Yesterday':m>=1440?'Tomorrow':'Today'
}
// Objective: Group the exact jumps drawn on the timeline by unit.
// Expected output: Whole hours, minute pieces and any hour that can be made from the pieces.
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Created | NK-20261227-CARRY
function jumpGroups(amounts){
 const pieces=amounts.filter(n=>n%60!==0);
 const minutes=pieces.reduce((sum,n)=>sum+n,0);
 const whole=amounts.reduce((sum,n)=>sum+(n%60===0?n/60:0),0);
 return {pieces,minutes,whole,extra:Math.floor(minutes/60),left:minutes%60}
}
// Objective: Express a duration in whole hours followed by any minutes.
// Expected output: An equation term for each non-empty part.
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Created | NK-20261227-HOURFIRST
function jumpTerms(span){
 const hours=Math.floor(span/60),minutes=span%60;
 return [hours?hours+(hours===1?' hour':' hours'):'',minutes||!hours?minutes+' min':''].filter(Boolean)
}
// Objective: Jump by whole hours without changing the minute reading, then use the remaining minutes.
// Expected output: Signed clock times in the order of travel, including midnight crossings.
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Created | NK-20261227-HOURFIRST
function hoursFirst(start,end,back){
 const from=back?end:start,to=back?start:end;
 const middle=from+Math.trunc((to-from)/60)*60;
 return [...new Set([from,middle,to])]
}
// Objective: Pair the clocks with the hours-first method in the direction of travel.
// Expected output: Clock labels separated by arrows with durations, keeping both days explicit across midnight.
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Created | NK-20261227-HOURFIRST
function hourRoute(start,end,back){
 const stops=hoursFirst(start,end,back);
 if(stops.length<2)return '';
 const overnight=Math.floor(start/1440)!==Math.floor(end/1440);
 const items=stops.map((at,i)=>{
  const n=i?Math.abs(at-stops[i-1]):0;
  const arrow=n?`<span class="route-step ${n%60?'piece':'whole'}">
    <b>${back?'−':'+'}${jumpTerms(n)[0]}</b><i aria-hidden="true"></i></span>`:'';
  return arrow+`<span class="route-time">${clock24(at)}${overnight?`<small>${jumpDay(at)}</small>`:''}</span>`
 });
 const share=100*Math.abs(stops[1]-stops[0])/(end-start);
 return `<div style="--share:${share}%" class="hour-route${back?' going-back':''}">${items.join('')}</div>`
}
// Objective: Compare minute jumps against one hour, then show the whole trip in equal hour units.
// Expected output: Two aligned strips for regrouping and a proportional duration strip.
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Created | NK-20261227-CARRY
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-HOURFIRST
function minutePicture(amounts,mode,start){
 const {pieces,minutes,whole,extra,left}=jumpGroups(amounts);
 const total=whole*60+minutes;
 if(!total)return '';
 const back=mode==='start';
 const regroup=mode==='length'&&minutes>0;
 const scale=Math.max(60,minutes);
 const need=60-(pieces[0]||0);
 const tip=extra?`Take ${need} min from the ${pieces[1]} min to make 60.${left?' '+left+' min are left.':''}`:
  `${60-minutes} more min would fill an hour.`;
 // Objective: Keep short pieces to scale without squeezing text into them.
 // Expected output: A bar segment with a label only when there is room.
 // Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Created | NK-20261227-CARRY
 const part=(n,size,color,label)=>n?`<span class="${color}" style="width:${100*n/size}%"><b>${label}</b></span>`:'';
 const minuteBars=regroup?`<div class="minute-demo">
  <h2>${pieces.join(' min + ')} min${pieces.length>1?' = '+minutes+' min':''}</h2>
  <div class="minute-pair" style="--cut:${6000/scale}%">
   <div class="time-strip" aria-hidden="true">${pieces.map((n,i)=>part(n,scale,i?'second-bit':'first-bit',n+' min')).join('')}${extra?`<i class="fill-gap" style="width:${100*need/scale}%"></i>`:''}</div>
   <div class="time-strip" aria-hidden="true">${extra?part(60,scale,'new-hour','60 min = 1 h'):''}${part(left,scale,'minute-result',left+' min')}</div>
  </div>
  <small>${tip}</small>
 </div>`:'';
 const fullScale=total;
 const hours=Array.from({length:whole+extra},(_,i)=>part(60,fullScale,regroup&&i===whole?'new-hour':'old-hour','1 h')).join('');
 return `<section class="time-picture" aria-label="Minutes and hours">${minuteBars}
  <div class="total-demo">
   <h2>${total>=60?'Hours first':'Minutes only'}</h2>
   ${hourRoute(start,start+total,back)}
   <div class="time-strip${back?' going-back':''}" aria-hidden="true">${hours}${part(left,fullScale,'minute-result',left+' min')}</div>
   <small>All ${total} min${total>=60?' = '+elapsedText(total):''}${regroup&&extra?' · Stripes show the extra hour.':''}</small>
  </div></section>`
}
// Objective: Count on from the starting clock and regroup a full 60 minutes.
// Expected output: Colour-matched steps that explain the carried hour and the final duration.
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Created | NK-20261227-CARRY
function elapsedWorking(amounts){
 const {pieces,minutes,whole,extra,left}=jumpGroups(amounts);
 const add=pieces.length===2?`${pieces.join(' + ')} = ${minutes} min`:`${minutes} min`;
 const split=extra?`<b>${minutes} − 60 = ${left} min</b>
   <small><span class="carry-hour">60 min = 1 h</span><br>${left} min left</small>`:
   `<small>${minutes?'Less than 60 min. Keep all '+minutes+' min.':'No extra minutes.'}</small>`;
 const hours=extra?`${whole} h + <span class="carry-hour">1 h</span> = ${whole+1} h`:`${whole} h`;
 return `<div class="jump-work count-on">
  <div class="piece"><h2>1. Minutes</h2><b>${add}</b>${split}</div>
  <div class="whole"><h2>2. Hours</h2>${extra?'<small>Add the extra hour.</small>':''}
   <b>${hours}</b><strong class="jump-total">${elapsedText((whole+extra)*60+left)}</strong></div>
 </div>`
}
// Objective: Show whole-hour cuts without hiding minute fragments or reversing the clocks.
// Expected output: A labelled number line with direction arrows and a duration sum.
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Created | NK-20261227-JUMPS
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-CARRY
function jumpLine(points,amounts,mode){
 const end=points.at(-1),start=points[0],back=mode==='start';
 if(!amounts.length)return '<p class="no-jumps">The clocks show the same time. No time has passed.</p>';
 const sign=back?'−':'+';
 const parts=amounts.map((n,i)=>{
  const h=n%60===0,at=points[i];
  const cut=at%1440===0?'Midnight':inDay(at)===720?'Noon':'';
  return `<div class="jump-part ${h?'whole':'piece'}" style="flex-grow:${n}">
   <span class="jump-mark"><b>${clock24(at)}</b><small>${cut}</small></span>
   <strong>${sign}${elapsedText(n)}</strong>
   <svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30 Q50 -24 100 30" vector-effect="non-scaling-stroke"/></svg>
   <i></i></div>`
 }).join('');
 const last=inDay(end)===0?'Midnight':inDay(end)===720?'Noon':'';
 const terms=amounts.map(n=>`<span class="${n%60?'piece':'whole'}">${mode==='length'?elapsedText(n):n+' min'}</span>`);
 if(back)terms.reverse();
 return `<div class="jump-line ${back?'reverse':''}">${parts}<span class="jump-mark last"><b>${clock24(end)}</b><small>${last}</small></span></div>
  ${amounts.length>1?`<div class="jump-sum">${terms.join(' + ')}${mode==='length'?'':` = <b>${end-start} min</b>`}</div>`:''}`
}
// Objective: Teach grouping and trading in sixties, including the hour used during subtraction.
// Expected output: Two explicit lines of working and any day adjustment.
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Created | NK-20261227-JUMPS
function jumpWorking(mode,example){
 const {am,bm,ah,bh,change,hours,mins}=example,plus=mode==='end';
 const trade=plus?'60 min make 1 extra hour.':'Trade 1 hour for 60 minutes.';
 const minutes=plus?`${am} + ${bm} = ${am+bm} min`:`${am}${change?' + 60':''} − ${bm} = ${mins} min`;
 const carry=plus&&change?`<div>${am+bm} min = 1 h ${mins} min</div>`:'';
 const hourSum=plus?`${ah} + ${bh}${change?' + 1':''}`:`${ah-change} − ${bh}`;
 const borrowed=!plus&&change?`<b class="trade"><s>${ah}</s> − 1 = ${ah-1} h</b>`:'';
 const adjust=ah>=24?`${mode==='start'?'Count back to yesterday.':'Finish is tomorrow.'} ${ah-24} + 24 = ${ah} h.`:
  hours>=24&&mode==='end'?`${hours} − 24 = ${hours-24} h tomorrow.`:'';
 return `<div class="jump-work">
  <div class="piece"><h2>1. Minutes</h2><b>${minutes}</b>${carry}
   <small>${change?trade:'60 minutes make 1 hour.'}</small></div>
  <div class="whole"><h2>2. Hours</h2>${ah>=24&&adjust?`<small>${adjust}</small>`:''}
   ${borrowed}<b>${hourSum} = ${hours} h</b>
   ${change?`<small>${plus?'Add the extra hour.':'Then subtract the hours.'}</small>`:''}
   ${ah<24&&adjust?`<small>${adjust}</small>`:''}</div>
 </div>`
}
// Objective: Teach adding, subtracting and elapsed time on two synchronised clocks.
// Expected output: Always-visible clocks, a split timeline and live working, including overnight examples.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Rewritten | NK-20261227-JUMPS
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-CARRY
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-HOURFIRST
function durationPage(){
 const sleep=params.has('sleep');
 let mode=sleep?'length':'end',start=sleep?1320:645,end=sleep?455:735,span=sleep?575:90;
 const modes={end:'Add time',start:'Take away',length:'Time between'};
 app.innerHTML=nav('Teach time')+`<section class="sheet teaching jump-room">${teachingTabs('duration')}
  <div class="tooltabs jump-modes">${Object.entries(modes).map(([id,label])=>act(label,'solve','','data-mode="'+id+'"')).join('')}</div>
  <div class="jump-clocks">${['from','until'].map((id,i)=>{
   const label=i?'End':'Start';
   return `<section class="jump-face"><h2>${label} <small id="${id}Day"></small></h2>
    <div id="${id}Dial"></div>
    <div class="jump-reading"><span id="${id}12"></span><b id="${id}24"></b></div>
    ${clockInputs(id,label,i?end:start)}
   </section>`
  }).join('')}</div>
  <div class="jump-duration">
   <label>Duration <input id="totalMin" type="number" inputmode="numeric" min="0" max="1440" aria-label="Total minutes"> min</label>
   <span>=</span>
   <label><input id="jumpHours" type="number" inputmode="numeric" min="0" max="24" aria-label="Duration hours"> h</label>
   <label><input id="jumpMinutes" type="number" inputmode="numeric" min="0" max="59" aria-label="Duration minutes"> min</label>
  </div>
  <label id="overnight" hidden><input type="checkbox"> Finish the next day</label>
  <div id="pathwork" aria-live="polite" aria-atomic="true"></div>
  <div class="jump-examples">${act('55 + 35 min','carry','plain')+act('10:45 + 90 min','add90','plain')+act('Take away 90 min','minus90','plain')+act('Sleep example','sleep','plain')+act('Cross the hour','cross','plain')}</div>
 </section>`;
 const room=$('.jump-room');
 // Objective: Refresh the example without replacing the focused controls.
 // Expected output: Updated selectors, clock readings, number line, equation and working.
 // Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Created | NK-20261227-JUMPS
 // Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-CARRY
 // Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-HOURFIRST
 const render=(editing=null)=>{
  const ex=jumpExample(mode,start,end,span);
  span=ex.span;start=inDay(ex.start);end=inDay(ex.end);
  room.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
  for(const [id,t,locked] of [['from',ex.start,mode==='start'],['until',ex.end,mode==='end']]){
   const m=inDay(t),box=$('#'+id);
   $('#'+id+'Day').textContent=jumpDay(t);
   $('#'+id+'Dial').innerHTML=dial(m,true);
   $('#'+id+'12').textContent=readTime(m);
   $('#'+id+'24').textContent=clock24(m);
   box.hidden=locked;
   const [h,n,p]=box.querySelectorAll('select');
   h.value=Math.floor(m/60)%12||12;n.value=m%60;p.value=m<720?0:720
  }
  for(const [id,value] of [['totalMin',span],['jumpHours',Math.floor(span/60)],['jumpMinutes',span%60]]){
   const input=$('#'+id);
   if(input!==editing)input.value=value;
   input.disabled=mode==='length'||(id==='jumpMinutes'&&span===1440)
  }
  $('#overnight').hidden=mode!=='length'||start!==end;
  $('#overnight input').checked=span===1440;
  const first=clock24(start),last=clock24(end);
  const finish=last+(ex.end>=1440?' tomorrow':''),begin=first+(ex.start<0?' yesterday':'');
  const eq=mode==='end'?`${first} + ${jumpTerms(span).join(' + ')} = ${finish}`:
   mode==='start'?`${last} − ${jumpTerms(span).join(' − ')} = ${begin}`:`${finish} − ${first} = ${elapsedText(span)}`;
  const back=mode==='start';
  const points=timeJumps(ex.start,ex.end);
  const amounts=points.slice(1).map((v,i)=>v-points[i]);
  const crossed=Math.floor(ex.end/60)-Math.floor(ex.start/60);
  const note=span===90&&crossed===2?'The hour hand moves past two numbers in 1 h 30 min.':'';
  const night=ex.start<0||ex.end>=1440;
  $('#pathwork').innerHTML=`<h1>${eq}</h1>
   <div class="jump-path"><strong>${back?'← Count back from the end':'Count on from the start →'}</strong>
   ${jumpLine(points,amounts,mode)}
   ${night?'<small class="night-note">Midnight · 24:00 = 00:00 = 12:00 a.m.</small>':''}
   ${note?`<small>${note}</small>`:''}</div>
   ${mode==='length'?elapsedWorking(amounts):jumpWorking(mode,ex)}
   ${minutePicture(amounts,mode,ex.start)}`
 };
 room.onchange=e=>{
  const el=e.target;
  if(el.matches('select')){
   const [h,m,p]=[...el.parentNode.querySelectorAll('select')].map(n=>+n.value);
   const value=h%12*60+m+p;
   if(el.parentNode.id==='from')start=value;else end=value;
  }else if(el.type==='checkbox')span=el.checked?1440:0;
  render()
 };
 room.oninput=e=>{
  const box=e.target;
  if(box.type!=='number'||box.value===''||!box.validity.valid)return;
  span=box.id==='totalMin'?+box.value:Math.min(1440,60*Number($('#jumpHours').value)+Number($('#jumpMinutes').value));
  render(box)
 };
 room.addEventListener('focusout',e=>{
  if(e.target.type==='number'&&(!e.target.value||!e.target.validity.valid))render()
 });
 room.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  switch(b.dataset.act){
   case 'solve':mode=b.dataset.mode;break;
   case 'sleep':mode='length';start=1320;end=455;break;
   case 'cross':mode='length';start=585;end=610;break;
   case 'carry':mode='length';start=785;end=995;break;
   case 'add90':mode='end';start=645;span=90;break;
   case 'minus90':mode='start';end=795;span=90;break;
   default:return
  }
  render()
 };
 render()
}

// Objective: Name the numbers used when saying the time.
// Expected output: Lower-case words from one to thirty.
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Created | NK-20261227-PAST
function clockNumber(n){
 const words=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
 return n===30?'thirty':n>20?'twenty-'+words[n-20]:words[n]
}
// Objective: Choose the hour we name and count the shorter arc to or from twelve.
// Expected output: The spoken phrase, counted minutes, hour and direction.
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Created | NK-20261227-PAST
function clockPhrase(minute){
 const m=inDay(minute),mark=m%60,to=mark>30,count=to?60-mark:mark;
 const hour=(Math.floor(m/60)+Number(to))%12||12;
 const lead=count===15?'a quarter':count===30?'half':clockNumber(count)+(count===1?' minute':' minutes');
 const phrase=count?lead+(to?' to ':' past ')+clockNumber(hour):clockNumber(hour)+' o’clock';
 return {phrase,count,hour,to,mark}
}
// Objective: Teach spoken time from the minute hand and the named hour.
// Expected output: A draggable clock, its reading and a live worked explanation.
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Created | NK-20261227-PAST
function wordClock(){
 let minute=72;
 const examples=[[0,'O’clock'],[12,'12 past'],[15,'Quarter past'],[30,'Half past'],[45,'Quarter to'],[48,'12 to']];
 app.innerHTML=nav('Teach time')+`<section class="sheet teaching word-room">${teachingTabs('words')}
  <div class="say-grid">
   <div class="say-face"><div id="spokenDial">${dial(minute,false,'minute')}</div>
    <small>Turn the long hand or tap a minute.</small>
   </div>
   <div class="say-body">
    <div class="say-card" role="status" aria-atomic="true">
     <b id="say-digital"></b><h1 id="say-phrase"></h1>
     <div id="say-rule"></div><p id="say-help"></p>
    </div>
    <div class="say-steps">${[-60,-1,1,60].map(n=>act((n<0?'−':'+')+(Math.abs(n)===60?'1 hour':'1 min'),'wordStep','plain','data-change="'+n+'"')).join('')}</div>
    <div class="say-picks">${examples.map(([m,name])=>act(name,'wordMark','plain','data-mark="'+m+'"')).join('')}</div>
   </div>
  </div></section>`;
 const room=$('.word-room'),face=$('#spokenDial svg');
 face.querySelectorAll('.outer').forEach(el=>{const n=+el.dataset.number;el.textContent=Math.min(n,60-n)});
 face.querySelector('circle:nth-of-type(2)').insertAdjacentHTML('afterend','<path class="say-sector"/><path class="say-arc"/>');
 // Objective: Update the words and coloured arc together.
 // Expected output: The current hour for past, the next for to, and no arc on the hour.
 // Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Created | NK-20261227-PAST
 const show=()=>{
  const {phrase,count,hour,to,mark}=clockPhrase(minute);
  room.classList.toggle('towards',to);
  $('#say-digital').textContent=time(minute,false);
  $('#say-phrase').textContent='It’s '+phrase+'.';
  $('#say-rule').textContent=!count?'On the hour':to?'To · next hour':'Past · this hour';
  const unit=count===1?'minute':'minutes';
  $('#say-help').textContent=!count?'The long hand points to 12. Read the short hand.':
   (count===15?'A quarter is 15 minutes. ':count===30?'Half an hour is 30 minutes. ':'')+
   (to?`Count from the long hand to 12. ${count} ${unit} until ${clockNumber(hour)}.`:`Count from 12 to the long hand. ${count} ${unit} after ${clockNumber(hour)}.`);
  face.setAttribute('aria-label',phrase);
  face.querySelector('[data-arm=hour]').setAttribute('transform','rotate('+minute/2+')');
  face.querySelector('[data-arm=minute]').setAttribute('transform','rotate('+mark*6+')');
  face.querySelectorAll('text').forEach((el,i)=>el.classList.toggle('say-hit',i%2?count>0&&+el.dataset.number===mark:+el.textContent===hour));
  const angle=mark*Math.PI/30;
  const point=84*Math.sin(angle)+' '+(-84*Math.cos(angle));
  const arc=to?`M${point} A84 84 0 0 1 0 -84`:`M0 -84 A84 84 0 0 1 ${point}`;
  face.querySelector('.say-sector').setAttribute('d',count?arc+' L0 0Z':'');
  face.querySelector('.say-arc').setAttribute('d',count?arc:'');
  room.querySelectorAll('[data-mark]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.mark===mark))
 };
 let tapped=false;
 face.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0)tapped=true});
 turnClock(face,false,n=>{tapped=false;minute=inDay(minute+n);show()});
 face.addEventListener('pointerup',e=>{
  if(!tapped||!e.isPrimary)return;
  tapped=false;
  const r=face.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  if(Math.hypot(x,y)<r.width*.18)return;
  const mark=(Math.round(Math.atan2(x,-y)*30/Math.PI)+60)%60;
  minute=minute-minute%60+mark;show()
 });
 room.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.change)minute=inDay(minute+Number(b.dataset.change));
  if(b.dataset.mark!==undefined)minute=minute-minute%60+Number(b.dataset.mark);
  show()
 };
 show()
}
