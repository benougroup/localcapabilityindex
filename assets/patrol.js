'use strict';
// Six different silhouettes share a clear centre for the number.
const constellations=[
 ['#ffdf61','#df831f','M50 5 64 30 95 36 74 59 79 91 50 77 21 91 26 59 5 36 36 30Z','M29 58 26 76M45 29l5-10'],
 ['#a8efff','#258bb5','M10 35 27 15H73L90 35 81 66 50 91 19 66Z','M12 35H87M26 16l9 18 15-18 15 18 8-18M22 66h55'],
 ['#ffb998','#cd5a56','M12 51A38 38 0 1 0 88 51A38 38 0 1 0 12 51Z','M18 29Q64 36 80 26M13 65Q49 78 86 65M28 79Q46 84 65 78'],
 ['#cff28c','#499050','M50 7Q65 26 86 23Q81 38 95 50Q75 62 81 78Q60 77 50 93Q41 76 18 78Q24 62 5 50Q20 39 14 23Q35 24 50 7Z','M25 30l9 4M75 30l-9 4M50 76v7'],
 ['#dfb9ff','#8d54c2','M50 6 77 16 94 49 77 81 50 94 23 81 6 49 23 16Z','M23 17 33 32H67L77 17M24 80 35 69H65L76 80M8 49 24 44M92 49 76 44'],
 ['#fff1b6','#e39a40','M9 50C9 20 42 12 69 10L92 7 88 40Q84 91 48 91A39 39 0 0 1 9 50Z','M22 34Q33 17 68 19M23 69Q42 94 69 73']
];
const spellKitties=['furry','fluffy','fuzzy'];
const patrolKitties=['fuzzy','furry','fluffy'];
const flames={fuzzy:'flame_yellow',furry:'flame_red',fluffy:'flame_light_blue'};
const magic={fuzzy:'vfx_lightning',furry:'vfx_fireball',fluffy:'vfx_ice'};
// Objective: Keep the target number readable.
// Expected output: Artwork for one of six moving targets.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function spaceObject(kind){
 const [fill,outline,path,cut]=constellations[kind];
 return `<svg aria-hidden="true" viewBox="0 0 100 100"><path d="${path}" stroke="${outline}" stroke-linejoin="round" stroke-width="8" fill="${fill}"/>
 <path d="${path}" stroke="#fffacd" stroke-linejoin="round" stroke-width="2.5" fill="none"/>
 <path d="${cut}" stroke="${outline}" stroke-linejoin="round" stroke-linecap="round" stroke-width="3" opacity=".64" fill="none"/>
 <path d="M28 38l5-5" stroke="white" stroke-width="5" stroke-linecap="round"/></svg>`
}
// Objective: Add nearby distractors for multiplication.
// Expected output: Six distinct answers, including the key.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function fillWave(q){
 if(q.options.length===6)return;
 const result=Number(q.key),factors=q.prompt.match(/\d+/g).map(Number),choices=new Set(q.options);
 const offsets=shuffle([...new Set([1,2,3,...factors])]);
 for(const delta of [...offsets,4,5,6]){
  for(const n of shuffle([result-delta,result+delta])){
   if(n>0&&n<=100)choices.add(String(n));
   if(choices.size===6){q.options=shuffle([...choices]);return}
  }
 }
}
// Objective: Set up the observatory and its runner.
// Expected output: A board with touch targets and separate movement poses.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function flyingScene(q,hero,still){
 const kinds=shuffle([0,1,2,3,4,5]);
 return `<div class="board sky ${still?'still':''}" data-element="${hero}">
  <div class="skyline"></div>
  <div class="meteors" aria-hidden="true">${Array.from({length:18},(_,i)=>`<i style="left:${i*37%101}%;--wait:-${i*.83}s;--speed:${2.5+i%5*.7}s;--length:${4+i%5*2}px"></i>`).join('')}</div>
  <div id="targets">${q.options.map((v,i)=>`<button data-game="zap" data-i="${i}" class="invader" aria-label="${v}">${spaceObject(kinds[i])}<span>${v}</span></button>`).join('')}</div>
  <div class="runnerpath" aria-hidden="true"></div>
  <div id="pilot" data-hero="${hero}">
    ${picture('vfx_puff','dust')}
    <div class="runner" style="background-image:url('assets/${hero}_walk.webp')"></div>
    ${picture(hero+'_power','charge')+picture(hero+'_attack','pounce')+picture(flames[hero],'spirit')}
  </div>
  ${picture(magic[hero],'blast')}
  ${picture('vfx_star','prize')}
  </div>`
}
const entryDuration=1000;
// Objective: Synchronise incoming targets to the answer clock.
// Expected output: Positions for each wave or the stationary version.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function drawWave(elapsed,still){
 const phase=elapsed/1000,drift=Math.max(0,elapsed-entryDuration)/(gameSeconds.bolts*1000);
 app.querySelectorAll('.invader').forEach((b,i)=>{
  const col=i%3,row=Math.floor(i/3);
  const x=17+col*33+(still?0:2*Math.sin(phase*1.32+col*1.3+row*.3));
  const swoop=still?0:Math.max(0,1-(elapsed-i*70)/650);
  const h=(still?20:15)+row*25+drift*30+(still?0:3*Math.sin(phase*1.45+col*2+row*.5))-swoop*swoop*65;
  b.style.left=x+'%';b.style.top=h+'%'
 })
}
// Objective: Emphasise spell impact.
// Expected output: A burst of particles inside the current board.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function sprinkle(parent,x,y,art='vfx_star'){
 const sparks=document.createElement('div');
 sparks.className='sparks';sparks.style.left=x+'%';sparks.style.top=y+'%';
 sparks.innerHTML=Array.from({length:8},(_,i)=>'<i style="--turn:'+45*i+'deg">'+picture(art)+'</i>').join('');
 parent.append(sparks)
}
// Objective: Send the current kitty to a selected number.
// Expected output: One movement, charge and strike sequence before evaluation.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function launchPatrol(target,combo,animate,done){
 const board=$('.sky'),pilot=$('#pilot'),blast=$('.blast'),prize=$('.prize');
 const hero=pilot.dataset.hero,x=parseFloat(target.style.left),y=parseFloat(target.style.top),delta=x-50;
 const dest=Math.min(86,y+22);
 board.classList.add('chasing');
 target.classList.add('picked');
 pilot.style.setProperty('--face',delta<0?-1:1);
 pilot.classList.toggle('across',Math.abs(delta)>10);
 if(combo){
  board.classList.add('combo');
  if(hero==='fuzzy')pilot.insertAdjacentHTML('beforeend',picture('vfx_lightning_orb','thunderball'))
 }
 const attackAngle=Math.atan2((y-dest)*board.clientHeight,delta*.18*board.clientWidth)*180/Math.PI;
 blast.style.setProperty('--aim',attackAngle+'deg');
 for(const el of [blast,prize]){el.style.left=x+'%';el.style.top=y+'%'}
 animate(1080,(elapsed)=>{
  const stride=Math.min(1,elapsed/590);
  pilot.style.left=50+stride*delta*.82+'%';
  pilot.style.top=87+(dest-87)*stride-3*Math.sin(stride*Math.PI)+'%';
  if(elapsed>=565)pilot.classList.add('charging');
  if(elapsed>=795){
   pilot.classList.add('jumping');
   blast.classList.add('active');
   if(hero==='furry'){
    const t=Math.min(1,(elapsed-795)/270);
    blast.style.left=x-(1-t)*delta*.18+'%';blast.style.top=y+(1-t)*(dest-y)+'%'
   }
  }
 },done)
}
// Objective: Present the team on a flat stage.
// Expected output: A battle scene with the remaining curse count.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function wizardArena(left,total){
 return `<div class="duel">
  <div class="hpbar">Curse ${left} / ${total}<progress value="${left}" max="${total}"></progress></div>
  <div class="team">${spellKitties.map(k=>picture(k,'duelist '+k)).join('')}</div>
  ${picture('dark_wizard','foe')+picture('flame_dark_purple','curse')}
 </div>`
}
// Objective: Resolve the chosen spell or team finish.
// Expected output: An impact, updated curse and callback after the animation.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function wizardCast(index,left,total,animate,done){
 const duel=$('.duel'),team=[...$('.team').children],caster=team[index];
 const hero=spellKitties[index],finale=left===0;
 const fighters=finale?[caster,...team.filter(cat=>cat!==caster)]:[caster];
 const foe=$('.foe img');
 foe.src='assets/wizard_cast.webp';
 duel.classList.add('casting');
 for(const cat of fighters){
  const name=spellKitties[team.indexOf(cat)];
  cat.classList.add('caster');
  cat.querySelector('img').src='assets/'+name+'_power.webp';
  cat.insertAdjacentHTML('beforeend',picture(flames[name],'spirit'));
 }
 animate(finale?2070:1480,elapsed=>{
  if(elapsed>=390&&!duel.classList.contains('release')){
   duel.classList.add('release');
   for(const cat of fighters){
    const name=spellKitties[team.indexOf(cat)];
    cat.querySelector('img').src='assets/'+name+'_attack.webp';
    duel.insertAdjacentHTML('beforeend',picture(magic[name],'spell '+name));
    if(finale)duel.lastElementChild.style.animationDelay=(fighters.indexOf(cat)*.22)+'s'
   }
  }
  if(elapsed>=(finale?1290:850)&&!duel.classList.contains('hit')){
   duel.classList.add('hit');
   $('.hpbar').innerHTML=`Curse ${left} / ${total}<progress value="${left}" max="${total}"></progress>`;
   sprinkle(duel,79,49,flames[hero]);
   if(finale)duel.classList.add('freed')
  }
 },done)
}
// Objective: Respond to an incorrect answer.
// Expected output: The wizard rushes before the retry dialog opens.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function wizardCounter(animate,done){
 const duel=$('.duel');
 duel.classList.add('counter');
 $('.foe img').src='assets/dark_wizard_rush.webp';
 duel.insertAdjacentHTML('beforeend',picture('vfx_black_hole','vortex'));
 animate(840,null,done)
}
