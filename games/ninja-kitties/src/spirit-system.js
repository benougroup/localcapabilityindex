'use strict';
// Objective: Resolve a kitty's matching elemental upgrade count with a hard three-slot cap.
// Expected output: zero through three, regardless of malformed or excess stored data.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-SPIRITS
function spiritCount(hero){return Math.min(3,Array.isArray(hero.spirits)?hero.spirits.length:0);}
// Objective: Orbit genuine flame sprites around a kitty without changing its character artwork.
// Expected output: at most three spirits, split behind/in front of the body for readable depth.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-SPIRITS
function drawSpiritOrbit(hero,pose,front){
  const key=hero.id==='furry'?'flame_red':hero.id==='fluffy'?'flame_light_blue':'flame_yellow';
  for(let i=0;i<spiritCount(hero);i++){
    const angle=elapsed*1.6+i*Math.PI*2/3,near=Math.sin(angle)>=0;if(near!==front)continue;
    sprite(key,pose.x+Math.cos(angle)*pose.width*0.48,pose.y-pose.height*0.42+Math.sin(angle)*22,42,54,{alpha:0.9});
  }
}
// Objective: Persist the small, bounded spirit loadout independently of fresh level selection.
// Expected output: matching spirits survive reload; storage failure leaves a usable session.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-SPIRITS
function saveSpiritLoadout(){
  try{localStorage.setItem('ninja-kitties-spirits-v1',JSON.stringify(Object.fromEntries(state.party.map(hero=>[hero.id,spiritCount(hero)]))));}catch{$('storageStatus').textContent='Spirits kept for this session.';}
}
// Objective: Hydrate only valid bounded matching counts, never arbitrary stored objects.
// Expected output: a zero-to-three spirit array on each kitty.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-SPIRITS
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-STATS — include derived spirit health.
function restoreSpiritLoadout(){
  let saved={};try{saved=JSON.parse(localStorage.getItem('ninja-kitties-spirits-v1')||'{}')||{};}catch{}
  for(const hero of state.party){const count=Number.isInteger(saved[hero.id])?Math.max(0,Math.min(3,saved[hero.id])):0;hero.spirits=Array(count).fill(hero.id==='furry'?'fire':hero.id==='fluffy'?'ice':'lightning');syncSpiritHealth(hero);}
}
// Objective: Give each newly opened chest one elemental spirit without exceeding a kitty's three slots.
// Expected output: a matching equipped spirit, or essence when its kitty is already full; duplicate grants are prevented.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-SPIRITS
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-STATS — include derived spirit health.
function grantChestSpirit(chest){
  if(chest.spiritGranted)return '';
  chest.spiritGranted=true;const index=Number(chest.id.match(/\d+$/)?.[0]||0)%3,hero=state.party[index];
  hero.spirits??=[];
  if(spiritCount(hero)>=3){state.essence+=15;return hero.name+' already has three spirits; +15 extra essence.';}
  const type=hero.id==='furry'?'fire':hero.id==='fluffy'?'ice':'lightning';hero.spirits.push(type);syncSpiritHealth(hero);saveSpiritLoadout();return hero.name+' gained a '+type+' spirit! +1 HP and +1 elemental power. ('+spiritCount(hero)+'/3)';
}

// Objective: Derive level/spirit health from the permanent base without stacking on restore or level jumps.
// Expected output: +1 max/current HP for each newly equipped spirit, capped current health; faint state updated.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20261101-STATS
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-PROGRESSION — include bounded earned level/stat bonuses.
function syncSpiritHealth(hero){
  hero.baseMaxHp??=7;
  const previous=hero.maxHp;hero.maxHp=hero.baseMaxHp+(partyLevel()-1)+spiritCount(hero);
  hero.hp=Math.max(0,Math.min(hero.maxHp,hero.hp+Math.max(0,hero.maxHp-previous)));
  hero.isFainted=hero.hp===0;if(!hero.isFainted)hero.restingPosition=null;
}
// Objective: Share earned stat and elemental damage math between move labels and applied damage.
// Expected output: Scratch gains Strength only; elemental attacks gain Magic, matching spirits and applicable ×2 support.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20261101-STATS
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-PROGRESSION — include bounded earned level/stat bonuses.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
function heroAttackDamage(hero,move){return move.school==='physical'||!move.school&&move.style==='melee'?move.damage+heroStat(hero,'strength'):(move.damage+heroStat(hero,'magic')+spiritCount(hero))*(hero.charged?2:1);}

// Objective: Scale Fire Wall contact burn independently from the number of blocked attacks.
// Expected output: one base damage plus one per fire spirit (one through four); never multiplied by the attack/heal support buff.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20261101-ATTACK-AUDIT
function fireWallDamage(hero){return WORLD_CONFIG.combat.fireWallContactDamage+spiritCount(hero);}

// Objective: Add only equipped ice-spirit damage to each blocked Ice Wall contact.
// Expected output: zero through three reflected damage, without changing the wall's two blocks.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20261101-ATTACK-AUDIT
function iceWallDamage(hero){return spiritCount(hero);}
