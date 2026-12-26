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
const eventTimes=[[0,'Midnight'],[455,'Wake up'],[720,'Noon'],[1080,'Dinner'],[1320,'Bedtime']];
// Objective: Switch between the free clock and duration.
// Expected output: Links with the current page marked.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function teachingTabs(which){
 return `<nav class="tooltabs">${[['clock','My day'],['duration','Time jumps']].map(([id,t])=>`<a href="teach/${id}/index.html" ${which===id?'aria-current="page"':''}>${t}</a>`).join('')}</nav>`
}
// Objective: Draw a clock with the movable hand in front and a colour-matched scale.
// Expected output: Linked teaching faces or the small, unlabelled outer rim for Time jumps.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-LINKED
function dial(minutes,small=false,hand='minute'){
 const hours=hand==='hour',blue='#2366ac',orange='#cf4d25';
 let ticks='',numbers='';
 for(let i=0;i<60;i++){
  const a=i*Math.PI/30;
  ticks+=`<path transform="rotate(${i*6})" d="M0 -90v${i%5?4:7}" stroke="${i%5?'#a7bdc6':'#153950'}" stroke-width="${i%5?1.1:2}"/>`;
  if(i%5)continue;
  const hour=i/5||12;
  numbers+=`<text x="${69*Math.sin(a)}" y="${-69*Math.cos(a)+5}">${hour}</text>`;
  if(!small){
   const label=hours?(i?hour+12:'00 / 24'):(i?String(i).padStart(2,'0'):'00 / 60');
   numbers+=`<text class="outer" x="${109*Math.sin(a)}" y="${-109*Math.cos(a)+5}">${label}</text>`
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
   <div class="barhead"><b>${hours?'Hours':'Minutes'}</b>
   <span>${hours?'12 h + 12 h = 24 h':'60 min = 1 hour'}</span>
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
function teachingClock(){
 let minute=455,first=-1,hourStart=420;
 app.innerHTML=nav('Teach time')+`<section class="sheet teaching clockroom">${teachingTabs('clock')}
 <div class="clockpair">
  <div class="now" role="status" aria-atomic="true">
   <strong id="daypart"></strong>
   <h1><span id="watch24"></span> = <span id="watch"></span></h1>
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
 <div class="dayevents">${eventTimes.map(([m,t])=>act(t+'<small>'+clock24(m)+'</small>','jumpTime','event','data-event="'+m+'"')).join('')}</div>
 ${link('How long did I sleep?','teach/duration/index.html?sleep=1','text')}</section>`;
 const room=$('.clockroom'),hourBar=$('#dayline'),minuteBar=$('#minuteline');
 const faces=room.querySelectorAll('.dial');
 let midnight;
 // Objective: Show the selected instant in both formats and keep the midnight example on the crossing.
 // Expected output: Both hands and scales agree, with the active slider anchored until released.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CLOCK
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-LINKED
 const show=(activeBar=null)=>{
  const m=inDay(minute),d=Math.floor(minute/1440),dayName=clockDay(d);
  if(activeBar!==hourBar)first=firstClockDay(d);
  if(activeBar!==minuteBar)hourStart=clockOrigin(minute,60,false);
  midnight=(d+(m===0?0:1))*1440;
  $('#watch').textContent=time(m);
  $('#watch24').textContent=clock24(m);
  $('#daypart').textContent=dayName+' · '+
    (eventTimes.find(([v])=>v===m)?.[1]||(m<360||m>=1200?'Night':m<720?'Morning':m<1080?'Afternoon':'Evening'));
  faces.forEach((face,i)=>{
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
  room.querySelectorAll('[data-event]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.event===m))
 };
 // Objective: Move either hand across hours and days without discarding the signed date.
 // Expected output: The new minute reflected on both clocks.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-LINKED
 const move=delta=>{minute+=delta;show()};
 faces.forEach((face,i)=>turnClock(face,i===0,move));
 hourBar.oninput=()=>{
  minute=clockSelection('hour',+hourBar.value,first*1440,minute);
  show(hourBar)
 };
 minuteBar.oninput=()=>{
  minute=clockSelection('minute',+minuteBar.value,hourStart,minute);
  show(minuteBar)
 };
 hourBar.onchange=minuteBar.onchange=()=>show();
 room.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.shift)return move(Number(b.dataset.shift));
  if(b.dataset.event)minute=minute-inDay(minute)+Number(b.dataset.event);
  if(b.dataset.day)minute=(first+Number(b.dataset.day))*1440+inDay(minute);
  if(b.dataset.edge)minute=midnight+Number(b.dataset.edge);
  show()
 };
 show()
}
// Build jumps in the direction of travel, landing on hour boundaries before grouping whole hours.
// Objective: Split elapsed time at hour, noon and midnight boundaries.
// Expected output: Ordered minutes from the known time to the result.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function timeJumps(from,to){
 const sign=to>=from?1:-1,points=[from];
 let m=from;
 while(m!==to){
  const left=Math.abs(to-m),gap=(60-inDay(m*sign)%60)%60;
  const boundary=720-inDay(sign*m)%720;
  const step=Math.min(boundary,gap?Math.min(gap,left):left>=60?Math.floor(left/60)*60:left);
  m+=sign*step;points.push(m)
 }
 return points
}
// Objective: Collect hours, minutes and half-day.
// Expected output: A labelled time fieldset.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function clockInputs(id,name,m){
 // Objective: Offer a bounded time range.
 // Expected output: Select options with the current value marked.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const options=(count,start,selected)=>Array.from({length:count},(_,i)=>`<option value="${i+start}" ${i+start===selected?'selected':''}>${start?i+start:String(i).padStart(2,'0')}</option>`).join('');
 return `<fieldset id="${id}"><legend>${name}</legend>
 <select aria-label="${name} hour">${options(12,1,Math.floor(m/60)%12||12)}</select> :
 <select aria-label="${name} minute">${options(60,0,m%60)}</select>
 <select aria-label="${name} am or pm"><option value="0">a.m.</option><option value="720" ${m>=720?'selected':''}>p.m.</option></select></fieldset>`
}
// Objective: Teach start, finish or duration from two known values.
// Expected output: A worked timeline with reversible steps.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function durationPage(){
 let mode='length',start=params.has('sleep')?1320:585,end=params.has('sleep')?455:610,duration=(end-start+1440)%1440,shown=0;
 // Objective: Switch which quantity is missing.
 // Expected output: The relevant controls and example values.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const draw=()=>{
  app.innerHTML=nav('Teach time')+`<section class="sheet teaching">${teachingTabs('duration')}
  <h1>What’s missing?</h1>
  <div class="tooltabs">${[['end','Finish'],['start','Start'],['length','Duration']].map(([key,label])=>act(label,'solve','','data-mode="'+key+'" aria-pressed="'+(mode===key)+'"')).join('')}</div>
  <div class="givens">${mode==='start'?'':clockInputs('from','Start',start)}${mode==='end'?'':clockInputs('until','Finish',end)}
  ${mode==='length'?'<label id="overnight" hidden><input type="checkbox"> Finish the next day</label>':`<fieldset id="span"><legend>Duration</legend>${[24,59].map((n,i)=>`<select aria-label="Duration ${i?'minutes':'hours'}">${Array.from({length:n+1},(_,v)=>`<option ${v===(i?duration%60:Math.floor(duration/60))?'selected':''}>${v}</option>`).join('')}</select> ${i?'min':'h'}`).join('')}</fieldset>`}</div>
  <div id="pathwork" aria-live="polite"></div>
  <div class="actions">${act('Sleep example','sleep','plain')+act('Cross the hour','cross','plain')}</div></section>`;
  if(mode==='length'&&start===end&&duration===1440)$('#overnight input').checked=true;
  // Objective: Read an absolute time or a duration.
  // Expected output: Whole minutes for the selected fieldset.
  // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
  const get=id=>{const [h,m,half]=[...app.querySelectorAll('#'+id+' select')].map(x=>+x.value);return half==null?h*60+m:(h%12)*60+m+half};
  // Objective: Recalculate the time path after each change.
  // Expected output: A visual trace and a result once all jumps are shown.
  // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
  const render=()=>{
   const backwards=mode==='start';
   if(!backwards)start=get('from');
   if(mode!=='end')end=get('until');
   if(mode==='length'){
    $('#overnight').hidden=start!==end;
    duration=inDay(end-start)||(start===end&&$('#overnight input').checked?1440:0)
   }else{
    const [h,m]=app.querySelectorAll('#span select');m.disabled=+h.value===24;if(m.disabled)m.value='0';
    duration=get('span');
    if(backwards)start=inDay(end-duration);else end=inDay(start+duration)
   }
   const from=backwards?end:start, to=from+(backwards?-duration:duration);
   const points=timeJumps(from,to),last=points.length-1,done=shown>=last;
   // Objective: Distinguish crossing midnight from a same-day time.
   // Expected output: A relative day label when applicable.
   // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
   const day=m=>m>=1440?'Next day':m<0?'Day before':'';
   // Objective: Explain key clock crossings.
   // Expected output: A noon, midnight or day label for a jump.
   // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
   const milestone=m=>[inDay(m)===0?'Midnight':inDay(m)===720?'Noon':'',day(m)].filter(Boolean).join(' · ');
   const hops=points.slice(1).map((v,i)=>Math.abs(v-points[i]));
   const label=mode==='end'?'Finish':backwards?'Start':'Duration';
   const outcome=mode==='length'?elapsedText(duration):readTime(to);
   const cursor=points[Math.min(last,shown)];
   $('#pathwork').innerHTML=`<div class="demojump">${dial(cursor,true)}<div><b>${readTime(cursor)}</b><small>${day(cursor)}</small>
    ${done?'':backwards?'Count back '+elapsedText(duration):mode==='end'?'Count on '+elapsedText(duration):'Count on to '+readTime(to)+(day(to)?' the next day':'')}</div></div>
    <div class="jumpsheet">${points.map((v,i)=>`<div class="hop ${i<=shown?'lit':''}">${i?`<div><em>${backwards?'−':'+'} ${elapsedText(hops[i-1])}</em></div>`:''}<strong>${i<=shown?readTime(v):'?'}<small>${i<=shown?milestone(v):''}</small></strong></div>`).join('')}</div>
    ${done?`<p class="feedback yes"><b>${label} · ${outcome} ${mode==='length'?'':day(to)}</b><br>${hops.length>1?hops.map(n=>elapsedText(n)).join(' + ')+' = ':''}${elapsedText(duration)}${duration>=60?' ('+duration+' minutes)':''}</p>`:''}
    <div class="actions">${shown?act('Back one','unhop','plain'):''}${done?act('Show again','rewind'):act((backwards?'Back ':'Jump ')+elapsedText(hops[shown]),'hop')+act('Show all','solveAll','gold')}</div>`
  };
  $('.teaching').onchange=()=>{shown=0;render()};
  $('.teaching').onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   switch(b.dataset.act){
    case 'solve':mode=b.dataset.mode;shown=0;return draw();
    case 'cross':start=585;end=610;duration=25;shown=0;return draw();
    case 'sleep':start=1320;end=455;duration=575;shown=0;return draw();
    case 'rewind':shown=0;break;
    case 'hop':shown++;break;
    case 'unhop':shown=Math.max(0,shown-1);break;
    case 'solveAll':shown=timeJumps(mode==='start'?end:start,mode==='start'?end-duration:start+duration).length-1;break;
    default:return
   }
   render()
  };
  render()
 };
 draw()
}
