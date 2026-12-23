'use strict';
// Objective: Offer Furry or Fluffy as the recipient of Fuzzy's earned support move.
// Expected output: untimed target buttons; resolves to one kitty, or null if navigation cancels the choice.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-SPIRITS
function choosePowerTarget(){
  state.phase='CHOOSE_TARGET';state.timerRemaining=0;state.timerDuration=0;$('speedBarTrack').hidden=true;
  $('qaPromptBanner').textContent='Choose who gets Fuzzy’s ×2 power for their next attack or heal.';
  const area=$('skills');area.replaceChildren();
  return new Promise(resolve=>{
    state.targetResolve=resolve;
    for(const hero of state.party.filter(kitty=>kitty.id!=='fuzzy'&&!kitty.isFainted&&!kitty.charged)){
      element(area,'button',hero.name+' · ×2 next attack/heal','primary-action',()=>{if(!state.targetResolve)return;state.targetResolve=null;state.phase='RESOLVING';area.replaceChildren();resolve(hero);});
    }
    if(!area.children.length){state.targetResolve=null;state.phase='RESOLVING';resolve(null);}
  });
}
// Objective: Prepare genuine projectile artwork during travel, before damage resolves at impact.
// Expected output: a rightward fireball or several small downward fireballs, owned by the current animation.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-SPIRITS
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-SQUAD — combine fire, ice and lightning in the squad attack.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-WIZARD — dedicated vortex, shadow-heal and species projectile effects.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-ATTACK-AUDIT — use the selected monster attack projectile consistently.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-SHADOW-CREATIONS — preserve selected enemy purple projectile/impact styling.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-11-03 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261103-KEYBOARD — both lightning rushes retain their descending bolt.
function travelSpellArt(actor,kind,target,seconds){
  const result=[];
  if(actor==='squad'&&kind==='cast:synergy'){
    const fireOrigin=battleTarget('active',0),iceOrigin=battleTarget('active',1);
    result.push(
      {key:'vfx_fireball',from:{x:550,y:fireOrigin.y},to:{x:target.x-65,y:target.y-20},arc:0,life:seconds,max:seconds,width:230,height:230},
      {key:'vfx_ice',from:{x:550,y:iceOrigin.y},to:{x:target.x+35,y:target.y+45},arc:0,life:seconds,max:seconds,width:330,height:330},
      {key:'vfx_lightning',from:{x:target.x+70,y:-180},to:{x:target.x+70,y:target.y},arc:0,life:seconds,max:seconds,width:160,height:520,stretch:true}
    );
  }
  if(actor==='furry'&&kind==='cast:elemental'){
    for(let i=0;i<1+spiritCount(state.party[0]);i++)result.push({key:'vfx_fireball',from:{x:550,y:battleTarget('active').y+(i-spiritCount(state.party[0])/2)*35},to:{x:target.x,y:target.y+(i-spiritCount(state.party[0])/2)*25},arc:0,life:seconds,max:seconds,width:200,height:200});
  }
  if(actor==='furry'&&kind==='cast:special'){
    for(let i=0;i<5+spiritCount(state.party[0]);i++)result.push({key:'vfx_fireball',from:{x:target.x+(i-2)*45,y:-60-i%2*50},to:{x:target.x+(i-2)*35,y:target.y+(i%2)*25},arc:0,rotation:Math.PI/2,life:seconds,max:seconds,width:110,height:110});
  }
  if(actor==='fuzzy'&&['thunder_rush','lightning_rush'].includes(kind))result.push({key:'vfx_lightning',from:{x:target.x,y:-180},to:{...target},arc:0,life:seconds,max:seconds,width:160,height:520,stretch:true});
  if(actor==='summon'&&kind==='cast:summoned'){
    const profile=motion.summonedAttack||WORLD_CONFIG.maze.monsterProfiles[motion.summonedSpecies];
    result.push({key:profile.effect,tint:profile.tint,from:battleTarget('summon'),to:{...target},arc:0,life:seconds,max:seconds,width:190,height:190,rotation:profile.effect==='flame_dark_purple'?-Math.PI/2:0});
  }
  const mirrorRain=actor==='enemy'&&state.activeMonster.species==='shadow_furry'&&state.activeMonster.mirrorMove===WORLD_CONFIG.combat.moves.furry.special;
  if(mirrorRain)for(let i=0;i<5;i++)result.push({key:'vfx_fireball',tint:'shadow_magic',from:{x:target.x+(i-2)*40,y:-60-i%2*45},to:{x:target.x+(i-2)*30,y:target.y},arc:0,rotation:Math.PI/2,life:seconds,max:seconds,width:110,height:110});
  if(actor==='enemy'&&!mirrorRain&&state.activeMonster.attackMode==='ranged'){const key=state.activeMonster.effectKey;result.push({key,tint:state.activeMonster.effectTint,from:{x:battlePose('enemy').x-100,y:battleTarget('enemy').y},to:{...target},arc:0,life:seconds,max:seconds,width:170,height:170,rotation:key==='flame_dark_purple'?-Math.PI/2:0});}
  if(actor==='squad'&&motion.groupTargets?.length>1){const originals=result.splice(0);for(const point of motion.groupTargets)for(const v of originals)result.push({...v,to:{x:v.to.x-target.x+point.x,y:v.to.y-target.y+point.y},from:v.key==='vfx_lightning'?{x:point.x+70,y:-180}:v.from,width:v.width*.65,height:v.height*.65});}
  for(const effect of result)effects.push(effect);
  return result;
}
// Objective: Build the impact artwork without conflating healing portals and damage effects.
// Expected output: one large spinning heal portal, two for a doubled heal, or the selected impact illustration.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-SPIRITS
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-SQUAD — combine fire, ice and lightning in the squad attack.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-STATS — exactly four foreground cage strikes.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-WIZARD — dedicated vortex, shadow-heal and species projectile effects.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-SHADOW-CREATIONS — preserve selected enemy purple projectile/impact styling.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-COMFORT — new fire-armour shell.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION — fire healing portals follow the two selected allies.
function impactSpellArt(actor,effect,target,kind,seconds){
  let result;
  if(actor==='enemy'&&kind==='cast:blackhole'){
    result=[{key:'vfx_black_hole',x:target.x,y:target.y,width:480,height:480,spin:3,life:seconds,max:seconds}];
  }else if(actor==='enemy'&&kind==='cast:shadow_heal'){
    result=[{key:'vfx_heal',x:target.x,y:target.y,width:500,height:500,spin:-2,tint:'shadow_heal',life:seconds,max:seconds}];
  }else if(actor==='fuzzy'&&kind==='cast:cage'){
    result=[]; // The persistent foreground cage owns its four bolts; no extra fifth impact bolt.
  }else if(actor==='enemy'&&state.activeMonster.species==='shadow_fluffy'&&state.activeMonster.mirrorMove===WORLD_CONFIG.combat.moves.fluffy.special){
    result=[-75,0,75].map(dx=>({key:'vfx_ice',x:target.x+dx,y:target.y,width:330,height:430,life:seconds,max:seconds}));
  }else if(actor==='squad'&&kind==='cast:synergy'){
    result=[
      {key:'vfx_fireball',x:target.x-110,y:target.y-50,width:290,height:290,life:seconds,max:seconds},
      {key:'vfx_ice',x:target.x+50,y:target.y+60,width:460,height:460,life:seconds,max:seconds},
      {key:'vfx_lightning',x:target.x+55,y:target.y-100,width:230,height:600,stretch:true,life:seconds,max:seconds}
    ];
  }else if(actor==='furry'&&kind==='cast:special'){
    result=[-50,0,50].map(dx=>({key:'vfx_fireball',x:target.x+dx,y:target.y,width:100,height:100,rotation:Math.PI/2,life:seconds,max:seconds}));
  }else if(actor==='fluffy'&&kind==='cast:special'){
    result=[-75,0,75].map(dx=>({key:'vfx_ice',x:target.x+dx,y:target.y,width:330,height:430,life:seconds,max:seconds}));
  }else if(actor==='furry'&&kind==='cast:armour'){result=[{key:'vfx_fire_armour',x:target.x,y:target.y,width:460,height:460,life:seconds,max:seconds}];
  }else if(actor==='furry'&&kind==='cast:fireheal'){
    result=(motion.fireHealTargets||[target]).flatMap(point=>[{key:'vfx_fireball',x:point.x,y:point.y,width:200,height:200,life:seconds,max:seconds},...Array.from({length:motion.doubleHeal?2:1},(_,i)=>({key:'vfx_heal',x:point.x+(motion.doubleHeal?(i?65:-65):0),y:point.y+50,width:340,height:340,spin:3,planeSpin:true,life:seconds,max:seconds}))]);
  }else if(actor==='fluffy'&&kind==='cast:heal'){
    const count=motion.doubleHeal?2:1;
    result=Array.from({length:count},(_,i)=>({key:'vfx_heal',x:target.x+(count===2?(i?100:-100):0),y:target.y,width:count===2?480:560,height:count===2?480:560,spin:3,planeSpin:true,life:seconds,max:seconds}));
  }else result=[{key:effect,x:target.x,y:target.y,life:seconds,max:seconds}];
  if(actor==='squad'&&motion.groupTargets?.length>1){const originals=result;result=[];for(const point of motion.groupTargets)for(const v of originals)result.push({...v,x:v.x-target.x+point.x,y:v.y-target.y+point.y,width:v.width*.65,height:v.height*.65});}
  if(actor==='enemy'||actor==='summon')for(const visual of result)visual.tint=actor==='summon'?motion.summonedAttack?.tint:state.activeMonster.effectTint;
  for(const visual of result)effects.push(visual);return result;
}
// Objective: Make the cursed Daddy visibly dark while keeping all art reusable.
// Expected output: several semi-transparent purple clouds around/behind his body; no fake replacement character.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-SPIRITS
function drawCursedDaddyAura(pose){
  for(let i=0;i<3;i++)sprite('vfx_puff',pose.x+(i-1)*60,pose.y-pose.height*0.48+(i%2)*30,pose.width*1.15,pose.height*1.1,{alpha:0.22+0.04*Math.sin(elapsed+i),tint:'grayscale(1) sepia(1) saturate(5) hue-rotate(220deg) brightness(0.55)'});
}
// Objective: Show a one-turn lightning trap around the enemy.
// Expected output: exactly four illustrated lightning columns while the next enemy action is suppressed.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-SPIRITS
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-STATS — exactly four foreground cage strikes.
function drawLightningCage(enemy,pose){
  if(!enemy?.skipCounter)return;
  for(let i=0;i<4;i++)sprite('vfx_lightning',pose.x-pose.width*0.8+i*pose.width*0.21,pose.y-pose.height*0.42,95,pose.height*1.1,{alpha:0.8+0.1*Math.sin(elapsed*4+i)});
}

