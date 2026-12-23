'use strict';
// Objective: Keep bounded campaign progress separate from transient encounters and spirit saves.
// Expected output: validated level/points/defeat identities; corrupt storage starts safely at level one.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-PROGRESSION
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
function restoreProgression(savedValue=null){
  let raw=savedValue||{};if(!savedValue)try{raw=JSON.parse(localStorage.getItem('ninja-kitties-progression-v1')||'{}')||{};}catch{}
  state.progression={defeats:Array.isArray(raw.defeats)?[...new Set(raw.defeats.filter(key=>typeof key==='string'&&/^[1-4]:[a-z0-9_]+$/.test(key)))].slice(0,70):[],stats:{}};
  for(const hero of state.party){
    const saved=raw.stats?.[hero.id]||{},stats={strength:0,magic:0,speed:0};let points=partyLevel()-1;
    for(const key of Object.keys(stats)){const n=Number.isInteger(saved[key])?Math.max(0,Math.min(points,saved[key])):0;stats[key]=n;points-=n;}
    state.progression.stats[hero.id]=stats;syncSpiritHealth(hero);
  }
}
// Objective: Derive the shared level from permanent monster defeats, capped at five.
// Expected output: levels 1/2/3/4/5 at cumulative 0/10/25/45/70 defeats.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-PROGRESSION
function partyLevel(){const xp=state.progression?.defeats.length||0;return 1+[10,25,45,70].filter(n=>xp>=n).length;}
// Objective: Read a bounded stat without requiring legacy heroes or saves to contain progression.
// Expected output: zero to four allocated points for one kitty/stat.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-PROGRESSION
function heroStat(hero,key){return state.progression?.stats?.[hero.id]?.[key]||0;}
// Objective: Persist progress without losing a playable session on browser storage failure.
// Expected output: legacy and authoritative saved progression, or a visible session-only notice; practice maps/loot are excluded.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-PROGRESSION
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-11-06 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261106-PRACTICE-XP — save practice XP without practice loot, health or maps.
function saveProgression(){
  try{localStorage.setItem('ninja-kitties-progression-v1',JSON.stringify(state.progression));}catch{$('storageStatus').textContent='Character progress kept for this session.';}
  if(state.practice){
    try{
      const saved=JSON.parse(localStorage.getItem('ninja-kitties-campaign-v2')||'null');
      const baseline=saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{version:2,...state.campaign};
      localStorage.setItem('ninja-kitties-campaign-v2',JSON.stringify({...baseline,progression:state.progression}));
    }catch{$('storageStatus').textContent='Character progress kept for this session. Browser storage is unavailable.';}
    return;
  }
  persistCampaign();
}
// Objective: Award shared XP for campaign identities and distinct practice defeats, including level-up HP.
// Expected output: one credit per defeated enemy; no duplicate callback, review, summon, chest or cap overflow credit.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-PROGRESSION
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-11-06 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261106-PRACTICE-XP — include practice kills with a once-per-enemy receipt.
function awardMonsterProgress(enemy){
  if(!state.progression||state.reviewQueue||state.activeChest||enemy.temporary||!enemy.id||partyLevel()===5)return;
  let key=state.currentStage+':'+enemy.id;
  if(state.practice||enemy.practice){
    if(enemy.practiceXpCredit)return;
    let receipt=state.progression.defeats.length+1;
    while(state.progression.defeats.includes('1:practice_defeat_'+receipt))receipt++;
    key='1:practice_defeat_'+receipt;
  }
  if(!/^[1-4]:[a-z0-9_]+$/.test(key)||state.progression.defeats.includes(key))return;
  const before=partyLevel();state.progression.defeats.push(key);if(state.practice||enemy.practice)enemy.practiceXpCredit=key;
  if(partyLevel()>before){state.party.forEach(syncSpiritHealth);state.levelUpNotice='Level '+partyLevel()+'! Each kitty gains +1 HP and one stat point. Open Characters to choose.';}
  saveProgression();
}
// Objective: Spend one earned point outside combat without changing other stats or granting extra points.
// Expected output: persisted allocation and refreshed character sheet; invalid/locked choices do nothing.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-PROGRESSION
function allocateStat(hero,key){
  const stats=state.progression?.stats?.[hero.id];if(state.inCombat||!stats||!Object.hasOwn(stats,key)||Object.values(stats).reduce((a,b)=>a+b,0)>=partyLevel()-1)return;
  stats[key]++;saveProgression();renderCharacters();updateHud();
}
// Objective: Present the party's real shared XP and individually spendable stats with tap controls.
// Expected output: current HP, points and descriptive upgrade buttons; allocation disabled during combat.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-PROGRESSION
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
function renderCharacters(){
  const box=$('characterContents');box.replaceChildren();const level=partyLevel(),xp=state.progression?.defeats.length||0,next=[0,10,25,45,70][level];
  const meter=element(box,'progress','');meter.max=level<5?next:70;meter.value=xp;meter.setAttribute('aria-label','Shared monster defeat progress');
  element(box,'p','Party level '+level+' / 5 · '+xp+' monsters defeated'+(level<5?' · '+(next-xp)+' to next level':' · Maximum level'));
  if(state.inCombat)element(box,'p','Choose upgrades after this battle.');
  for(const hero of state.party){
    const draft=state.characterDraft?.[hero.id]||state.progression.stats[hero.id],card=element(box,'section','','character-card'),spent=Object.values(draft).reduce((sum,value)=>sum+value,0),points=level-1-spent;
    element(card,'h3',hero.name+' · '+hero.hp+'/'+hero.maxHp+' HP');element(card,'p',points+' stat point'+(points===1?'':'s')+' available · '+spiritCount(hero)+'/3 spirits');
    for(const [key,label] of [['strength','Strength: +1 Scratch damage'],['magic','Magic: +1 elemental attack power'],['speed','Speed: +2% enemy miss chance']]){
      const button=element(card,'button',label+' · '+draft[key]+'  [+]','small-btn',()=>previewCharacterStat(hero,key));button.disabled=state.inCombat||points<1;
    }
    element(card,'p','Preview: Scratch '+(1+draft.strength)+' · Elemental bonus +'+(draft.magic+spiritCount(hero))+' · Enemy miss chance '+Math.round(Math.min(.30,.10+.02*draft.speed)*100)+'%');
    const bonus=draft.magic+spiritCount(hero);element(card,'p','Elemental '+(1+bonus)+' / Heavy '+(2+bonus)+(hero.id==='fluffy'?' · Heal '+Math.min(4,2+Math.floor(bonus/2))+' each':'')+(hero.id==='furry'?' · Fire Heal '+Math.min(5,3+Math.floor(bonus/2))+' each for 2 · Fire Armour '+fireArmourPower(hero,draft.magic,spiritCount(hero))+' on next hit':''));
    const changed=JSON.stringify(draft)!==JSON.stringify(state.progression.stats[hero.id]);
    const apply=element(card,'button','Apply upgrades','small-btn',()=>applyCharacterStats(hero));apply.disabled=state.inCombat||!changed;
    if(state.phase==='HOME')element(card,'button','Redistribute points','small-btn',()=>{state.characterDraft[hero.id]={strength:0,magic:0,speed:0};renderCharacters();});
    const undo=element(card,'button','Undo choices','small-btn',()=>{state.characterDraft[hero.id]={...state.progression.stats[hero.id]};renderCharacters();});undo.disabled=!changed;
  }
}
// Objective: Open/close a paused character sheet from Home or exploration without interrupting combat resolution.
// Expected output: no timer progression underneath; previous pause state and opener focus restored.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-PROGRESSION
function toggleCharacters(){
  const modal=$('characterModal');if(!modal.hidden){modal.hidden=true;state.characterDraft=null;state.paused=state.characterWasPaused??false;state.characterOpener?.focus?.();return;}
  if(state.inCombat||!$('inventoryModal').hidden||!$('mistakesModal').hidden||!$('pictureModal').hidden)return;
  state.characterDraft=Object.fromEntries(state.party.map(hero=>[hero.id,{...state.progression.stats[hero.id]}]));state.characterOpener=document.activeElement;state.characterWasPaused=state.paused;state.paused=true;heldArrows.clear();renderCharacters();modal.hidden=false;$('closeCharacters').focus?.();
}
// Objective: Share bounded speed dodge and proposed heal/group arithmetic between labels and impact.
// Expected output: single-roll dodge, capped base heal, and conserved squad damage; no individual ×2 on squad.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-PROGRESSION
function heroDodgeChance(hero){return Math.min(.30,WORLD_CONFIG.combat.enemyMissChance+.02*heroStat(hero,'speed'));}
// Objective: Calculate slower-scaling healing, with ×2 applied once after the base cap.
// Expected output: Fluffy 2–4 / Furry 3–5 HP per recipient, doubled once when charged, before recipient max-HP clamping.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-PROGRESSION
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-COMFORT — restore +2 base heal, retain cap and multiplier.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION — Furry heals two at base 3; Fluffy heals three at base 2.
function heroHealPower(hero){const base=hero.id==='furry'?3:2;return Math.min(base+2,base+Math.floor((heroStat(hero,'magic')+spiritCount(hero))/2))*(hero.charged?2:1);}
// Objective: Scale the five-point squad total from the whole party rather than copying damage per kitty.
// Expected output: 5–12 total in this campaign; charged flags remain untouched.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-PROGRESSION
function groupAttackDamage(){return 5+Math.floor(state.party.reduce((sum,hero)=>sum+heroStat(hero,'magic')+spiritCount(hero),0)/3);}

// Objective: Preview a point without spending it until the player taps Apply.
// Expected output: bounded draft values and refreshed preview; persisted stats unchanged.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-PROGRESSION
function previewCharacterStat(hero,key){
  const draft=state.characterDraft?.[hero.id];if(state.inCombat||!draft||!Object.hasOwn(draft,key)||Object.values(draft).reduce((a,b)=>a+b,0)>=partyLevel()-1)return;
  draft[key]++;renderCharacters();
}
// Objective: Commit one kitty's preview atomically after explicit Apply.
// Expected output: only earned nondecreasing points persist; cancellation or combat cannot spend them.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-PROGRESSION
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
function applyCharacterStats(hero){
  const draft=state.characterDraft?.[hero.id],saved=state.progression?.stats?.[hero.id];if(state.inCombat||!draft||!saved)return;
  if(['strength','magic','speed'].some(key=>!Number.isInteger(draft[key])||draft[key]<0||(state.phase!=='HOME'&&draft[key]<saved[key]))||Object.values(draft).reduce((a,b)=>a+b,0)>partyLevel()-1)return;
  state.progression.stats[hero.id]={...draft};saveProgression();renderCharacters();updateHud();
}
