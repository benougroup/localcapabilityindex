'use strict';
// Objective: Check a declared spell restriction without confusing melee delivery with physical damage.
// Expected output: sealed cats retain physical attacks, stored specials and potion access.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function magicMoveAllowed(hero,move){return !(hero.magicSeal>0&&move?.requiresMagic);}
// Objective: Apply school resistance, direct-hit flat armour and the HP barrier in that order.
// Expected output: bounded actual HP removal plus absorption details; no dodge or animation side effects.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION — one damaging hit consumes Fire Armour, including its unused absorption.
function resolveDamage(target,power,school='physical',direct=true){
  const multiplier=target.resistances?.[school]??1;let amount=power>0&&multiplier>0?Math.max(1,Math.floor(power*multiplier)):0,blocked=0;
  if(direct&&amount>0&&target.species==='hog_warrior'&&Math.random()<.10){blocked=Math.min(amount,Math.random()<.5?1:2);amount-=blocked;}
  const absorbed=Math.min(target.fireArmour||0,amount);if(amount>0&&target.fireArmour>0)target.fireArmour=0;amount-=absorbed;
  const removed=Math.min(Math.max(0,target.hp),amount);target.hp=Math.max(0,target.hp-removed);
  return {removed,blocked,absorbed,immune:multiplier===0};
}
// Objective: Apply already-dodged enemy damage and optional positive-damage spider trap once.
// Expected output: correct faint state, visible absorption and bounded one-turn web status.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function damageHero(hero,power,school='physical',web=false){
  const result=resolveDamage(hero,power,school,false);hero.isFainted=hero.hp===0;
  if(hero.isFainted)hero.restingPosition={x:state.player.x,y:state.player.y};
  const target=battleTarget('active',state.party.indexOf(hero));
  if(result.removed)effects.push({text:'−'+result.removed+' HP',damage:true,...target,life:1.2,max:1.2});
  if(result.absorbed)effects.push({text:'ARMOUR −'+result.absorbed,...target,life:1.2,max:1.2});
  if(web&&result.removed>0&&!hero.webImmunity&&!hero.skipTurns&&Math.random()<.10){hero.skipTurns=1;paintFeedback(hero.name+' is caught in a web: next turn skipped.','miss');}
  updateHud();return result;
}
// Objective: Install a nonstacking next-opportunity magic seal with an immunity gap after service.
// Expected output: a readable restriction; existing walls, buffs and item access remain intact.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function sealMagic(hero){if(hero.sealImmunity||hero.magicSeal)return false;hero.magicSeal=1;return true;}
// Objective: Age only the current kitty's action statuses, including a skipped opportunity.
// Expected output: one-turn seal/web served once, with one subsequent opportunity of immunity.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function finishKittyOpportunity(hero){
  if(hero.magicSeal){hero.magicSeal=0;hero.sealImmunity=1;}else if(hero.sealImmunity)hero.sealImmunity--;
  if(hero.webServed){hero.webServed=false;hero.webImmunity=1;}else if(hero.webImmunity)hero.webImmunity--;
}
// Objective: Offer an untimed ally target for support or a potion, including an explicit way back.
// Expected output: one valid kitty or null on cancellation/navigation; no resource consumed here.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function chooseAllyTarget(title,predicate){
  state.phase='CHOOSE_TARGET';$('qaPromptBanner').textContent=title;const area=$('skills');area.replaceChildren();
  return new Promise(resolve=>{state.targetResolve=resolve;const finish=hero=>{if(state.targetResolve!==resolve)return;state.targetResolve=null;state.phase='RESOLVING';area.replaceChildren();resolve(hero);};
    for(const hero of state.party.filter(predicate))element(area,'button',hero.name+' · '+hero.hp+'/'+hero.maxHp+' HP','primary-action',()=>finish(hero));
    element(area,'button','Back','small-btn',()=>finish(null));
  });
}
// Objective: Require an explicit live enemy target for offensive powers in group fights.
// Expected output: untimed target choice; no damage or special charge is spent before selection.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function chooseEnemyTarget(){
  const targets=encounterEnemies().filter(e=>e.hp>0);if(targets.length<2){state.activeMonster=targets[0]||state.activeMonster;return Promise.resolve(true);}
  state.phase='CHOOSE_TARGET';$('qaPromptBanner').textContent='Choose a monster to target.';const area=$('skills');area.replaceChildren();
  return new Promise(resolve=>{state.targetResolve=resolve;for(const enemy of targets)element(area,'button',enemy.name+' · '+enemy.hp+'/'+enemy.maxHp+' HP','primary-action',()=>{if(state.targetResolve!==resolve)return;state.targetResolve=null;state.activeMonster=enemy;state.phase='RESOLVING';area.replaceChildren();resolve(true);});});
}
// Objective: Share one bounded potion action inside the already-earned move window.
// Expected output: one valid +3 HP item use, including revival; invalid/full HP does not consume an item or attack.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
async function usePreAttackPotion(){
  if(state.phase!=='CHOOSE_MOVE'||state.itemUsed||(state.inventory?.potions||0)<1)return;
  const scene=state.sceneToken,hero=await chooseAllyTarget('Potion: choose a kitty to heal +3 HP.',h=>h.hp<h.maxHp);
  if(scene!==state.sceneToken)return;
  if(hero&&state.inventory.potions>0&&hero.hp<hero.maxHp){const gain=Math.min(3,hero.maxHp-hero.hp);hero.hp+=gain;hero.isFainted=false;hero.restingPosition=null;state.inventory.potions--;state.itemUsed=true;effects.push({text:'+'+gain+' HP',heal:true,...battleTarget('active',state.party.indexOf(hero)),life:1,max:1});}
  state.phase='CHOOSE_MOVE';updateHud();persistCampaign();
}
// Objective: Expose group members without making old single-monster encounters a special case for callers.
// Expected output: the current group or one current enemy, with no stale previous encounter members.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function encounterEnemies(){return state.encounterEnemies?.includes(state.activeMonster)?state.encounterEnemies:[state.activeMonster].filter(Boolean);}
// Objective: Test complete encounter victory rather than the selected target's death.
// Expected output: false while any enemy in the encounter still has HP.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function encounterDefeated(){return encounterEnemies().every(enemy=>enemy.hp<=0);}
// Objective: Offer Focus or Spread and conserve the shared squad total across elemental hits.
// Expected output: one unlocked group action; no individual charge or special consumed, no overkill spill.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
async function performGroupAttack(){
  if(state.party.some(h=>h.isFainted||h.magicSeal))return;
  const scene=state.sceneToken,targets=encounterEnemies().filter(e=>e.hp>0);let spread=false;
  if(targets.length>1){state.phase='CHOOSE_TARGET';const area=$('skills');area.replaceChildren();$('qaPromptBanner').textContent='Group attack: focus on one monster, or spread the total damage?';
    const choice=await new Promise(resolve=>{state.targetResolve=resolve;for(const [label,value]of [['Focus',false],['Spread',true]])element(area,'button',label,'primary-action',()=>{if(state.targetResolve!==resolve)return;state.targetResolve=null;resolve(value);});});if(scene!==state.sceneToken)return;spread=choice;
    if(!spread&&!await chooseEnemyTarget())return;
  }
  motion.groupTargets=spread?targets.map(e=>{const p=groupEnemyPose(e);return {x:p.x,y:p.y-p.height*.52};}):null;const total=groupAttackDamage(),focus=state.activeMonster;let applied=false,removed=0;state.phase='RESOLVING';motion.hitsEnemy=true;
  const impact=()=>{if(applied||scene!==state.sceneToken)return;applied=true;
    const allocated=spread?targets:[focus],offset=(state.groupRemainder||0)%allocated.length;
    allocated.forEach((enemy,index)=>{const budget=spread?Math.floor(total/allocated.length)+(((index-offset+allocated.length)%allocated.length)<total%allocated.length?1:0):total;state.activeMonster=enemy;const before=enemy.hp;
      for(let i=0;i<3;i++){const power=Math.floor(budget/3)+(i<budget%3?1:0);if(power)damageEnemy(power,['fire','ice','lightning'][i],true,true);}
      const actual=before-enemy.hp;removed+=actual;if(actual)effects.push({text:'−'+actual+' HP',damage:true,...battleTarget('enemy'),life:1,max:1});
    });
    if(spread)state.groupRemainder=(offset+1)%allocated.length;
    state.activeMonster=encounterEnemies().find(e=>e.hp>0)||focus;state.synergyReady=false;state.streakCount=0;state.heroActionNote='Group attack: '+removed+' HP removed ('+total+' total power).';};
  await animateAction('squad','vfx_lightning',battleTarget('enemy'),'cast:synergy',impact);if(scene===state.sceneToken&&!applied)impact();motion.groupTargets=null;
}
// Objective: Keep one enemy phase for one answered question, resolving each living group member once.
// Expected output: distributed kitty targets, fixed wall charges, recipient-owned armour that survives other targets and cancellation safety.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION — armour no longer expires at phase end.
async function executeEnemyTurn(damage=1,action=null){
  const scene=state.sceneToken,actor=state.activeKittyIdx,enemies=encounterEnemies().filter(e=>e.hp>0),focus=state.activeMonster;
  let cursor=0;
  for(const enemy of enemies){if(scene!==state.sceneToken||state.party.every(h=>h.hp<=0))return;if(enemy.hp<=0)continue;
    state.activeMonster=enemy;const living=state.party.map((h,i)=>({h,i})).filter(({h})=>h.hp>0);state.activeKittyIdx=enemies.length===1&&state.party[actor].hp>0?actor:living[cursor++%living.length].i;
    if(enemy.wizardForm)await executeWizardTurn(enemy);else await executeSingleEnemyTurn(damage,action);
  }
  if(scene!==state.sceneToken)return;
  state.activeKittyIdx=actor;state.activeMonster=enemies.includes(focus)&&focus.hp>0?focus:enemies.find(e=>e.hp>0)||focus;
  updateHud();
}
// Objective: Resolve an announced wizard action, with party AOE and unique summon targets before repeats.
// Expected output: shadow Black Hole 1 each / real 3 each; real summons 1–3; cage cancels before rolls and healing consumes the phase.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
async function executeWizardTurn(enemy){
  const scene=state.sceneToken,rules=WORLD_CONFIG.combat.wizard,form=rules.forms[enemy.wizardForm];state.battleTurn++;
  if(enemy.skipCounter){enemy.skipCounter=false;await showDaddySpeech('Lightning Cage cancels the wizard’s whole action!');return;}
  if(enemy.hp<rules.healThreshold&&Math.random()<rules.healChance){await showDaddySpeech('Malakor uses Shadow Heal!');if(scene!==state.sceneToken)return;await animateAction('enemy','vfx_heal',battleTarget('enemy'),'cast:shadow_heal',()=>{if(scene===state.sceneToken)enemy.hp=Math.min(enemy.maxHp,enemy.hp+rules.healAmount);});return;}
  const kind=['rush','summon','blackhole','rush','summon','pulse'][(state.battleTurn-1)%6];
  if(kind==='blackhole'){
    await showDaddySpeech('Black Hole! It targets every awake kitty.');if(scene!==state.sceneToken)return;motion.aoe=true;motion.hitsHero=true;
    await animateAction('enemy','vfx_black_hole',{x:350,y:480},'cast:blackhole',()=>{if(scene!==state.sceneToken)return;for(const h of state.party.filter(h=>h.hp>0))wizardHit(h,form.blackHoleDamage,'shadow');});motion.aoe=false;
  }else if(kind==='summon'){
    const count=form.maxSummons>1?1+Math.floor(Math.random()*form.maxSummons):1,roster=WORLD_CONFIG.combat.wizard.summonSpecies,summons=Array.from({length:count},()=>roster[Math.floor(Math.random()*roster.length)]);
    await showDaddySpeech('Malakor summons '+summons.map(s=>WORLD_CONFIG.maze.monsterProfiles[s].name).join(', ')+'!');if(scene!==state.sceneToken)return;
    const living=shuffle(state.party.filter(h=>h.hp>0));
    for(let i=0;i<summons.length;i++){if(scene!==state.sceneToken||state.party.every(h=>h.hp<=0))return;const hero=living[i%living.length].hp>0?living[i%living.length]:state.party.find(h=>h.hp>0),move=chooseMonsterAttack(summons[i]);state.activeKittyIdx=state.party.indexOf(hero);motion.blockedAtX=move.attack==='melee'&&state.party.some(h=>h.shield>0)?fireWallPose().x:null;motion.summonedSpecies=summons[i];motion.summonedAttack=move;motion.summon=true;
      await animateAction('summon',move.effect,battleTarget('active'),move.attack==='melee'?'rush':'cast:summoned',()=>{if(scene===state.sceneToken)wizardHit(hero,move.damage,move.school||'physical',move.attack==='melee',true,move.web);});motion.summon=false;motion.summonedSpecies=null;motion.summonedAttack=null;motion.blockedAtX=null;
    }
  }else{
    await showDaddySpeech(kind==='rush'?'Malakor rushes forward!':'Malakor casts Shadow Pulse!');if(scene!==state.sceneToken)return;
    const hero=state.party[state.activeKittyIdx];motion.blockedAtX=kind==='rush'&&state.party.some(h=>h.shield>0)?fireWallPose().x:null;await animateAction('enemy',kind==='rush'?'vfx_slash':'vfx_magic_column',battleTarget('active'),kind==='rush'?'rush':'cast:spell',()=>{if(scene===state.sceneToken)wizardHit(hero,kind==='rush'?form.rushDamage:form.pulseDamage,'shadow',kind==='rush');});motion.blockedAtX=null;
  }
}
// Objective: Apply one wizard/summon hit with a single dodge roll and delivery-based walls.
// Expected output: no reflection onto a distant wizard from temporary melee summons; armour and spider trap remain valid.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function wizardHit(hero,power,school,melee=false,temporary=false,web=false){
  if(hero.hp<=0)return;
  if(Math.random()<heroDodgeChance(hero)){effects.push({text:'MISS!',...battleTarget('active',state.party.indexOf(hero)),life:1.2,max:1.2});return;}
  const walls=melee?state.party.filter(h=>h.shield>0):[];
  if(walls.length){for(const wall of walls){wall.shield--;const contact=wall.shieldKind==='fire'?fireWallDamage(wall):iceWallDamage(wall);if(!temporary&&contact)damageEnemy(contact,wall.shieldKind==='fire'?'fire':'ice',false);}return;}
  damageHero(hero,power,school,web);
}
// Objective: Draw the other group participants with independent HP and cage state at stable positions.
// Expected output: all living targets visible, without giving idle enemies the selected enemy's attack animation.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function drawOtherEnemies(){for(const enemy of encounterEnemies().filter(e=>e!==state.activeMonster&&e.hp>0)){const pose=groupEnemyPose(enemy);drawMazeMonster(enemy,{x:pose.x,y:pose.y},pose,{actor:'idle_'+enemy.id});drawActorHealth(enemy,pose);drawLightningCage(enemy,pose);}}
// Objective: Allocate stable screen positions for up to three enemies independently of selection.
// Expected output: distinct feet anchors and readable size, or the existing solo layout.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function groupEnemyPose(enemy){const group=encounterEnemies(),i=group.indexOf(enemy);return group.length<2?WORLD_CONFIG.rendering.battle.enemies[enemy.species]||WORLD_CONFIG.rendering.battle.enemies.shadow_beast:{x:820+i*155,y:510+(i%2)*100,width:190,height:220};}
// Objective: Serve a webbed kitty's skipped opportunity without consuming the next question.
// Expected output: yellow readable feedback, one counter phase, one-turn immunity and the same question for the next awake kitty.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
async function serveWebSkip(question){const scene=state.sceneToken,hero=state.party[state.activeKittyIdx];hero.skipTurns=0;hero.webServed=true;hero.webImmunity=1;state.answerLocked=true;state.phase='RESOLVING';const reason=hero.skipTurnReason||'the web';hero.skipTurnReason=null;await feedback(hero.name+' is caught in '+reason+'. Turn missed!','miss');if(scene!==state.sceneToken)return;await executeEnemyTurn();if(scene!==state.sceneToken)return;finishKittyOpportunity(hero);if(encounterDefeated()){await endCombatVictory();return;}if(state.party.every(h=>h.hp<=0)){await restAndRetry();return;}rotateKitty();loadQuestion(question);}
// Objective: Rotate a healing pond in its own tilted plane, holding the image-content pivot stationary.
// Expected output: clockwise elliptical spin about a fixed ground point, rather than an image orbit around the screen centre.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function drawTiltedHeal(effect,x,y,alpha){const k=.55,width=effect.width||560,height=effect.height||560;ctx.save();ctx.translate(x,y);ctx.scale(1,k);ctx.rotate(elapsed*(effect.spin||3));ctx.scale(1,1/k);sprite(effect.key,0,-height*.055,width,height,{alpha});ctx.restore();}

// Objective: Share the chosen fire caster's HP barrier value between labels, previews and impact.
// Expected output: base two plus Magic and spirits, without charge or duration scaling.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function fireArmourPower(hero,magic=heroStat(hero,'magic'),spirits=spiritCount(hero)){return 2+magic+spirits;}