// Objective: Give cursed Daddy a deliberately silly carrot move instead of an attack.
// Expected output: find/disgust/throw poses, one targeted +1 HP heal and a spoken reaction; scene changes cancel late healing.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-SPIRITS
async function evilDaddyCarrot(){
  const scene=state.sceneToken,hero=state.party[state.activeKittyIdx],owned=[];
  motion.enemyPose='fat_daddy_carrot_find';await delay(350);if(scene!==state.sceneToken)return;
  motion.enemyPose='fat_daddy_carrot_disgust';await delay(450);if(scene!==state.sceneToken)return;
  motion.enemyPose='fat_daddy_carrot_throw';
  const target=battleTarget('active'),carrot={key:'carrot',from:battleTarget('enemy'),to:target,arc:100,life:0.65,max:0.65,width:55,height:55};effects.push(carrot);owned.push(carrot);
  await delay(650);if(scene!==state.sceneToken)return;
  const previous=hero.hp;hero.hp=Math.min(hero.maxHp,hero.hp+1);hero.isFainted=hero.hp===0;if(!hero.isFainted)hero.restingPosition=null;
  const label={text:hero.hp>previous?'+1 HP':'Full HP',heal:true,...target,life:1,max:1},glow={key:'vfx_heal',...target,width:350,height:350,spin:2,life:1,max:1};effects.push(label,glow);owned.push(label,glow);updateHud();
  await delay(1000);for(const effect of owned){const at=effects.indexOf(effect);if(at>=0)effects.splice(at,1);}
  if(scene!==state.sceneToken)return;motion.enemyPose=null;await showDaddySpeech('Ewww. Carrot!');
}
