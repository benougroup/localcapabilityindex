'use strict';
// Objective: Render only currently owned shield/charge artwork, independent of transient spell effects.
// Expected output: visible elemental walls/charged lightning, removed immediately when state is consumed or the fight ends.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-COMBAT
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SPIRITS
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-COMFORT — generated fire shell and travelling lightning sphere.
function drawHeroStatuses(hero,pose){
  if(hero.shield>0){
    const key=hero.shieldKind==='ice'?'vfx_ice':'vfx_magic_column';
    const fire=hero.shieldKind==='fire',wall={...fireWallPose(),x:fireWallPose().x-(fire?0:45)};
    for(let i=0;i<3;i++)sprite(key,wall.x+(i-1)*(fire?45:15),wall.y-wall.height*0.5,fire?260:280,wall.height,{alpha:0.65+i*0.08});
  }
  if(hero.fireArmour>0)sprite('vfx_fire_armour',pose.x,pose.y-pose.height*.45,pose.height*1.85,pose.height*1.85,{alpha:.85+.1*Math.sin(elapsed*4)});

  if(hero.skipTurns&&hero.skipTurnReason==='Lightning Cage')for(let i=0;i<4;i++)sprite('vfx_lightning',pose.x+(i-1.5)*45,pose.y-pose.height*.35,70,230,{alpha:.75});
  if(hero.isFainted)return;
  if(hero.charged){
    for(let i=0;i<3;i++){const angle=elapsed*1.7+i*Math.PI*2/3;sprite('vfx_lightning',pose.x+Math.cos(angle)*pose.width*0.65,pose.y-pose.height*0.45+Math.sin(angle)*55,90,160,{alpha:0.55+Math.sin(elapsed*6+i)*0.15});}
  }
}
// Objective: Render effects with explicit lifetime, sizing, projectile motion and distinct readable heal/miss text.
// Expected output: no persistent temporary walls; green healing beams and a moving illustrated carrot when requested.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-COMBAT
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SPIRITS
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-WIZARD — purple Shadow Heal artwork.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-SHADOW-CREATIONS — tint reused generated effects purple.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
function renderCombatEffects(){
  for(const effect of effects){
    const progress=1-effect.life/effect.max,x=effect.from?effect.from.x+(effect.to.x-effect.from.x)*progress:effect.x,y=effect.from?effect.from.y+(effect.to.y-effect.from.y)*progress-Math.sin(progress*Math.PI)*(effect.arc??100):effect.y;
    if(effect.text){
      ctx.save();ctx.font='bold '+(effect.text==='MISS!'?64:46)+'px Trebuchet MS, sans-serif';ctx.textAlign='center';ctx.lineWidth=6;ctx.strokeStyle=effect.heal?'#20492c':effect.damage?'#6f2623':'#493b22';ctx.fillStyle=effect.heal?'#b9ffb4':effect.damage?'#ffe0d0':'#fff4a3';ctx.strokeText(effect.text,x,y-40);ctx.fillText(effect.text,x,y-40);ctx.restore();continue;
    }
    const tint=effect.tint==='shadow_magic'?'sepia(1) saturate(4) hue-rotate(225deg)':effect.tint==='dark'?'brightness(0.3)':effect.tint==='gas'?'sepia(1) saturate(4) hue-rotate(45deg)':effect.tint==='heal_green'?'hue-rotate(80deg) saturate(1.5)':effect.tint==='shadow_heal'?'sepia(1) saturate(4) hue-rotate(220deg)':null;
    const size=WORLD_CONFIG.rendering.effects[effect.key]||WORLD_CONFIG.rendering.effects.default;
    if(effect.planeSpin){drawTiltedHeal(effect,x,y,Math.sin(effect.life/effect.max*Math.PI));continue;}
    sprite(effect.key,x,y,effect.width||size,effect.height||size,{alpha:effect.from?1:Math.sin(effect.life/effect.max*Math.PI),tint,rotate:effect.rotation??(effect.spin?elapsed*effect.spin:0),stretch:!!effect.stretch});
  }
}
// Objective: Perform a single low-health carrot rescue roll during this turn, before the following question.
// Expected output: under-3-HP active kitty receives +1 HP on a 10% roll, with Daddy reaction/throw, green beams and +1 HP; no stored event or inventory item.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-COMBAT
async function maybeDaddyCarrot(hero){
  if(state.currentStage===2||hero.hp>=WORLD_CONFIG.combat.carrotThreshold||Math.random()>=WORLD_CONFIG.combat.carrotChance)return false;
  const scene=state.sceneToken,owned=[];
  motion.daddyAction='fat_daddy_carrot_find';await delay(350);if(scene!==state.sceneToken)return false;
  motion.daddyAction='fat_daddy_carrot_disgust';await delay(500);if(scene!==state.sceneToken)return false;
  motion.daddyAction='fat_daddy_carrot_throw';
  const origin=battleTarget('daddy'),target=battleTarget('active',state.party.indexOf(hero));
  const carrot={key:'carrot',from:origin,to:target,life:0.65,max:0.65,width:55,height:55};effects.push(carrot);owned.push(carrot);
  await delay(650);if(scene!==state.sceneToken)return false;
  const index=effects.indexOf(carrot);if(index>=0)effects.splice(index,1);
  hero.hp=Math.min(hero.maxHp,hero.hp+WORLD_CONFIG.combat.carrotHeal);hero.isFainted=hero.hp===0;if(!hero.isFainted)hero.restingPosition=null;
  for(let i=-1;i<=1;i++){const beam={key:'vfx_magic_column',x:target.x+i*24,y:target.y,life:1.1,max:1.1,width:180,height:270,tint:'heal_green'};effects.push(beam);owned.push(beam);}
  const label={text:'+1 HP',heal:true,...target,life:1.1,max:1.1};effects.push(label);owned.push(label);updateHud();
  await delay(1100);
  for(const effect of owned){const at=effects.indexOf(effect);if(at>=0)effects.splice(at,1);}
  if(scene!==state.sceneToken)return false;
  motion.daddyAction=null;await showDaddySpeech('Ewww. Carrot!');return true;
}

// Objective: Place the persistent fire barrier ahead of the whole party, on the enemy side.
// Expected output: one shared 390px-high wall anchor used for artwork and rush collision.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-COMBAT
function fireWallPose(){return {x:Math.min(battlePose('enemy').x-170,Math.max(...WORLD_CONFIG.rendering.battle.party.map(p=>p.x))+240),y:590,height:390};}

// Objective: Distinguish answer results from a skipped turn using explicit colour roles.
// Expected output: red incorrect, green correct or yellow missed-turn feedback; message text remains accessible.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-COMBAT
function paintFeedback(message,tone){const box=$('feedback');box.textContent=message;box.className='feedback feedback-'+tone;box.hidden=false;}

// Objective: Keep Fuzzy and the electrical rush sphere bright above the charge-up dimming layer.
// Expected output: a large generated sphere follows the same charge, travel and impact pose as Fuzzy.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-COMFORT
function drawLightningRushSphere(){
 if(motion.actor!=='fuzzy'||motion.kind!=='thunder_rush'||!['charge','travel','impact'].includes(motion.phase))return;
 const pose=battlePose('active',2),size=pose.height*2.1;sprite('vfx_lightning_orb',pose.x+actionOffset('fuzzy'),pose.y-pose.height*.45,size,size,{alpha:.9});
}
