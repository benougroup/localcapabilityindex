'use strict';
const spellKitties=['furry','fluffy','fuzzy'];
const patrolKitties=['fuzzy','furry','fluffy'];
const flames={fuzzy:'flame_yellow',furry:'flame_red',fluffy:'flame_light_blue'};
const magic={fuzzy:'vfx_lightning',furry:'vfx_fireball',fluffy:'vfx_ice'};
// Objective: Give every answer the same gold star and space for three digits.
// Expected output: An inline star with no indication of which answer is correct.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
function spaceObject(){
 return `<svg aria-hidden="true" viewBox="0 0 100 100"><path d="M50 5 65 29 96 37 76 60 79 92 50 79 21 92 24 60 4 37 35 29Z" stroke="#bc642c" stroke-linejoin="round" stroke-width="8" fill="#ffcf45"/>
 <path d="M50 8 65 31 92 38 73 60 76 88 50 76 24 88 27 60 8 38 35 31Z" stroke="#fff8b4" stroke-linejoin="round" stroke-width="4" fill="#ffe584"/>
 <path d="M20 42l13-3M47 25l3-5" stroke="white" stroke-width="4" stroke-linecap="round"/></svg>`
}
// Objective: Present a single row of close products, including on older saved rounds.
// Expected output: Four different positive numbers, exactly one correct, within four of the answer.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
function fillWave(q){
 if(q.options.length===4)return;
 const result=Number(q.key);
 const near=[-4,-3,-2,-1,1,2,3,4].map(n=>result+n).filter(v=>v>0&&v<=100);
 q.options=shuffle([result,...shuffle(near).slice(0,3)]).map(String)
}
// Objective: Show shared health for the three rotating kitties.
// Expected output: Three visible hearts and a spoken total.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function patrolHearts(hp){
 return `<span class="hearts" role="img" aria-label="${hp} of 3 hearts">${[0,1,2].map(i=>`<svg viewBox="0 0 28 26" class="${i<hp?'full':''}"><path d="M14 24 3 13C-4 4 8-3 14 5 20-3 32 4 25 13Z"/><path d="M5 9Q5 5 9 5" fill="none" stroke="white" stroke-width="2" stroke-linecap="round"/></svg>`).join('')}</span>`
}
// Objective: Set up four shooting lanes above a spell caster.
// Expected output: A single row, a visible sight, one cat and its magic projectile.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
function flyingScene(q,hero,still){
 return `<div class="board sky ${still?'still':''}" data-element="${hero}">
  <div class="skyline"></div>
  <div class="meteors" aria-hidden="true">${Array.from({length:18},(_,i)=>`<i style="left:${i*37%101}%;--wait:-${i*.83}s;--speed:${2.5+i%5*.7}s;--length:${4+i%5*2}px"></i>`).join('')}</div>
  <div class="sight"></div>
  <div id="targets">${q.options.map((v,i)=>`<button data-game="zap" data-i="${i}" class="invader" style="left:${12.5+i*25}%" aria-label="Shoot ${v}">${spaceObject()}<span>${v}</span></button>`).join('')}</div>
  <div id="pilot" data-hero="${hero}">
    <div class="runner" style="background-image:url('assets/${hero}_walk.webp')"></div>
    ${picture(hero+'_power','charge')+picture(hero+'_attack','pounce')+picture(flames[hero],'spirit')}
  </div>
  ${picture(magic[hero],'blast')}
  <b class="ouch" hidden>−1 ♥</b>
 </div>`
}
// Objective: March all four stars down to the front of the kitty together.
// Expected output: A common height tied to the same clock as the deadline.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
function drawWave(elapsed,still){
 const progress=Math.min(1,elapsed/(gameSeconds.bolts*1000));
 const y=still?24:15+progress*56;
 $('.sky').style.setProperty('--row',y+'%')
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
// Objective: Cast upward from the chosen lane and freeze the wave once the shot is committed.
// Expected output: A projectile travelling to the selected star, then a single collision callback.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
function launchPatrol(target,combo,animate,done){
 const board=$('.sky'),pilot=$('#pilot'),blast=$('.blast');
 const y=parseFloat(board.style.getPropertyValue('--row'));
 board.classList.add('casting-shot');
 target.classList.add('picked');
 if(combo)board.classList.add('combo');
 animate(720,elapsed=>{
  pilot.classList.add('charging');
  if(elapsed<225)return;
  pilot.classList.add('jumping');
  blast.classList.add('active');
  blast.style.top=(80+(y-80)*Math.min(1,(elapsed-225)/485))+'%'
 },done)
}
// Objective: Let the child see which star hit and where the heart went.
// Expected output: A short recoil before the same problem can be retried.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function patrolInjury(lane,hp,animate,done){
 const board=$('.sky'),star=board.querySelectorAll('.invader')[lane];
 const y=parseFloat(board.style.getPropertyValue('--row'));
 board.classList.add('hit');
 star.classList.add('picked');
 animate(940,elapsed=>{
  const t=board.classList.contains('still')?1:Math.min(1,elapsed/350);
  star.style.top=y+(85-y)*t+'%';
  if(t===1&&!board.classList.contains('hurt')){
   board.classList.add('hurt');
   $('.hearts').outerHTML=patrolHearts(hp);
   $('.ouch').hidden=false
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
