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
// Objective: Represent time using actual hand angles.
// Expected output: An SVG face with accessible time and optional minute labels.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function dial(minutes,small=false){
 let ticks='',numbers='';
 for(let i=0;i<60;i++){
  const a=i*Math.PI/30;
  ticks+=`<path transform="rotate(${i*6})" d="M0 -90v${i%5?4:7}" stroke="${i%5?'#a7bdc6':'#153950'}" stroke-width="${i%5?1.1:2}"/>`;
  if(i%5===0){
   numbers+=`<text x="${69*Math.sin(a)}" y="${-69*Math.cos(a)+5}">${i/5||12}</text>`;
   if(!small)numbers+=`<text class="mins" x="${108*Math.sin(a)}" y="${-108*Math.cos(a)+4}">${String(i).padStart(2,'0')}</text>`
  }
 }
 return `<svg viewBox="${small?'-100 -100 200 200':'-120 -120 240 240'}" class="dial" role="img" aria-label="${readTime(minutes)}">
 <circle r="94" fill="#fffefa" stroke="#197971" stroke-width="4"/>${ticks+numbers}
 <g transform="rotate(${minutes/2})" data-arm="hour"><path d="M0 6V-47" stroke="#283e5c" stroke-width="8" stroke-linecap="round"/><path d="M0 3V-48" stroke="transparent" stroke-width="20"/></g>
 <g transform="rotate(${minutes*6})" data-arm="minute"><path d="M0 11V-77" stroke="#e85e3d" stroke-width="5" stroke-linecap="round"/><path d="M0 0V-80" stroke="transparent" stroke-width="16"/></g>
 <circle r="6" fill="#254054"/><circle r="2.5" fill="white"/></svg>`
}
// Objective: Demonstrate time passing through daily events.
// Expected output: Hands, readout and timeline kept in sync.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function teachingClock(){
 let minute=455,unit=60;
 app.innerHTML=nav('Teach time')+`<section class="sheet teaching">${teachingTabs('clock')}
 <div class="teachgrid"><div id="demo">${dial(minute)}</div>
 <div class="controlbox"><h1 id="watch"></h1><strong id="daypart"></strong>
 <div class="tooltabs">${act('Hours','arm','', 'data-hand="720"')+act('Minutes','arm','','data-hand="60"')}</div>
 <p id="turntip"></p>
 <div class="taps">${[-60,-5,-1,1,5,60].map(v=>act((v>0?'+':'−')+elapsedText(Math.abs(v)),'shift','plain','data-shift="'+v+'"')).join('')}</div></div></div>
 <div class="daystrip"><div class="timeends"><span>Midnight</span><b>Noon</b><span>Midnight</span></div>
 <div class="dayrail">${eventTimes.map(([m])=>`<i style="left:${m/14.4}%"></i>`).join('')}<b id="pointer"></b></div>
 <input type="range" min="0" max="1439" step="1" aria-label="Time of day" id="dayline">
 <div class="dayevents">${eventTimes.map(([m,t])=>act(t+'<small>'+time(m,false)+'</small>','jumpTime','event','data-event="'+m+'"')).join('')}</div></div>
 ${link('How long did I sleep?','teach/duration/index.html?sleep=1','text')}</section>`;
 const face=$('#demo svg');
 // Objective: Reflect the current minute and day.
 // Expected output: Updated hands, timeline and day labels.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const show=()=>{
  const m=inDay(minute),d=Math.floor(minute/1440);
  $('#watch').textContent=time(m);
  $('#daypart').textContent=(d===0?'Today':d===1?'Tomorrow':d===-1?'Yesterday':Math.abs(d)+' days '+(d>0?'later':'earlier'))+' · '+
    (eventTimes.find(([v])=>v===m)?.[1]||(m<360||m>=1200?'Night':m<720?'Morning':m<1080?'Afternoon':'Evening'));
  $('#turntip').textContent=unit===60?'Turn the long red hand. One full turn is 60 minutes.':'Turn the short blue hand. One full turn is 12 hours.';
  face.setAttribute('aria-label',time(m));
  $('[data-arm=hour]').setAttribute('transform','rotate('+m/2+')');
  $('[data-arm=minute]').setAttribute('transform','rotate('+m*6+')');
  $('#dayline').value=m;$('#dayline').setAttribute('aria-valuetext',time(m));
  $('#pointer').style.left=(m/14.4)+'%';
  app.querySelectorAll('[data-event]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.event===m));
  app.querySelectorAll('[data-hand]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.hand===unit))
 };
 $('#dayline').oninput=e=>{minute+=Number(e.target.value)-inDay(minute);show()};
 app.querySelector('.teaching').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.hand)unit=+b.dataset.hand;
  if(b.dataset.shift)minute+=+b.dataset.shift;
  if(b.dataset.event)minute=+b.dataset.event;
  show()
 };
 let drag;
 // Objective: Measure rotation around the dial centre.
 // Expected output: A fraction of a turn or null near the pivot.
 // Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
 const angle=e=>{
  const r=face.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
  return Math.hypot(x,y)<r.width*.055?null:Math.atan2(x,-y)/(2*Math.PI)
 };
 face.onpointerdown=e=>{
  if(drag)return;
  const arm=e.target.closest('[data-arm]')?.dataset.arm;
  if(arm)unit=arm==='hour'?720:60;
  drag={id:e.pointerId,last:angle(e),sum:0,start:minute,unit};
  face.setPointerCapture(e.pointerId);show()
 };
 face.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const a=angle(e);
  if(a!==null&&drag.last!==null){
   drag.sum+=((a-drag.last+1.5)%1)-.5;
   minute=drag.start+Math.round(drag.sum*drag.unit/(drag.unit===720?60:1))*(drag.unit===720?60:1);
   show()
  }
  drag.last=a
 };
 face.onlostpointercapture=face.onpointercancel=face.onpointerup=e=>{if(drag?.id===e.pointerId)drag=null};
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
